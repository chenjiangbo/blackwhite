import hashlib
import secrets
from dataclasses import dataclass

from fastapi import Request

from app.core.errors import AppError
from app.core.config import Settings
from app.storage.repositories.apps import AppRepository


@dataclass(slots=True)
class AuthContext:
    app_id: str
    app_name: str
    tenant_id: str | None


class AuthService:
    def __init__(self, settings: Settings, app_repository: AppRepository) -> None:
        self._settings = settings
        self._app_repository = app_repository

    async def authenticate(self, request: Request) -> AuthContext:
        app_id = request.headers.get("X-App-Id")
        auth_header = request.headers.get("Authorization")
        if not app_id or not auth_header or not auth_header.startswith("Bearer "):
            raise AppError("AUTH_MISSING_CREDENTIALS", "X-App-Id and Authorization are required")

        api_key = auth_header.removeprefix("Bearer ").strip()
        record = await self._app_repository.get_active_app_by_id(app_id)
        if record is None:
            raise AppError("AUTH_INVALID_API_KEY", "Invalid application credentials")

        api_key_hash = hashlib.sha256(api_key.encode("utf-8")).hexdigest()
        if not secrets.compare_digest(api_key_hash, record.api_key_hash):
            raise AppError("AUTH_INVALID_API_KEY", "Invalid application credentials")
        if not record.is_enabled:
            raise AppError("AUTH_APP_DISABLED", "Application is disabled")
        return AuthContext(app_id=record.app_id, app_name=record.app_name, tenant_id=record.tenant_id)

    def authenticate_admin(self, request: Request) -> None:
        admin_key = request.headers.get("X-Admin-Key")
        if not admin_key:
            raise AppError("AUTH_INVALID_ADMIN_KEY", "X-Admin-Key is required")
        if not secrets.compare_digest(admin_key, self._settings.admin_api_key):
            raise AppError("AUTH_INVALID_ADMIN_KEY", "Invalid admin credentials")
