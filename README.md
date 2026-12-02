# SentinelAPI

A local-first, AI-assisted API security gateway for hackathon demos. SentinelAPI routes API-key-authenticated demo traffic through a Redis token bucket, explainable deterministic risk engine, MongoDB audit trail, optional Isolation Forest enrichment, and a live Socket.IO dashboard.

> Gemini is optional. Add `GEMINI_API_KEY` to `backend/.env` to enable read-only investigation and help responses; without it, the deterministic fallback is used. Deterministic policy remains the only enforcement authority.

## Architecture

| Layer | Technology | Purpose |
| --- | --- | --- |
| Dashboard | React + Vite + Tailwind + Recharts + React Flow | Real-time dark-mode security command center |
| API gateway | Flask + Flask-SocketIO + JWT + CORS | Demo API lab, management API, real-time event stream |
| State | MongoDB + Redis | Audit/event storage, client data, token buckets, short-window telemetry |
| Detection | Deterministic risk engine + scikit-learn Isolation Forest | Explainable policy decisions with optional anomaly signal |
| Simulator | Python requests module | Local-only controlled demo-lab attack scenarios |

## Prerequisites

- Python 3.11+
- Node.js 20+
- Docker Desktop (for MongoDB and Redis) or separately running MongoDB/Redis instances

## Local setup

### 1. Start MongoDB and Redis

```bash
docker compose up -d mongo redis
```

Docker exposes MongoDB at `mongodb://localhost:27018` and Redis at `redis://localhost:6379/0`. If Docker is unavailable, adjust `MONGO_URI` for your locally installed MongoDB instance.

### 2. Start the Flask gateway

```bash
cd backend
python -m venv .venv
# Windows Git Bash
source .venv/Scripts/activate
python -m pip install -r requirements.txt
cp .env.example .env
python scripts/seed.py
python app.py
```

The server listens at `http://127.0.0.1:5000`. Verify it with:

```bash
curl http://127.0.0.1:5000/health
```

The initial seed creates dashboard credentials:

- Email: `demo@sentinel.local`
- Password: `sentinel-demo-password`

It prints a demo API key exactly once. Keep it to use API Lab traffic or a simulator run. If it is lost, log in and rotate/create a key in **API Management**.

Password reset is deliberately disabled until an out-of-band email delivery provider is integrated; reset tokens are never returned by the API.

### 3. Start the dashboard

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open the Vite URL printed in the terminal, normally `http://localhost:5173`.

### 4. Optional standalone simulator

The dashboard simulator is preferred. To run the CLI simulator, copy the printed key into `simulator/.env`:

```bash
cd simulator
cp .env.example .env
python -m pip install requests python-dotenv
python simulator.py request_burst --intensity 7
```

The simulator validates its target in the gateway and is restricted to `localhost`/`127.0.0.1` demo-lab traffic.

## Demo API lab

All demo endpoints require `X-API-Key: sk_live_...`:

| Method | Endpoint | Token cost |
| --- | --- | ---: |
| `POST` | `/api/login` | 10 |
| `GET` | `/api/profile` | 1 |
| `GET` | `/api/data` | 5 |
| `POST` | `/api/transfer` | 50 |
| any | `/api/honeypot/admin` | 1 |
| any | `/api/honeypot/debug` | 1 |

Rate-limit responses include `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `Retry-After` headers. Raw API keys, authorization headers, and request bodies are never persisted or broadcast.

## Deterministic policy

| Score | Level | Enforcement |
| ---: | --- | --- |
| 0–30 | `ALLOW` | Allow |
| 31–60 | `RATE_LIMIT` | Limit |
| 61–80 | `HIGH` | Throttle + challenge |
| 81–100 | `CRITICAL` | Block |

Signals are stored in every risk-score breakdown: burst traffic, rate-limit violations, unnaturally regular timing, endpoint scanning, failure ratio, exploit markers, honeypot access, and the optional ML anomaly result.

## Model workflow

Before traffic exists, generate deterministic synthetic training data:

```bash
cd backend
python scripts/generate_training_data.py
```

Or use **Settings → Train synthetic bootstrap model**. The trained artifact is local-only in `backend/instance/models/`, checks its hash against MongoDB metadata before load, and never replaces deterministic enforcement.

## Tests

```bash
cd backend
python -m pytest tests -q
```

The token-bucket math and risk engine are deterministic and unit-testable without MongoDB or Redis. Redis integration is exercised by live demo traffic using its Lua script.

## Suggested live-demo script

1. Start MongoDB, Redis, Flask, seed data, then the frontend.
2. Log in with the seeded account and show the populated Overview timeline.
3. In **API Management**, create a client and copy its one-time key.
4. Open **Attack Simulator**, paste that key, choose **Request burst**, set intensity to 7, and start.
5. Watch Overview, Live Traffic, and Threat Analysis update through Socket.IO.
6. Run **Timing anomaly** to show regularity/scanning and honeypot telemetry.
7. Open **Settings** and train the local synthetic Isolation Forest; repeat a scenario to show the ML enrichment signal.
8. Open **AI Security Analyst** and explain that it uses the deterministic fallback unless `GEMINI_API_KEY` is configured; policy enforcement remains isolated from the read-only analyst.

## Deployment shape

- `frontend/` is deployable to Vercel with `VITE_API_URL` pointing to Flask.
- `backend/` is deployable to Render or Railway with MongoDB Atlas and Redis Cloud URLs in environment variables.
- Set strong `SECRET_KEY`, `JWT_SECRET_KEY`, `API_KEY_PEPPER`, `PII_HASH_SALT`, CORS origins, and the local-only simulator secret before deployment. The backend refuses to start outside development if these are missing or still use the example placeholders.
- The simulator is local-only by default. For an authorized deployed demo, set `SIMULATOR_TARGET_BASE_URL` to the gateway's own public URL and explicitly set `SIMULATOR_ALLOW_REMOTE_TARGET=true`; it never accepts a target URL from a dashboard user.
