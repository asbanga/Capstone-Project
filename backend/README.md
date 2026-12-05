# Hot Food Near You: Backend

FastAPI app that implements `CapstoneAPIContract.pdf` (base path `/api/v1`).

## Setup (once per machine)

1. Install [uv](https://docs.astral.sh/uv/):
   - macOS: `brew install uv`
   - macOS/Linux: `curl -LsSf https://astral.sh/uv/install.sh | sh`
   - Windows: `powershell -c "irm https://astral.sh/uv/install.ps1 | iex"`
2. From `backend/`:
   ```bash
   uv sync                  # installs the pinned Python and dependencies into .venv
   cp .env.example .env     # then fill in values
   ```

## Common commands (from `backend/`)

```bash
uv run fastapi dev app/main.py   # dev server at http://localhost:8000, docs at /docs
uv run pytest                    # tests
uv run ruff check .              # lint
uv add <pkg>                     # add a dependency (updates pyproject.toml and uv.lock)
```

Commit `pyproject.toml` and `uv.lock`. Never commit `.env` or `.venv/`.

## Controlling Places cost

Google bills each Nearby Search at the highest price tier of any field we ask for. Pick
the cheapest level that covers what you're testing:

| Level | How | Google calls | Ratings |
|---|---|---|---|
| Demo data | frontend `USE_MOCK_API=true` | none | fake |
| Pro | `PLACES_DATA_TIER=pro` | Pro tier (5,000 free/month) | **placeholder** (stable per restaurant) |
| Enterprise | `PLACES_DATA_TIER=enterprise` (or unset) | Enterprise tier (1,000 free/month) | real |

Photos are billed per image, separately. `PLACES_PHOTOS=false` turns them off: `photo_url`
is null and `/restaurants/photo` returns 404. Unset means on.

The server logs a warning at startup for each cheap setting, and `/api/v1/health` shows
both. **The showcase backend must run `enterprise` with photos on.**

### Call limits

Every Google call (Nearby Search or a photo) is counted. Past either limit, the backend
doesn't call Google; it returns `503 { "error": "..." }`, which the app shows as a message.
This stops a buggy client (for example, a fetch on every render) from draining the key.

| Variable | Default | Meaning |
|---|---|---|
| `PLACES_PER_MINUTE_LIMIT` | 20 | Google calls in any 60 seconds |
| `PLACES_DAILY_LIMIT` | 300 | Google calls per day; resets at midnight Central |

`/api/v1/health` shows `places_calls_today` and `places_calls_last_minute` without calling
Google. Counts live in memory and reset when the server restarts or redeploys.

## Local database (Docker)

Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/), running.

```bash
docker compose up -d          # start Postgres 16 on localhost:5433
uv run alembic upgrade head   # create/update tables
docker compose stop           # stop (keeps data)
docker compose down -v        # stop and delete this laptop's data
```

Each laptop has its own data. The schema is shared through Alembic migrations in `alembic/versions/`.
