"""Playground inference API routes backed by local/Colab Transformers."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request

from app.core.config import get_settings
from app.schemas.inference import PlaygroundRunRequest, PlaygroundRunResponse
from app.services.catalog import get_model_by_id, get_task_by_id
from app.services.transformers_service import InferenceError, TransformersService

router = APIRouter(tags=["playground"])


def _get_transformers_service(request: Request) -> TransformersService:
    service = getattr(request.app.state, "transformers_service", None)
    if service is None:
        settings = getattr(request.app.state, "settings", None) or get_settings()
        service = TransformersService(settings=settings)
        request.app.state.transformers_service = service
    return service


@router.post("/playground/run", response_model=PlaygroundRunResponse)
async def run_playground(payload: PlaygroundRunRequest, request: Request):
    """Validate task/model compatibility and run Transformers inference."""
    task_id = payload.task.strip().lower()
    model_id = payload.model.strip()
    text = payload.text.strip()

    if not text:
        raise HTTPException(status_code=422, detail="Input text cannot be empty.")

    task_info = get_task_by_id(task_id)
    if task_info is None:
        raise HTTPException(status_code=400, detail=f"Unsupported NLP task: '{payload.task}'.")
    if not task_info.available:
        raise HTTPException(status_code=400, detail=f"Task '{task_info.name}' is not currently available.")

    model_info = get_model_by_id(model_id)
    if model_info is None:
        raise HTTPException(status_code=404, detail=f"Model '{payload.model}' is not registered in the catalogue.")
    if not model_info.available:
        raise HTTPException(
            status_code=400,
            detail=f"Model '{model_info.id}' is currently unavailable.",
        )
    if task_id not in model_info.tasks:
        raise HTTPException(
            status_code=400,
            detail=f"Model '{model_info.id}' does not support task '{task_id}'. Supported tasks: {model_info.tasks}",
        )

    if task_info.requires_mask and "[MASK]" not in text:
        raise HTTPException(
            status_code=422,
            detail="Masked Language Modeling requires a [MASK] token inside the input text.",
        )

    question = (payload.question or "").strip() if payload.question is not None else ""
    if task_info.requires_question and not question:
        raise HTTPException(
            status_code=422,
            detail="Question Answering requires both a context passage and a non-empty question.",
        )

    service = _get_transformers_service(request)
    try:
        result = await service.run_inference(
            task=task_id,
            model_id=model_info.id,
            text=text,
            question=question or None,
        )
    except InferenceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return PlaygroundRunResponse(
        task=task_id,
        model=model_info.id,
        provider=model_info.provider,
        result=result,
    )
