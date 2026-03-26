import argparse
import json
import time
import urllib.request
from typing import Any


def http_json(url: str, *, method: str = "GET", body: dict[str, Any] | None = None, headers: dict[str, str] | None = None, timeout: int = 120):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    request = urllib.request.Request(url, data=data, method=method)
    final_headers = {"Content-Type": "application/json"}
    if headers:
        final_headers.update(headers)
    for key, value in final_headers.items():
        request.add_header(key, value)
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.load(response)


def http_text(url: str, *, method: str = "GET", body: dict[str, Any] | None = None, headers: dict[str, str] | None = None, timeout: int = 120) -> str:
    data = json.dumps(body).encode("utf-8") if body is not None else None
    request = urllib.request.Request(url, data=data, method=method)
    final_headers = headers or {}
    for key, value in final_headers.items():
        request.add_header(key, value)
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return response.read().decode("utf-8", errors="ignore")


def assert_true(condition: bool, message: str) -> None:
    if not condition:
        raise RuntimeError(message)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--console-base-url", default="http://127.0.0.1:3001")
    args = parser.parse_args()

    base = args.console_base_url.rstrip("/")

    for path in ["", "/chat", "/jobs", "/requests", "/stream", "/logs", "/usage", "/keys", "/models", "/docs"]:
        text = http_text(f"{base}{path or '/'}", headers={"Accept": "text/html"})
        assert_true("AI Gateway" in text or "Gateway" in text, f"Page load failed for {path or '/'}")

    dashboard = http_json(f"{base}/api/admin/dashboard?since_hours=24&query=console")
    assert_true("request_count" in dashboard, "Dashboard response missing request_count")

    sync_models = http_json(f"{base}/api/admin/models/sync", method="POST", body={})
    assert_true(sync_models["synced_count"] > 0, "Model sync returned empty catalog")
    managed_models = http_json(f"{base}/api/admin/models?page=1&page_size=50&query=google%2Fgemini-2.5")
    target_model = next((item for item in managed_models["items"] if item["id"] == "google/gemini-2.5-flash-lite"), None)
    assert_true(target_model is not None, "Managed model catalog missing flash-lite")
    enabled_model = http_json(
        f"{base}/api/admin/models/google/gemini-2.5-flash-lite",
        method="PATCH",
        body={"is_enabled": True},
    )
    assert_true(enabled_model["is_enabled"] is True, "Failed to enable flash-lite model")
    app_models = http_json(f"{base}/api/gateway/models")
    active_model = app_models["data"][0]["id"]
    assert_true(any(item["id"] == active_model for item in app_models["data"]), "Gateway models missing enabled model")

    created_app_id = f"console-smoke-{int(time.time())}"
    created = http_json(
        f"{base}/api/admin/apps",
        method="POST",
        body={
            "app_id": created_app_id,
            "app_name": "Console Smoke",
            "api_key": "console-smoke-secret-123",
            "tenant_id": "smoke",
        },
    )
    assert_true(created["app_id"] == created_app_id, "App creation returned unexpected app_id")
    assert_true(bool(created.get("api_key")), "App creation did not return api_key")

    disabled = http_json(
        f"{base}/api/admin/apps/{created_app_id}",
        method="PATCH",
        body={"is_enabled": False},
    )
    assert_true(disabled["is_enabled"] is False, "App disable failed")
    enabled = http_json(
        f"{base}/api/admin/apps/{created_app_id}",
        method="PATCH",
        body={"is_enabled": True},
    )
    assert_true(enabled["is_enabled"] is True, "App enable failed")

    sync_payload = http_json(
        f"{base}/api/gateway/chat/completions",
        method="POST",
        body={
            "model": active_model,
            "stream": False,
            "messages": [{"role": "user", "content": "Reply with the exact text: sync-ok"}],
        },
    )
    sync_text = sync_payload["choices"][0]["message"]["content"]
    assert_true("sync-ok" in sync_text, "Sync chat response mismatch")

    stream_text = http_text(
        f"{base}/api/gateway/chat/completions",
        method="POST",
        body={
            "model": active_model,
            "stream": True,
            "messages": [{"role": "user", "content": "Count from 1 to 5 with commas only."}],
        },
        headers={"Content-Type": "application/json", "Accept": "text/event-stream"},
    )
    assert_true("data:" in stream_text and "[DONE]" in stream_text, "Streaming chat SSE did not complete")

    search_payload = http_json(
        f"{base}/api/gateway/chat/completions",
        method="POST",
        body={
            "model": active_model,
            "stream": False,
            "plugins": [{"id": "web", "engine": "exa", "max_results": 3}],
            "messages": [{"role": "user", "content": "Use web search to tell me one recent AI infrastructure update in one short sentence with a source."}],
        },
        timeout=180,
    )
    assert_true(len(search_payload["choices"][0]["message"]["content"]) > 20, "Search chat response too short")

    job = http_json(
        f"{base}/api/gateway/jobs",
        method="POST",
        body={
            "model": active_model,
            "plugins": [{"id": "web", "engine": "exa", "max_results": 3}],
            "messages": [{"role": "user", "content": "Use web search and give one recent AI infrastructure update in one sentence."}],
        },
    )
    job_id = job["job_id"]
    events_text = http_text(f"{base}/api/gateway/jobs/{job_id}/events", headers={"Accept": "text/event-stream"}, timeout=60)
    assert_true("event: status" in events_text, "Job events stream missing status event")
    for _ in range(60):
        state = http_json(f"{base}/api/gateway/jobs/{job_id}")
        if state["status"] in {"succeeded", "failed", "canceled"}:
            break
        time.sleep(1)
    assert_true(state["status"] == "succeeded", f"Job did not succeed: {state['status']}")
    result = http_json(f"{base}/api/gateway/jobs/{job_id}/result")
    assert_true(len(result["choices"][0]["message"]["content"]) > 20, "Job result too short")

    cancel_job = http_json(
        f"{base}/api/gateway/jobs",
        method="POST",
        body={
            "model": active_model,
            "messages": [{"role": "user", "content": "Write a detailed 20 point report about the history of machine learning, each point with 2 sentences."}],
        },
    )
    canceled = http_json(f"{base}/api/gateway/jobs/{cancel_job['job_id']}/cancel", method="POST", body={})
    assert_true(canceled["status"] == "canceled", "Job cancel failed")

    usage = http_json(f"{base}/api/admin/usage?page=1&page_size=20&since_hours=24&endpoint_type=chat_completions")
    requests = http_json(f"{base}/api/admin/requests?page=1&page_size=20&since_hours=24&status_class=success")
    logs = http_json(f"{base}/api/admin/logs?page=1&page_size=20&since_hours=24")
    apps = http_json(f"{base}/api/admin/apps?page=1&page_size=20&since_hours=24&enabled=true")
    assert_true(len(usage["items"]) > 0, "Usage records are empty")
    assert_true(len(requests["items"]) > 0, "Request records are empty")
    assert_true(len(logs["items"]) > 0, "Log records are empty")
    assert_true(len(apps["items"]) > 0, "Apps records are empty")

    print("console smoke passed")


if __name__ == "__main__":
    main()
