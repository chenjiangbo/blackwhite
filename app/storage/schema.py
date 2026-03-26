from collections.abc import Iterable

from sqlalchemy import inspect, text

from app.storage.models import apps, audit_logs, jobs, models, usage_records  # noqa: F401
from app.storage.models.base import Base


MANAGED_MODEL_COLUMN_DEFINITIONS: tuple[tuple[str, str], ...] = (
    ("architecture", "JSON"),
    ("supported_parameters", "JSON"),
    ("supported_endpoints", "JSON"),
    ("supports_streaming", "BOOLEAN"),
    ("supports_tools", "BOOLEAN"),
    ("supports_web_search", "BOOLEAN"),
)


async def ensure_schema(engine) -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        existing_columns = await conn.run_sync(_managed_model_columns)
        for column_name, definition in _missing_columns(existing_columns):
            await conn.execute(text(f"ALTER TABLE managed_models ADD COLUMN {column_name} {definition}"))


def _managed_model_columns(sync_conn) -> set[str]:
    return {column["name"] for column in inspect(sync_conn).get_columns("managed_models")}


def _missing_columns(existing_columns: set[str]) -> Iterable[tuple[str, str]]:
    for column_name, definition in MANAGED_MODEL_COLUMN_DEFINITIONS:
        if column_name not in existing_columns:
            yield column_name, definition
