# Backend image for Railway (or any container host). Built from backend/ as the root.
FROM python:3.13-slim

# Same uv version the team uses locally, so it reads uv.lock exactly as written.
COPY --from=ghcr.io/astral-sh/uv:0.13.1 /uv /bin/uv

WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never \
    PATH="/app/.venv/bin:$PATH"

# Dependencies first, so code-only changes reuse this layer.
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --frozen --no-dev --no-install-project

COPY . .

# Railway sets PORT. --forwarded-allow-ips makes uvicorn trust Railway's proxy, so
# generated URLs (photo_url) use https instead of http.
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --forwarded-allow-ips='*'"]
