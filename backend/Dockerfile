
# syntax=docker/dockerfile:1.7

# Base dependency build
FROM python:3.12-slim AS base

# Pin uv so local and CI builds use the same version.
COPY --from=ghcr.io/astral-sh/uv:0.13.10 /uv /uvx /bin/

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_PROJECT_ENVIRONMENT=/opt/venv \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PATH="/opt/venv/bin:$PATH"

WORKDIR /app/backend

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    netcat-openbsd \
    && rm -rf /var/lib/apt/lists/*

# Select the workspace service to install.
ARG UV_PACKAGE

# Copy the workspace, including all member manifests and shared source.
COPY . /app/backend

# Install only this service and its workspace dependencies.
RUN --mount=type=cache,target=/root/.cache/uv,sharing=locked \
    uv sync \
        --package "${UV_PACKAGE}" \
        --locked \
        --no-dev \
        --no-editable


# ------------------------------------------------------------
# Local development image
# ------------------------------------------------------------

FROM base AS local

# Development dependencies are installed here.
# Workspace packages use editable installs by default.
RUN --mount=type=cache,target=/root/.cache/uv,sharing=locked \
    uv sync \
        --package "${UV_PACKAGE}" \
        --locked \
        --dev

ENV DJANGO_ENV=local


# ------------------------------------------------------------
# Production image
# ------------------------------------------------------------

FROM python:3.12-slim AS production

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_PROJECT_ENVIRONMENT=/opt/venv \
    PATH="/opt/venv/bin:$PATH"

WORKDIR /app/backend

RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    netcat-openbsd \
    && rm -rf /var/lib/apt/lists/*

# Copy the already-resolved environment.
COPY --from=base /opt/venv /opt/venv

# Copy application source.
COPY --from=base /app/backend /app/backend

# The Compose production deployment must provide the service command.
