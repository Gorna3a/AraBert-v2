"""Unit tests for TransformersService caching, device selection, normalization, and errors."""

from __future__ import annotations

import pytest
import torch

from app.core.config import Settings
from app.services.transformers_service import InferenceError, TransformersService


class _FakeSeq2SeqTokenizer:
    def __call__(self, text, return_tensors="pt", truncation=True, max_length=512):
        class _Batch(dict):
            def to(self, _device):
                return self

        return _Batch(input_ids=torch.tensor([[1, 2, 3]]))

    def decode(self, _ids, skip_special_tokens=True):
        return "Artificial intelligence helps Arabic NLP."


class _FakeSeq2SeqModel:
    def generate(self, **_kwargs):
        return torch.tensor([[1, 4, 5]])


@pytest.mark.anyio
async def test_cache_reuse_and_lru_eviction(monkeypatch) -> None:
    load_calls = []

    def fake_build(self, task: str, model_id: str):
        load_calls.append((task, model_id))
        if task == "fill-mask":
            return lambda _txt: [
                {"token_str": "بيروت", "score": 0.88, "sequence": "عاصمة لبنان هي بيروت ."}
            ]
        if task == "sentiment-analysis":
            return lambda _txt: [[{"label": "Positive", "score": 0.92}, {"label": "Negative", "score": 0.08}]]
        if task == "ner":
            return lambda _txt: [{"entity_group": "LOC", "word": "القاهرة", "score": 0.99, "start": 4, "end": 11}]
        return None

    monkeypatch.setattr(TransformersService, "_build_runner_sync", fake_build)

    service = TransformersService(Settings(device="cpu", max_cached_models=2))

    # Load fill-mask model once, call twice -> only 1 load call
    r1 = await service.run_inference("fill-mask", "aubmindlab/bert-base-arabertv2", "عاصم +ة لبنان هي [MASK] .")
    r2 = await service.run_inference("fill-mask", "aubmindlab/bert-base-arabertv2", "عاصم +ة لبنان هي [MASK] .")
    assert r1["predictions"][0]["token_str"] == "بيروت"
    assert r2["predictions"][0]["token_str"] == "بيروت"
    assert len(load_calls) == 1

    # Load 2nd and 3rd models -> triggers LRU eviction (max_cached_models=2)
    await service.run_inference("sentiment-analysis", "PRAli22/AraBert-Arabic-Sentiment-Analysis", "رائع")
    await service.run_inference("ner", "MostafaAhmed98/AraBert-Arabic-NER-CoNLLpp", "زرت القاهرة")
    assert len(service.loaded_models) == 2
    assert "fill-mask:aubmindlab/bert-base-arabertv2" not in service.loaded_models


@pytest.mark.anyio
async def test_all_six_task_normalizers(monkeypatch) -> None:
    def fake_build(self, task: str, model_id: str):
        if task == "fill-mask":
            return lambda _txt: [{"token_str": "بيروت", "score": 0.85, "sequence": "عاصمة لبنان هي بيروت ."}]
        if task in {"sentiment-analysis", "text-classification"}:
            return lambda _txt: [[{"label": "Positive", "score": 0.91}, {"label": "Neutral", "score": 0.09}]]
        if task == "ner":
            return lambda _txt: [{"entity_group": "PER", "word": "أحمد", "score": 0.97, "start": 6, "end": 10}]
        if task == "question-answering":
            return lambda question, context: {"answer": "نهر النيل", "score": 0.89, "start": 20, "end": 29}
        if task == "translation":
            return (_FakeSeq2SeqTokenizer(), _FakeSeq2SeqModel())
        raise AssertionError(f"Unexpected task {task}")

    monkeypatch.setattr(TransformersService, "_build_runner_sync", fake_build)
    service = TransformersService(Settings(device="cpu", max_cached_models=6))

    fm = await service.run_inference("fill-mask", "aubmindlab/bert-base-arabertv2", "عاصم +ة لبنان هي [MASK] .")
    assert fm["predictions"][0]["token_str"] == "بيروت"

    sent = await service.run_inference("sentiment-analysis", "PRAli22/AraBert-Arabic-Sentiment-Analysis", "تطبيق ممتاز")
    assert sent["top_label"] == "Positive"

    ner = await service.run_inference("ner", "MostafaAhmed98/AraBert-Arabic-NER-CoNLLpp", "التقى أحمد")
    assert ner["entities"][0]["entity"] == "PER"

    qa = await service.run_inference("question-answering", "Khaaaleed5/arabert-qa", "تقع القاهرة على نهر النيل", question="أين تقع القاهرة؟")
    assert qa["answer"] == "نهر النيل"

    tc = await service.run_inference("text-classification", "CAMeL-Lab/bert-base-arabic-camelbert-mix-did-madar-corpus26", "شلونك اليوم؟")
    assert tc["top_label"] == "Positive"

    tr = await service.run_inference("translation", "Helsinki-NLP/opus-mt-ar-en", "الذكاء الاصطناعي")
    assert tr["translation_text"] == "Artificial intelligence helps Arabic NLP."


@pytest.mark.anyio
async def test_model_load_failure_raises_inference_error(monkeypatch) -> None:
    def failing_build(self, task: str, model_id: str):
        raise OSError("Network unreachable")

    monkeypatch.setattr(TransformersService, "_build_runner_sync", failing_build)
    service = TransformersService(Settings(device="cpu"))
    with pytest.raises(InferenceError) as exc:
        await service.run_inference("fill-mask", "aubmindlab/bert-base-arabertv2", "تست [MASK]")
    assert exc.value.status_code == 503
