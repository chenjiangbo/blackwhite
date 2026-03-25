import asyncio
from typing import Any, AsyncIterator

from redis.asyncio import Redis

from app.core.utils import json_dumps


class RedisStore:
    def __init__(self, redis_url: str, result_ttl_seconds: int) -> None:
        self._redis_url = redis_url
        self._result_ttl_seconds = result_ttl_seconds
        self._client: Redis | None = None

    async def connect(self) -> None:
        self._client = Redis.from_url(self._redis_url, decode_responses=True)
        await self._client.ping()

    async def close(self) -> None:
        if self._client is not None:
            await self._client.close()

    @property
    def client(self) -> Redis:
        if self._client is None:
            raise RuntimeError("Redis client is not initialized")
        return self._client

    async def ping(self) -> None:
        await self.client.ping()

    async def set_job_status(self, job_id: str, status: str, stage: str) -> None:
        await self.client.hset(f"job:{job_id}", mapping={"status": status, "stage": stage})
        await self.client.expire(f"job:{job_id}", self._result_ttl_seconds)

    async def publish_event(self, job_id: str, event: str, data: dict[str, Any]) -> None:
        await self.client.xadd(f"job:{job_id}:events", {"event": event, "data": json_dumps(data)})
        await self.client.expire(f"job:{job_id}:events", self._result_ttl_seconds)

    async def stream_events(self, job_id: str) -> AsyncIterator[dict[str, str]]:
        stream_key = f"job:{job_id}:events"
        last_id = "0-0"
        while True:
            events = await self.client.xread({stream_key: last_id}, block=15000, count=20)
            if not events:
                yield {"event": "ping", "data": "{}"}
                continue
            for _, stream_events in events:
                for event_id, payload in stream_events:
                    last_id = event_id
                    yield {"event": payload["event"], "data": payload["data"]}
                    if payload["event"] in {"error"}:
                        return
                    if payload["event"] == "status" and '"status":"succeeded"' in payload["data"]:
                        return
                    if payload["event"] == "status" and '"status":"canceled"' in payload["data"]:
                        return

