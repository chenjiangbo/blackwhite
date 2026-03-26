from app.services.model_capabilities import derive_model_capabilities


def test_derives_google_multimodal_capabilities() -> None:
    result = derive_model_capabilities(
        {
            "id": "google/gemini-2.5-pro",
            "top_provider": {"name": "Google"},
            "supported_parameters": ["max_tokens", "tool_choice", "tools"],
            "architecture": {
                "input_modalities": ["text", "image", "file", "audio", "video"],
                "output_modalities": ["text"],
            },
        }
    )

    assert result["supported_endpoints"] == ["CHAT", "MM"]
    assert result["supports_streaming"] is True
    assert result["supports_tools"] is True
    assert result["supports_web_search"] is False


def test_derives_openai_vision_and_search_capabilities() -> None:
    result = derive_model_capabilities(
        {
            "id": "openai/gpt-4o",
            "top_provider": {"name": "OpenAI"},
            "supported_parameters": ["tools", "web_search_options"],
            "architecture": {
                "input_modalities": ["text", "image", "file"],
                "output_modalities": ["text"],
            },
        }
    )

    assert result["supported_endpoints"] == ["CHAT", "VISION"]
    assert result["supports_streaming"] is True
    assert result["supports_tools"] is True
    assert result["supports_web_search"] is True


def test_derives_embedding_capabilities() -> None:
    result = derive_model_capabilities(
        {
            "id": "openai/text-embedding-3-large",
            "supported_parameters": ["dimensions", "encoding_format"],
            "architecture": {
                "input_modalities": ["text"],
                "output_modalities": ["embeddings"],
            },
        }
    )

    assert result["supported_endpoints"] == ["EMBED"]
    assert result["supports_streaming"] is False
    assert result["supports_tools"] is False
