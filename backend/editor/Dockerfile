FROM python:3.12-slim

WORKDIR /app

RUN apt-get update && apt-get install -y \
    libpq-dev gcc python3-dev netcat-openbsd \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir poetry \
    && poetry config virtualenvs.create false

COPY shared /app/shared
COPY editor/poetry-editor/pyproject.toml /app/editor/poetry-editor/pyproject.toml
COPY editor/poetry-editor/poetry.lock* /app/editor/poetry-editor/

WORKDIR /app/editor/poetry-editor
RUN poetry install --no-root --no-interaction --no-ansi

EXPOSE 8000

WORKDIR /app/editor
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]