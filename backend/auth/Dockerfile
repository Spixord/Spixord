FROM python:3.12-slim AS base

WORKDIR /app

RUN apt-get update && apt-get install -y \
    libpq-dev gcc python3-dev build-essential netcat-openbsd git curl \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir poetry && poetry config virtualenvs.create false

COPY poetry-auth/pyproject.toml poetry-auth/poetry.lock* /app/poetry-auth/

FROM base AS deps
WORKDIR /app/poetry-auth
RUN poetry install --no-root --no-interaction --no-ansi

FROM deps AS production
WORKDIR /app
COPY . .

RUN printf '#!/bin/bash\nset -e\n\
echo "Running Django migrations..."\n\
python /app/manage.py migrate --no-input\n\
echo "Migrations completed successfully"\n\
exec "$@"\n' > /app/entrypoint.sh && chmod +x /app/entrypoint.sh

EXPOSE 8000

ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["daphne", "-b", "0.0.0.0", "-p", "8000", "auth.asgi:application"]

FROM deps AS local
WORKDIR /app
COPY . .

EXPOSE 8000
CMD ["daphne", "-b", "0.0.0.0", "-p", "8000", "auth.asgi:application"]
