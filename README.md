# HostedDashboard

Administrator Dashboard with local AI triage and provider recommendations.

## Local setup

Start the backend first, as described in the HandymanBackend README, and create your
login with its `set_super_admin` script. Put `AI_URL=http://127.0.0.1:8080` in the
backend's `.env` to use the AI service below. Without it, handymen are ranked by
distance, rating and free time.

Required software:

- Python 3.9 or newer
- Node.js and npm
- [Ollama](https://ollama.com/download)

Windows:

```bat
scripts\start-local.bat
```

macOS or Linux:

```bash
./scripts/start-local.sh
```

The first run downloads `qwen3:8b`, installs Dashboard packages when needed,
and starts both local services:

- AI API: `http://127.0.0.1:8080`
- Dashboard: `http://127.0.0.1:3000/job-management`

The Dashboard only talks to the backend, which asks the AI service for suggestions.

Manual setup and troubleshooting are in
[`ai-service/docs/LOCAL_SETUP.md`](ai-service/docs/LOCAL_SETUP.md).

## Development server

Every push to `development` that changes the dashboard is tested and put on the development server. The setup is in
`deploy/README.md` in the HandymanBackend repository. On the server the dashboard and the API share one address, so no
setting is needed. For another address, set `REACT_APP_API_URL` when building.

## Components

- `handyman-admin-dashboard/`: React administrator interface
- `ai-service/`: FTS5 retrieval, Qwen triage, deterministic validation, provider
  filtering, and weighted ranking

The LLM interprets the request. Verification, availability, workload, service-family fit,
distance, and assignment remain deterministic business rules.

## Verification

```bash
cd ai-service
python3 -m unittest discover -s tests -v
python3 -m app.evals.run_baseline

cd ../handyman-admin-dashboard
npm test -- --watchAll=false
npm run build
```
