from typing import Any


def derive_model_capabilities(raw: dict[str, Any]) -> dict[str, Any]:
    supported_parameters = _normalize_string_list(raw.get("supported_parameters"))
    architecture = raw.get("architecture") if isinstance(raw.get("architecture"), dict) else None
    input_modalities = _normalize_string_list((architecture or {}).get("input_modalities"))
    output_modalities = _normalize_string_list((architecture or {}).get("output_modalities"))

    supported_endpoints = _derive_supported_endpoints(
        model_id=str(raw.get("id") or ""),
        provider=str((raw.get("top_provider") or {}).get("name") or raw.get("canonical_slug") or ""),
        input_modalities=input_modalities,
        output_modalities=output_modalities,
    )

    return {
        "architecture": architecture,
        "supported_parameters": supported_parameters or None,
        "supported_endpoints": supported_endpoints or None,
        "supports_streaming": _supports_streaming(output_modalities),
        "supports_tools": "tools" in supported_parameters or "tool_choice" in supported_parameters,
        "supports_web_search": "web_search_options" in supported_parameters,
    }


def _normalize_string_list(value: Any) -> list[str]:
    if not isinstance(value, list):
        return []
    items: list[str] = []
    for item in value:
        if isinstance(item, str):
            normalized = item.strip()
            if normalized and normalized not in items:
                items.append(normalized)
    return items


def _derive_supported_endpoints(
    *,
    model_id: str,
    provider: str,
    input_modalities: list[str],
    output_modalities: list[str],
) -> list[str]:
    normalized_input = {value.lower() for value in input_modalities}
    normalized_output = {value.lower() for value in output_modalities}
    haystack = f"{model_id} {provider}".lower()
    endpoints: list[str] = []

    if "embedding" in normalized_output or "embeddings" in normalized_output or "embed" in haystack:
        endpoints.append("EMBED")

    if "text" in normalized_output and "EMBED" not in endpoints:
        endpoints.append("CHAT")

    rich_media_inputs = {"audio", "video"}
    if normalized_input.intersection(rich_media_inputs):
        endpoints.append("MM")
    elif "image" in normalized_input:
        if "google" in haystack or "gemini" in haystack or "vertex" in haystack:
            endpoints.append("MM")
        else:
            endpoints.append("VISION")

    return endpoints


def _supports_streaming(output_modalities: list[str]) -> bool | None:
    if not output_modalities:
        return None
    normalized_output = {value.lower() for value in output_modalities}
    if "embedding" in normalized_output or "embeddings" in normalized_output:
        return False
    return "text" in normalized_output
