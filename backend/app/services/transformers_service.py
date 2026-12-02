"""Local / Colab Hugging Face Transformers inference service with bounded caching."""

from __future__ import annotations

import asyncio
import gc
from collections import OrderedDict
from typing import Any, Dict, List, Optional, Tuple

import anyio
import torch
from transformers import (
    AutoModelForMaskedLM,
    AutoModelForQuestionAnswering,
    AutoModelForSeq2SeqLM,
    AutoModelForSequenceClassification,
    AutoModelForTokenClassification,
    AutoTokenizer,
    pipeline,
)

from app.core.config import Settings, get_settings


class InferenceError(Exception):
    """Exception raised when local Transformers loading or inference fails."""

    def __init__(self, message: str, status_code: int = 500) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class TransformersService:
    """Loads pretrained Hugging Face models via transformers and caches them in memory."""

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()
        self.device_name = self._resolve_device(self.settings.device)
        self._pipeline_device = 0 if self.device_name == "cuda" else -1
        self._cache: OrderedDict[Tuple[str, str], Any] = OrderedDict()
        self._load_lock = asyncio.Lock()

    @staticmethod
    def _resolve_device(configured: str) -> str:
        if configured == "cuda":
            return "cuda" if torch.cuda.is_available() else "cpu"
        if configured == "cpu":
            return "cpu"
        return "cuda" if torch.cuda.is_available() else "cpu"

    @property
    def loaded_models(self) -> List[str]:
        """Return currently cached model identifiers."""
        return [f"{task}:{model_id}" for task, model_id in self._cache.keys()]

    def _evict_if_needed(self) -> None:
        while len(self._cache) >= self.settings.max_cached_models:
            _, evicted = self._cache.popitem(last=False)
            del evicted
            gc.collect()
            if self.device_name == "cuda" and torch.cuda.is_available():
                torch.cuda.empty_cache()

    def _build_runner_sync(self, task: str, model_id: str) -> Any:
        """Download/load model and tokenizer once for the requested task."""
        tokenizer = AutoTokenizer.from_pretrained(model_id)

        if task == "fill-mask":
            model = AutoModelForMaskedLM.from_pretrained(model_id)
            model.eval()
            return pipeline(
                "fill-mask",
                model=model,
                tokenizer=tokenizer,
                device=self._pipeline_device,
            )

        if task in {"sentiment-analysis", "text-classification"}:
            model = AutoModelForSequenceClassification.from_pretrained(model_id)
            model.eval()
            return pipeline(
                "text-classification",
                model=model,
                tokenizer=tokenizer,
                top_k=None,
                truncation=True,
                max_length=512,
                device=self._pipeline_device,
            )

        if task == "ner":
            model = AutoModelForTokenClassification.from_pretrained(model_id)
            model.eval()
            return pipeline(
                "token-classification",
                model=model,
                tokenizer=tokenizer,
                aggregation_strategy="simple",
                device=self._pipeline_device,
            )

        if task == "question-answering":
            model = AutoModelForQuestionAnswering.from_pretrained(model_id)
            model.eval()
            return pipeline(
                "question-answering",
                model=model,
                tokenizer=tokenizer,
                device=self._pipeline_device,
            )

        if task == "translation":
            model = AutoModelForSeq2SeqLM.from_pretrained(model_id)
            model.to(torch.device(self.device_name))
            model.eval()
            return (tokenizer, model)

        raise InferenceError(f"Unsupported task '{task}'.", status_code=400)

    async def _get_or_load_runner(self, task: str, model_id: str) -> Any:
        key = (task, model_id)
        if key in self._cache:
            self._cache.move_to_end(key)
            return self._cache[key]

        async with self._load_lock:
            if key in self._cache:
                self._cache.move_to_end(key)
                return self._cache[key]

            self._evict_if_needed()
            try:
                runner = await anyio.to_thread.run_sync(self._build_runner_sync, task, model_id)
            except InferenceError:
                raise
            except OSError as exc:
                raise InferenceError(
                    f"Failed to download or load model '{model_id}': {exc}",
                    status_code=503,
                ) from exc
            except Exception as exc:
                raise InferenceError(
                    f"Unexpected error initializing model '{model_id}': {exc}",
                    status_code=500,
                ) from exc

            self._cache[key] = runner
            return runner

    async def preload_model(self, model_id: str, task: str = "fill-mask") -> None:
        """Optionally preload a primary model (e.g. AraBERT v2) during server startup."""
        await self._get_or_load_runner(task, model_id)

    def _execute_sync(
        self,
        task: str,
        runner: Any,
        text: str,
        question: Optional[str] = None,
    ) -> Dict[str, Any]:
        with torch.inference_mode():
            if task == "fill-mask":
                raw = runner(text.strip())
                predictions = sorted(
                    (
                        {
                            "token_str": str(item.get("token_str", "")).strip(),
                            "score": round(float(item.get("score", 0.0)), 4),
                            "sequence": str(item.get("sequence", "")),
                        }
                        for item in raw
                    ),
                    key=lambda item: item["score"],
                    reverse=True,
                )
                return {"predictions": predictions}

            if task in {"sentiment-analysis", "text-classification"}:
                raw = runner(text.strip())
                candidates = raw[0] if isinstance(raw, list) and raw and isinstance(raw[0], list) else raw
                items = sorted(
                    (
                        {
                            "label": str(item.get("label", "")),
                            "score": round(float(item.get("score", 0.0)), 4),
                        }
                        for item in candidates
                    ),
                    key=lambda item: item["score"],
                    reverse=True,
                )
                return {
                    "top_label": items[0]["label"],
                    "top_score": items[0]["score"],
                    "items": items,
                }

            if task == "ner":
                raw = runner(text.strip())
                entities: List[Dict[str, Any]] = []
                for item in raw:
                    entities.append(
                        {
                            "entity": str(item.get("entity_group") or item.get("entity") or "ENTITY"),
                            "word": str(item.get("word", "")).strip(),
                            "score": round(float(item.get("score", 0.0)), 4),
                            "start": int(item["start"]) if item.get("start") is not None else None,
                            "end": int(item["end"]) if item.get("end") is not None else None,
                        }
                    )
                return {"entities": entities}

            if task == "question-answering":
                raw = runner(question=(question or "").strip(), context=text.strip())
                return {
                    "answer": str(raw.get("answer", "")),
                    "score": round(float(raw.get("score", 0.0)), 4),
                    "start": int(raw["start"]) if raw.get("start") is not None else None,
                    "end": int(raw["end"]) if raw.get("end") is not None else None,
                }

            if task == "translation":
                tokenizer, model = runner
                encoded = tokenizer(
                    text.strip(),
                    return_tensors="pt",
                    truncation=True,
                    max_length=512,
                ).to(torch.device(self.device_name))
                generated = model.generate(**encoded, max_new_tokens=256)
                translated = tokenizer.decode(generated[0], skip_special_tokens=True)
                return {"translation_text": str(translated)}

        raise InferenceError(f"Unsupported task '{task}'.", status_code=400)

    async def run_inference(
        self,
        task: str,
        model_id: str,
        text: str,
        question: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Run free Transformers inference on CPU or Colab GPU."""
        runner = await self._get_or_load_runner(task, model_id)
        try:
            return await anyio.to_thread.run_sync(
                self._execute_sync,
                task,
                runner,
                text,
                question,
            )
        except InferenceError:
            raise
        except Exception as exc:
            raise InferenceError(f"Inference failed for '{model_id}': {exc}", status_code=500) from exc
