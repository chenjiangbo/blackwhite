from datetime import datetime
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.utils import utcnow
from app.storage.models.base import Base


class ManagedModel(Base):
    __tablename__ = "managed_models"

    model_id: Mapped[str] = mapped_column(String(255), primary_key=True)
    name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    provider: Mapped[str | None] = mapped_column(String(128), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    input_price: Mapped[float | None] = mapped_column(Numeric(18, 8), nullable=True)
    output_price: Mapped[float | None] = mapped_column(Numeric(18, 8), nullable=True)
    context_length: Mapped[int | None] = mapped_column(Integer, nullable=True)
    architecture: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    supported_parameters: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)
    supported_endpoints: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)
    supports_streaming: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    supports_tools: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    supports_web_search: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    is_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)
    synced_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
