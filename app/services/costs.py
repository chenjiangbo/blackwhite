from decimal import Decimal
from typing import Any


class CostService:
    def estimate(self, response_payload: dict[str, Any]) -> dict[str, Any]:
        usage = response_payload.get("usage") or {}
        model = response_payload.get("model") or ""
        prompt_tokens = int(usage.get("prompt_tokens") or usage.get("input_tokens") or 0)
        completion_tokens = int(usage.get("completion_tokens") or usage.get("output_tokens") or 0)
        total_tokens = int(usage.get("total_tokens") or prompt_tokens + completion_tokens)
        estimated_cost = self._extract_cost(usage)
        search_enabled = False
        if isinstance(response_payload.get("plugins"), list):
            search_enabled = any(item.get("id") == "web" for item in response_payload["plugins"] if isinstance(item, dict))
        return {
            "model": model,
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "total_tokens": total_tokens,
            "estimated_cost": float(estimated_cost),
            "search_enabled": search_enabled,
        }

    def _extract_cost(self, usage: dict[str, Any]) -> Decimal:
        if usage.get("cost") is not None:
            return Decimal(str(usage["cost"]))
        cost_details = usage.get("cost_details") or {}
        if cost_details.get("upstream_inference_cost") is not None:
            return Decimal(str(cost_details["upstream_inference_cost"]))
        if cost_details.get("upstream_inference_input_cost") is not None or cost_details.get("upstream_inference_output_cost") is not None:
            return Decimal(str(cost_details.get("upstream_inference_input_cost") or 0)) + Decimal(
                str(cost_details.get("upstream_inference_output_cost") or 0)
            )
        return Decimal("0")
