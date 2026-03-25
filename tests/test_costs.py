from app.services.costs import CostService


def test_cost_estimate_extracts_usage_fields():
    service = CostService()
    result = service.estimate(
        {
            "model": "google/gemini-3.1-flash-lite-preview",
            "usage": {
                "prompt_tokens": 10,
                "completion_tokens": 20,
                "total_tokens": 30,
                "cost": 0.123,
            },
        }
    )
    assert result["prompt_tokens"] == 10
    assert result["completion_tokens"] == 20
    assert result["total_tokens"] == 30
    assert result["estimated_cost"] == 0.123
