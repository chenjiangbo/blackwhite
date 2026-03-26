from dataclasses import dataclass
from math import ceil
from typing import Any

from app.adapters.openrouter.client import OpenRouterClient
from app.core.errors import AppError
from app.storage.models.models import ManagedModel
from app.storage.repositories.models import ModelRepository


@dataclass(slots=True)
class Pagination:
    page: int
    page_size: int
    total: int

    def as_dict(self) -> dict[str, int]:
        return {
            "page": self.page,
            "page_size": self.page_size,
            "total": self.total,
            "total_pages": ceil(self.total / self.page_size) if self.page_size else 0,
        }


class ModelCatalogService:
    def __init__(self, model_repository: ModelRepository, openrouter_client: OpenRouterClient) -> None:
        self._model_repository = model_repository
        self._openrouter_client = openrouter_client

    def _serialize(self, model: ManagedModel) -> dict[str, Any]:
        return {
            "id": model.model_id,
            "name": model.name,
            "provider": model.provider,
            "description": model.description,
            "pricing": {
                "prompt": str(model.input_price) if model.input_price is not None else None,
                "completion": str(model.output_price) if model.output_price is not None else None,
            },
            "context_length": model.context_length,
            "architecture": model.architecture,
            "supported_parameters": model.supported_parameters,
            "supported_endpoints": model.supported_endpoints,
            "supports_streaming": model.supports_streaming,
            "supports_tools": model.supports_tools,
            "supports_web_search": model.supports_web_search,
            "is_enabled": model.is_enabled,
            "synced_at": model.synced_at.isoformat() if model.synced_at else None,
            "created_at": model.created_at.isoformat() if model.created_at else None,
            "updated_at": model.updated_at.isoformat() if model.updated_at else None,
        }

    async def sync_from_openrouter(self) -> dict[str, Any]:
        payload = await self._openrouter_client.get("/models")
        items = payload.get("data")
        if not isinstance(items, list):
            raise AppError("UPSTREAM_PROVIDER_ERROR", "OpenRouter models payload is invalid")
        synced = await self._model_repository.sync_catalog(items)
        return {"synced_count": synced}

    async def list_catalog(self, *, page: int, page_size: int, query: str | None, enabled: bool | None) -> dict[str, Any]:
        items, total = await self._model_repository.list_models(
            page=page,
            page_size=page_size,
            query=query,
            enabled=enabled,
        )
        return {
            "items": [self._serialize(item) for item in items],
            "pagination": Pagination(page=page, page_size=page_size, total=total).as_dict(),
        }

    async def list_enabled_for_apps(self) -> dict[str, Any]:
        items = await self._model_repository.list_enabled_models()
        return {"data": [self._serialize(item) for item in items]}

    async def set_enabled(self, *, model_id: str, is_enabled: bool) -> dict[str, Any]:
        item = await self._model_repository.set_enabled(model_id, is_enabled)
        if item is None:
            raise AppError("MODEL_NOT_FOUND", "Model not found", {"model_id": model_id})
        return self._serialize(item)

    async def assert_model_allowed(self, model_id: str | None) -> None:
        if not model_id:
            raise AppError("REQ_SCHEMA_VALIDATION_FAILED", "Request is missing model")
        if not await self._model_repository.is_enabled_model(model_id):
            raise AppError("MODEL_NOT_ALLOWED", "Model is not enabled for gateway use", {"model": model_id})
