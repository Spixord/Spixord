FROM python:3.12-slim

WORKDIR /app

RUN apt-get update && apt-get install -y \
    libpq-dev gcc python3-dev netcat-openbsd \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir poetry \
    && poetry config virtualenvs.create false

COPY shared /app/shared
COPY upload/poetry-upload/pyproject.toml /app/upload/poetry-upload/pyproject.toml
COPY upload/poetry-upload/poetry.lock* /app/upload/poetry-upload/

WORKDIR /app/upload/poetry-upload
RUN poetry install --no-root --no-interaction --no-ansi

EXPOSE 8000

WORKDIR /app/upload
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]