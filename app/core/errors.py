from dataclasses import dataclass, field
from typing import Any


@dataclass(slots=True)
class ErrorCode:
    code: str
    http_status: int
    retryable: bool


ERRORS = {
    "REQ_INVALID_JSON": ErrorCode("REQ_INVALID_JSON", 400, False),
    "REQ_SCHEMA_VALIDATION_FAILED": ErrorCode("REQ_SCHEMA_VALIDATION_FAILED", 400, False),
    "AUTH_MISSING_CREDENTIALS": ErrorCode("AUTH_MISSING_CREDENTIALS", 401, False),
    "AUTH_INVALID_API_KEY": ErrorCode("AUTH_INVALID_API_KEY", 401, False),
    "AUTH_INVALID_ADMIN_KEY": ErrorCode("AUTH_INVALID_ADMIN_KEY", 401, False),
    "AUTH_APP_DISABLED": ErrorCode("AUTH_APP_DISABLED", 403, False),
    "APP_ALREADY_EXISTS": ErrorCode("APP_ALREADY_EXISTS", 409, False),
    "APP_NOT_FOUND": ErrorCode("APP_NOT_FOUND", 404, False),
    "MODEL_NOT_FOUND": ErrorCode("MODEL_NOT_FOUND", 404, False),
    "MODEL_NOT_ALLOWED": ErrorCode("MODEL_NOT_ALLOWED", 403, False),
    "UPSTREAM_TIMEOUT": ErrorCode("UPSTREAM_TIMEOUT", 504, True),
    "UPSTREAM_UNAVAILABLE": ErrorCode("UPSTREAM_UNAVAILABLE", 503, True),
    "UPSTREAM_BAD_REQUEST": ErrorCode("UPSTREAM_BAD_REQUEST", 502, False),
    "UPSTREAM_PROVIDER_ERROR": ErrorCode("UPSTREAM_PROVIDER_ERROR", 502, True),
    "INTERNAL_CONFIG_ERROR": ErrorCode("INTERNAL_CONFIG_ERROR", 500, False),
    "INTERNAL_STORAGE_ERROR": ErrorCode("INTERNAL_STORAGE_ERROR", 500, False),
    "INTERNAL_UNKNOWN_ERROR": ErrorCode("INTERNAL_UNKNOWN_ERROR", 500, False),
    "JOB_NOT_FOUND": ErrorCode("JOB_NOT_FOUND", 404, False),
    "JOB_NOT_COMPLETED": ErrorCode("JOB_NOT_COMPLETED", 409, False),
    "JOB_ALREADY_TERMINAL": ErrorCode("JOB_ALREADY_TERMINAL", 409, False),
    "JOB_CANCELLED": ErrorCode("JOB_CANCELLED", 409, False),
}


@dataclass(slots=True)
class AppError(Exception):
    code: str
    message: str
    details: dict[str, Any] = field(default_factory=dict)

    @property
    def spec(self) -> ErrorCode:
        return ERRORS[self.code]


def error_response_payload(error: AppError, request_id: str) -> dict[str, Any]:
    return {
        "error": {
            "code": error.code,
            "message": error.message,
            "request_id": request_id,
            "retryable": error.spec.retryable,
            "details": error.details,
        }
    }
