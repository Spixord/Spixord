FROM python:3.12-slim

WORKDIR /app

RUN apt-get update && apt-get install -y \
    libpq-dev gcc python3-dev netcat-openbsd \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir poetry \
    && poetry config virtualenvs.create false

COPY shared /app/shared
COPY applications/poetry-applications/pyproject.toml /app/applications/poetry-applications/pyproject.toml
COPY applications/poetry-applications/poetry.lock* /app/applications/poetry-applications/

WORKDIR /app/applications/poetry-applications
RUN poetry install --no-root --no-interaction --no-ansi

EXPOSE 8000

WORKDIR /app/applications
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]