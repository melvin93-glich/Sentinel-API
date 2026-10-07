import json
import logging
import os
from typing import Any

try:
    from google import genai
except ImportError:
    genai = None

logger = logging.getLogger(__name__)

MODEL_NAME = "gemini-3.6-flash"

SYSTEM_INSTRUCTION = """You are SentinelAPI's AI Security Analyst operating in a STRICT READ-ONLY investigation capacity.
You analyze security incident signals, telemetry features, risk breakdowns, and API request traffic to produce clear, actionable incident investigation reports for API security operators.
You have NO authority to mutate policy, block clients, or execute write actions.

Produce a clear, structured analysis in standard Markdown format containing:
1. **Executive Summary**: Brief overview of the security anomaly or threat.
2. **Attack Pattern Analysis**: Specific vectors observed (e.g. rate limit bursts, credential stuffing, honeypot hits, data exfiltration attempts).
3. **Evidence Trace**: key telemetry points (IP hash, endpoint costs, risk breakdown, anomaly scores).
4. **Threat Level Assessment**: Evaluation of severity (ALLOW, RATE_LIMIT, HIGH, CRITICAL).
5. **Recommended Mitigation**: Concrete, actionable guidance for security engineers.
"""


class GeminiAgent:
    def __init__(self, api_key: str | None = None):
        self.api_key = api_key if api_key is not None else os.getenv("GEMINI_API_KEY", "").strip()
        self._client = None
        if self.api_key and genai is not None:
            try:
                self._client = genai.Client(api_key=self.api_key)
            except Exception as err:
                logger.warning("Failed to initialize Google GenAI client: %s", err)

    def investigate(self, incident: dict[str, Any], related_requests: list[dict[str, Any]] | None = None) -> dict[str, Any]:
        """
        Generates a comprehensive investigation report using gemini-2.5-flash.
        """
        related_requests = related_requests or []
        client_name = incident.get("client_name", "Unknown Client")
        risk_score = incident.get("risk_score", 0)
        risk_level = incident.get("severity", incident.get("risk_level", "HIGH"))
        title = incident.get("title", f"Security Anomaly - {client_name}")
        breakdown = incident.get("breakdown", [])

        # Build telemetry summary for prompt
        sample_logs = []
        for req in related_requests[:10]:
            sample_logs.append({
                "endpoint": req.get("endpoint"),
                "method": req.get("method"),
                "status_code": req.get("status_code"),
                "decision": req.get("decision"),
                "risk_score": req.get("risk_score"),
                "ip_hash": req.get("ip_hash"),
                "markers": req.get("payload_markers", []),
                "timestamp": str(req.get("timestamp")),
            })

        prompt = f"""Investigate the following API Security Incident:

### Incident Details
- **Title**: {title}
- **Client**: {client_name}
- **Risk Score**: {risk_score} / 100
- **Severity Level**: {risk_level}
- **Status**: {incident.get("status", "open")}
- **Created At**: {incident.get("created_at")}

### Rule Engine Breakdown
{json.dumps(breakdown, indent=2)}

### Related Traffic Telemetry (Recent Requests)
{json.dumps(sample_logs, indent=2)}

Please provide your complete security investigation report.
"""

        if self._client is not None:
            try:
                response = self._client.models.generate_content(
                    model=MODEL_NAME,
                    contents=prompt,
                    config={
                        "system_instruction": SYSTEM_INSTRUCTION,
                        "temperature": 0.2,
                    }
                )
                report_markdown = response.text or "No report content returned from model."
                return {
                    "success": True,
                    "model": MODEL_NAME,
                    "report": report_markdown,
                    "investigated_at": incident.get("updated_at") or incident.get("created_at"),
                    "provider": "google-genai",
                }
            except Exception as exc:
                logger.error("Error calling Gemini API (%s): %s", MODEL_NAME, exc)
                # Fallback to local deterministic analysis summary
                return self._generate_fallback_report(title, client_name, risk_score, risk_level, breakdown, sample_logs, str(exc))
        else:
            return self._generate_fallback_report(title, client_name, risk_score, risk_level, breakdown, sample_logs, "Gemini API client not initialized or API key missing.")

    def _generate_fallback_report(self, title: str, client: str, score: int, level: str, breakdown: list, samples: list, reason: str) -> dict[str, Any]:
        fallback_md = f"""### Executive Summary
Incident **"{title}"** associated with client **{client}** registered a risk score of **{score}/100** ({level}).

*(Note: Live call to `{MODEL_NAME}` returned fallback due to: {reason})*

### Attack Pattern Analysis
- **Trigger Signals**: {", ".join(b.get("signal", "anomaly") for b in breakdown) if breakdown else "Heuristic threshold breached"}
- **Target Endpoints**: {", ".join(set(s.get("endpoint", "") for s in samples if s.get("endpoint"))) or "N/A"}

### Evidence Trace
- **Sample Request Count**: {len(samples)}
- **Highest Status Code**: {max((s.get("status_code", 200) for s in samples), default=200)}

### Recommended Mitigation
1. Verify API Key permissions for client **{client}**.
2. Audit burst thresholds and token refill rates.
3. Review payload markers and honeypot hits.
"""
        return {
            "success": False,
            "model": MODEL_NAME,
            "report": fallback_md,
            "note": reason,
            "provider": "fallback_engine",
        }

    def help_assistant(self, query: str, history: list[dict[str, str]] | None = None) -> dict[str, Any]:
        """
        Provides AI help assistance for SentinelAPI system, features, and security operations.
        """
        help_instruction = """You are SentinelAPI's embedded AI Help Assistant.
Your job is to answer questions about SentinelAPI: an enterprise API Gateway and Threat Intelligence platform.

SentinelAPI Core Concepts & Knowledge Base:
- **Overview**: Monitors real-time API request volume, block counts, active threats, token bucket refill rates for API clients.
- **Live Traffic**: Streams real-time API request logs showing client name, endpoint, status code, decision (ALLOW, RATE_LIMIT, THROTTLE_CHALLENGE, BLOCK), and payload markers.
- **Threat Analysis**: Displays risk distribution, attack signal breakdowns (rate limit bursts, honeypot traps, payload injection, anomaly score), high-risk client leaderboards, and attack topology graphs.
- **API Clients**: Manage client credentials, token bucket capacities, refill rates (tokens/sec), and statuses (ACTIVE, REVOKED).
- **Endpoint Rules**: Configure token costs per endpoint (standard endpoints cost 1 token, heavy analytics cost 5 tokens).
- **Honeypot Decoys**: Traps (e.g. /api/honeypot/admin) set to catch malicious scanners. Triggering a honeypot spikes risk scores.
- **Incidents & AI Investigation**: High-risk alerts triggering security cases. Clicking "Investigate with AI" uses Gemini to produce threat reports.
- **Audit Logs**: Traces operator actions (updating limits, revoking keys, resolving incidents).

Guidelines:
- Keep answers concise, clear, and formatted in clean Markdown.
- Provide step-by-step guidance on how to navigate SentinelAPI UI for operator tasks.
- Keep a helpful, professional tone.
"""
        if self._client is not None:
            try:
                contents = []
                if history:
                    for msg in history[-6:]:
                        role = "user" if msg.get("role") == "user" else "model"
                        contents.append({"role": role, "parts": [{"text": msg.get("content", "")}]})
                contents.append({"role": "user", "parts": [{"text": query}]})

                response = self._client.models.generate_content(
                    model=MODEL_NAME,
                    contents=contents,
                    config={
                        "system_instruction": help_instruction,
                        "temperature": 0.4,
                    }
                )
                return {
                    "success": True,
                    "answer": response.text or "I am currently unable to generate a response.",
                    "model": MODEL_NAME,
                }
            except Exception as exc:
                logger.error("Error in AI Help Assistant call: %s", exc)
                return self._generate_fallback_help(query)
        else:
            return self._generate_fallback_help(query)

    def _generate_fallback_help(self, query: str) -> dict[str, Any]:
        q_lower = query.lower()
        if "honeypot" in q_lower:
            ans = "### SentinelAPI Honeypots\nHoneypot decoys (such as `/api/honeypot/admin`) trap unauthorized scanners. When hit, SentinelAPI immediately flags the client with a high risk score and triggers an alert incident."
        elif "incident" in q_lower or "investigat" in q_lower:
            ans = "### Incidents & AI Investigation\nSentinelAPI auto-generates Incidents when client risk scores exceed thresholds. You can click **Investigate** on any incident to run a Gemini AI threat report analysis."
        elif "token" in q_lower or "budget" in q_lower or "client" in q_lower:
            ans = "### API Clients & Token Buckets\nSentinelAPI enforces rate limits using token buckets. Each client has a **Bucket Size** and **Refill Rate**. You can adjust these in **API Clients** or set per-endpoint costs in **Endpoint Rules**."
        else:
            ans = "### SentinelAPI AI Assistant\nI am your security co-pilot for SentinelAPI. You can ask me about:\n- How token bucket rate limiting works\n- Navigating Live Traffic & Threat Analysis\n- Setting up Honeypot decoys\n- Reviewing AI Incident Investigations"
        
        return {
            "success": True,
            "answer": ans,
            "model": "fallback_knowledge_base"
        }

