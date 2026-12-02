"""FastAPI application entrypoint for AraBERT Playground (free Transformers backend)."""

from __future__ import annotations

from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.models import router as models_router
from app.api.playground import router as playground_router
from app.core.config import Settings, get_settings
from app.services.transformers_service import TransformersService


def create_app(
    settings: Optional[Settings] = None,
    transformers_service: Optional[TransformersService] = None,
) -> FastAPI:
    """Create the FastAPI application with configurable settings/service for Colab and tests."""
    app_settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        if transformers_service is not None:
            application.state.transformers_service = transformers_service
        else:
            service = TransformersService(settings=app_settings)
            if app_settings.preload_model:
                await service.preload_model(app_settings.preload_model, task="fill-mask")
            application.state.transformers_service = service
        yield

    application = FastAPI(
        title=app_settings.app_name,
        description="Free Python backend for AraBERT Playground using Hugging Face Transformers.",
        version=app_settings.app_version,
        lifespan=None if transformers_service is not None else lifespan,
    )

    if transformers_service is not None:
        application.state.transformers_service = transformers_service
    application.state.settings = app_settings

    cors_origins = ["*"] if app_settings.allow_all_origins else app_settings.cors_origins
    cors_regex = None if app_settings.allow_all_origins else app_settings.cors_origin_regex
    application.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_origin_regex=cors_regex,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.get("/")
    async def root():
        return {
            "message": "Welcome to AraBERT Playground API",
            "status": "running",
            "provider": app_settings.inference_provider,
        }

    @application.get("/api/health")
    async def health():
        service = getattr(application.state, "transformers_service", None)
        return {
            "status": "healthy",
            "project": "AraBERT Playground",
            "version": app_settings.app_version,
            "provider": app_settings.inference_provider,
            "device": service.device_name if service else app_settings.device,
            "loaded_models": service.loaded_models if service else [],
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

    application.include_router(models_router, prefix="/api")
    application.include_router(playground_router, prefix="/api")
    return application


app = create_app()
