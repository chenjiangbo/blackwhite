from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: str = Field(alias="APP_ENV")
    app_name: str = Field(alias="APP_NAME")
    app_port: int = Field(alias="APP_PORT")
    log_level: str = Field(alias="LOG_LEVEL")
    admin_api_key: str = Field(alias="ADMIN_API_KEY")

    openrouter_api_key: str = Field(alias="OPENROUTER_API_KEY")
    openrouter_base_url: str = Field(alias="OPENROUTER_BASE_URL")
    openrouter_timeout_seconds: float = Field(alias="OPENROUTER_TIMEOUT_SECONDS")
    openrouter_stream_timeout_seconds: float = Field(alias="OPENROUTER_STREAM_TIMEOUT_SECONDS")
    openrouter_max_retries: int = Field(alias="OPENROUTER_MAX_RETRIES")
    openrouter_retry_base_delay_seconds: float = Field(alias="OPENROUTER_RETRY_BASE_DELAY_SECONDS")
    openrouter_retry_max_delay_seconds: float = Field(alias="OPENROUTER_RETRY_MAX_DELAY_SECONDS")

    redis_url: str = Field(alias="REDIS_URL")
    database_url: str = Field(alias="DATABASE_URL")

    metrics_enabled: bool = Field(alias="METRICS_ENABLED")
    trace_sampling_ratio: float = Field(alias="TRACE_SAMPLING_RATIO")
    save_request_payloads: bool = Field(alias="SAVE_REQUEST_PAYLOADS")
    save_response_payloads: bool = Field(alias="SAVE_RESPONSE_PAYLOADS")
    max_request_body_bytes: int = Field(alias="MAX_REQUEST_BODY_BYTES")
    job_result_ttl_seconds: int = Field(alias="JOB_RESULT_TTL_SECONDS")
    retention_cleanup_enabled: bool = Field(alias="RETENTION_CLEANUP_ENABLED")
    retention_cleanup_interval_hours: int = Field(alias="RETENTION_CLEANUP_INTERVAL_HOURS")
    retention_audit_log_days: int = Field(alias="RETENTION_AUDIT_LOG_DAYS")
    retention_job_days: int = Field(alias="RETENTION_JOB_DAYS")
    retention_usage_days: int = Field(alias="RETENTION_USAGE_DAYS")


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
