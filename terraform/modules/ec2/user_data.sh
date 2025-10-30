#!/bin/bash
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

# Basic updates and tools
apt-get update
apt-get install -y unzip jq curl apt-transport-https ca-certificates gnupg lsb-release software-properties-common

# Install Docker & docker-compose plugin
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg
echo "deb [arch=amd64 signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Install AWS CLI v2
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "/tmp/awscliv2.zip"
unzip -q /tmp/awscliv2.zip -d /tmp
/tmp/aws/install -i /usr/local/aws-cli -b /usr/local/bin || true

# Create app dir
mkdir -p /app /var/www/frontend /etc/nginx/ssl

# Fetch secrets from Secrets Manager
SECRETS_JSON=$(aws secretsmanager get-secret-value \
  --secret-id ${app_name}-${environment}-secrets \
  --region ${region} \
  --query SecretString --output text)

echo "${SECRETS_JSON}" > /tmp/secrets.json

export AUTH_DJANGO_SECRET_KEY=$(jq -r '.auth_django_secret_key' /tmp/secrets.json)
export POSTGRES_PASSWORD=$(jq -r '.db_password' /tmp/secrets.json)

# Sync frontend static from S3 (if provided)
if [ -n "${s3_frontend_bucket}" ]; then
  aws s3 sync s3://${s3_frontend_bucket} /var/www/frontend --region ${region} || true
fi

# Create docker-compose file (production)
cat > /app/docker-compose.prod.yaml <<'EOF'
version: '3.8'
services:
  auth:
    image: ${docker_registry_url}:latest
    container_name: auth
    ports:
      - "127.0.0.1:8000:8000"
    environment:
      - DJANGO_ENV=production
      - DJANGO_SETTINGS_MODULE=auth.settings.prod
      - DEBUG=False
      - ALLOWED_HOSTS=${domain_name},www.${domain_name},auth.${domain_name}
      - AUTH_DJANGO_SECRET_KEY=${AUTH_DJANGO_SECRET_KEY}
      - POSTGRES_DB=spixord_prod
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
      - POSTGRES_HOST=${db_endpoint}
      - POSTGRES_PORT=5432
    restart: always
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 60s
    networks:
      - app-network

  nginx:
    image: nginx:alpine
    container_name: nginx-reverse-proxy
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - /var/www/frontend:/var/www/frontend:ro
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/conf.d/default.prod.conf:/etc/nginx/conf.d/default.conf:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - auth
    restart: always
    networks:
      - app-network

networks:
  app-network:
    driver: bridge
EOF

# Login to ECR (if image present) and start services
if aws ecr describe-repositories --repository-names "${app_name}-${environment}" --region ${region} >/dev/null 2>&1; then
  aws ecr get-login-password --region ${region} | docker login --username AWS --password-stdin ${docker_registry_url}
fi

docker compose -f /app/docker-compose.prod.yaml up -d --remove-orphans

rm -f /tmp/secrets.json
echo "user-data complete"
