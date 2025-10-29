FROM python:3.12-slim

WORKDIR /app

RUN apt-get update && apt-get install -y \
    libpq-dev gcc python3-dev netcat-openbsd \
    && rm -rf /var/lib/apt/lists/*

RUN pip install poetry

RUN poetry config virtualenvs.create false

EXPOSE 8000

CMD ["daphne", "-b", "0.0.0.0", "-p", "8000", "auth.asgi:application"]
