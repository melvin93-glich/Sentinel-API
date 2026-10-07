from unittest.mock import MagicMock
from services.gemini_agent import GeminiAgent, MODEL_NAME


def test_gemini_agent_fallback_without_key():
    agent = GeminiAgent(api_key="")
    incident = {
        "title": "Credential Stuffing Burst",
        "client_name": "Acme Corp",
        "risk_score": 85,
        "severity": "CRITICAL",
        "breakdown": [{"signal": "burst", "points": 85}],
    }
    result = agent.investigate(incident)

    assert result["success"] is False
    assert result["provider"] == "fallback_engine"
    assert "Acme Corp" in result["report"]
    assert "85/100" in result["report"]


def test_gemini_agent_mock_success_path():
    agent = GeminiAgent(api_key="fake_key_for_testing")
    
    mock_response = MagicMock()
    mock_response.text = "### Executive Summary\nSuspicious activity verified by Gemini 3.6 Flash."

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response
    agent._client = mock_client

    incident = {
        "title": "SQL Injection Attempt",
        "client_name": "Stripe Payments",
        "risk_score": 92,
        "severity": "CRITICAL",
        "breakdown": [{"signal": "sql_injection", "points": 92}],
    }

    result = agent.investigate(incident, related_requests=[{"endpoint": "/api/login", "method": "POST", "status_code": 401}])

    assert result["success"] is True
    assert result["model"] == MODEL_NAME
    assert result["provider"] == "google-genai"
    assert "Suspicious activity verified by Gemini 3.6 Flash" in result["report"]
    assert mock_client.models.generate_content.called


def test_help_assistant_fallback():
    agent = GeminiAgent(api_key="")
    res = agent.help_assistant("How do honeypots work?")
    assert res["success"] is True
    assert "Honeypot" in res["answer"]
    assert res["model"] == "fallback_knowledge_base"


def test_help_assistant_mock_success():
    agent = GeminiAgent(api_key="fake_key_for_testing")
    mock_response = MagicMock()
    mock_response.text = "SentinelAPI uses token buckets for rate limiting."

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = mock_response
    agent._client = mock_client

    res = agent.help_assistant("Explain token rate limits")
    assert res["success"] is True
    assert res["answer"] == "SentinelAPI uses token buckets for rate limiting."
    assert mock_client.models.generate_content.called

