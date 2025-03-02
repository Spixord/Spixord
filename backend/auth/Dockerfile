FROM python:3.12-slim

WORKDIR /app

COPY .env .env

# Install Poetry
RUN pip install poetry

# Copy poetry configuration files
COPY poetry-auth/pyproject.toml poetry-auth/poetry.lock ./

# Configure poetry to not create a virtual environment
RUN poetry config virtualenvs.create false

# Install dependencies
RUN poetry install --no-interaction --no-ansi

# Copy project files
COPY . .

# Expose the port the app runs on
EXPOSE 8000

# Command to run the application
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]