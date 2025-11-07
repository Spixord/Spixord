FROM python:3.12-slim AS base

WORKDIR /app

RUN apt-get update && apt-get install -y \
    libpq-dev gcc python3-dev netcat-openbsd git curl \
    && rm -rf /var/lib/apt/lists/*

RUN pip install poetry

RUN poetry config virtualenvs.create false

COPY poetry-auth/pyproject.toml poetry-auth/poetry.lock* ./poetry-auth/

FROM base AS production

WORKDIR /app

RUN cd poetry-auth && poetry install --no-root --no-interaction --no-ansi && cd ..

COPY . .

RUN echo '#!/bin/bash\n\
set -e\n\
echo "Running Django migrations..."\n\
poetry -C poetry-auth run python /app/manage.py makemigrations --no-input\n\
poetry -C poetry-auth run python /app/manage.py migrate --no-input\n\
echo "Migrations completed successfully"\n\
exec "$@"' > /app/entrypoint.sh && chmod +x /app/entrypoint.sh

EXPOSE 8000

ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["daphne", "-b", "0.0.0.0", "-p", "8000", "auth.asgi:application"]

FROM base AS local

WORKDIR /app
