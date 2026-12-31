#!/bin/bash
# Dummy values so Django settings import at build time. Nothing connects to them.
set -euo pipefail
out=${1:?usage: build-env.sh <output-file>}

{
  for name in ADMIN_DJANGO_SECRET_KEY APPL_DJANGO_SECRET_KEY UPL_DJANGO_SECRET_KEY \
      EDITOR_DJANGO_SECRET_KEY AUTH_DJANGO_SECRET_KEY \
      AUTH_FROM_ADMIN_SECRET AUTH_FROM_APPLICATIONS_SECRET AUTH_FROM_STORE_SECRET \
      AUTH_FROM_EDITOR_SECRET APPLICATIONS_FROM_ADMIN_SECRET RESEND_API_KEY; do
    echo "$name=$(openssl rand -hex 32)"
  done
  echo "OIDC_RSA_PRIVATE_KEY=$(openssl genrsa 2048 | awk '{printf "%s\\n", $0}')"
  cat <<EOF
POSTGRES_DB=ci
POSTGRES_USER=ci
POSTGRES_PASSWORD=ci
POSTGRES_HOST=placeholder
ALLOWED_HOSTS=ci.example.com
CORS_ALLOWED_ORIGINS=https://ci.example.com
CSRF_TRUSTED_ORIGINS=https://ci.example.com
AUTH_PUBLIC_ORIGIN=https://ci.example.com
FRONTEND_URL=https://ci.example.com
DEFAULT_FROM_EMAIL=ci@example.com
REDIS_URL=redis://placeholder:6379/0
CELERY_BROKER_URL=amqp://placeholder//
EVENT_BROKER_URL=amqp://placeholder//
AUTH_INTERNAL_URL=http://placeholder
APPLICATIONS_INTERNAL_URL=http://placeholder
EOF
} > "$out"
