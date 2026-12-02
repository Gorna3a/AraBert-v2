"""Pydantic schemas for models, tasks, and playground inference."""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class ModelInfo(BaseModel):
    """Metadata describing a pretrained Hugging Face Transformers model."""

    id: str
    name: str
    description: str
    language: str
    architecture: str
    tasks: List[str]
    primary_task: str
    source_url: str
    license: Optional[str] = None
    provider: str
    available: bool
    featured: bool = False
    usage_note: Optional[str] = None


class ModelListResponse(BaseModel):
    """Response for GET /api/models."""

    models: List[ModelInfo]
    total: int
    available_count: int
    provider: str
    device: str


class TaskInfo(BaseModel):
    """Metadata describing a supported NLP task."""

    id: str
    name: str
    description: str
    available: bool
    requires_question: bool = False
    requires_mask: bool = False
    compatible_models: List[str]
    example_text: str
    example_question: Optional[str] = None


class TaskListResponse(BaseModel):
    """Response for GET /api/tasks."""

    tasks: List[TaskInfo]
    total: int
    available_count: int


class PlaygroundRunRequest(BaseModel):
    """Inference payload submitted by the Playground UI."""

    task: str = Field(..., min_length=1, max_length=64)
    model: str = Field(..., min_length=1, max_length=200)
    text: str = Field(..., min_length=1, max_length=4000)
    question: Optional[str] = Field(default=None, max_length=500)


class PlaygroundRunResponse(BaseModel):
    """Normalized inference response returned to the frontend."""

    task: str
    model: str
    provider: str
    result: Dict[str, Any]
