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

## Local database (Docker)

Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/), running.

```bash
docker compose up -d          # start Postgres 16 on localhost:5433
uv run alembic upgrade head   # create/update tables
docker compose stop           # stop (keeps data)
docker compose down -v        # stop and delete this laptop's data
```

Each laptop has its own data. The schema is shared through Alembic migrations in `alembic/versions/`.
