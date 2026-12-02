"""Model and NLP task catalogue API routes."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, Query, Request

from app.core.config import get_settings
from app.schemas.inference import ModelInfo, ModelListResponse, TaskListResponse
from app.services.catalog import get_all_models, get_all_tasks, get_model_by_id

router = APIRouter(tags=["models"])


@router.get("/models", response_model=ModelListResponse)
async def list_models(
    request: Request,
    task: Optional[str] = Query(default=None, description="Filter by supported task ID"),
    search: Optional[str] = Query(default=None, description="Search model name, ID, language, or description"),
    available_only: bool = Query(default=False, description="Only return available models"),
):
    """Return pretrained Hugging Face models supported by the Transformers backend."""
    settings = getattr(request.app.state, "settings", None) or get_settings()
    service = getattr(request.app.state, "transformers_service", None)
    device_name = service.device_name if service else settings.device
    all_models = get_all_models()
    filtered = get_all_models(task=task, search=search, available_only=available_only)
    return ModelListResponse(
        models=filtered,
        total=len(filtered),
        available_count=sum(1 for m in all_models if m.available),
        provider=settings.inference_provider,
        device=device_name,
    )


@router.get("/models/{model_id:path}", response_model=ModelInfo)
async def get_model(model_id: str):
    """Return metadata for a single model by Hugging Face ID."""
    model = get_model_by_id(model_id)
    if model is None:
        raise HTTPException(status_code=404, detail=f"Model '{model_id}' not found in catalogue.")
    return model


@router.get("/tasks", response_model=TaskListResponse)
async def list_tasks():
    """Return supported NLP tasks and compatible model IDs."""
    tasks = get_all_tasks()
    return TaskListResponse(
        tasks=tasks,
        total=len(tasks),
        available_count=sum(1 for t in tasks if t.available),
    )
