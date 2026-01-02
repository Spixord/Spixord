#!/bin/bash
set -euo pipefail

LOG=/var/log/deploy.log
exec > >(tee -a "$LOG") 2>&1

# Function to log with timestamp
log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"
}

# Trap errors and log them
trap 'log "ERROR: Script failed at line $LINENO"; exit 1' ERR

# ============================================================================
# STEP 0: BOOTSTRAP / INSTALL DEPENDENCIES
# ============================================================================
log "=== BOOTSTRAP STARTING ==="

# 1. Update and Install Basic Tools (unzip, jq, curl)
log "Installing basic dependencies..."
sudo apt-get update -y
sudo apt-get install -y unzip jq ca-certificates curl software-properties-common

# 2. Install AWS CLI (if not found)
if ! command -v aws &> /dev/null; then
    log "Installing AWS CLI..."
    curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
    unzip -q awscliv2.zip
    sudo ./aws/install --update
    rm -rf aws awscliv2.zip
else
    log "AWS CLI already installed."
fi

# 3. Install Docker (if not found)
if ! command -v docker &> /dev/null; then
    log "Installing Docker..."
    sudo install -m 0755 -d /etc/apt/keyrings
    sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
    sudo chmod a+r /etc/apt/keyrings/docker.asc

    echo \
      "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
      $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
      sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

    sudo apt-get update -y
    sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
else
    log "Docker already installed."
fi

# 4. Install Certbot (SSL)
if ! command -v certbot &> /dev/null; then
    log "Installing Certbot..."
    sudo apt-get install -y certbot
fi

log "=== BOOTSTRAP COMPLETE ==="
# ============================================================================

log "=== DEPLOY SCRIPT STARTING ==="

# Required env vars from GitHub Actions/SSM:
APP_NAME="${APP_NAME:-spixord}"
DEPLOY_BUCKET="${DEPLOY_BUCKET}"
FRONTEND_BUCKET="${FRONTEND_BUCKET}"
ECR_REGISTRY="${ECR_REGISTRY}"
IMAGE_TAG="${IMAGE_TAG}"
SECRETS_NAME="${SECRETS_NAME}"
AWS_REGION="${AWS_REGION}"

log "Environment variables received:"
log "  DEPLOY_BUCKET=${DEPLOY_BUCKET:-EMPTY}"
log "  FRONTEND_BUCKET=${FRONTEND_BUCKET:-EMPTY}"
log "  ECR_REGISTRY=${ECR_REGISTRY:-EMPTY}"
log "  IMAGE_TAG=${IMAGE_TAG:-EMPTY}"
log "  SECRETS_NAME=${SECRETS_NAME:-EMPTY}"
log "  AWS_REGION=${AWS_REGION:-EMPTY}"
log "  APP_NAME=${APP_NAME}"

# Validate required variables
if [ -z "$DEPLOY_BUCKET" ]; then
  log "✗ ERROR: DEPLOY_BUCKET not set"
  exit 1
fi

if [ -z "$ECR_REGISTRY" ]; then
  log "✗ ERROR: ECR_REGISTRY not set"
  exit 1
fi

if [ -z "$IMAGE_TAG" ]; then
  log "✗ ERROR: IMAGE_TAG not set"
  exit 1
fi

if [ -z "$AWS_REGION" ]; then
  log "✗ ERROR: AWS_REGION not set"
  exit 1
fi

# ============================================================================
# STEP 1: Fetch and extract deployment artifacts
# ============================================================================
log ""
log "--- STEP 1: Fetching deployment artifacts ---"

COMPOSE_ZIP="deploy-artifacts.zip"

log "Downloading s3://${DEPLOY_BUCKET}/${COMPOSE_ZIP}"
if ! aws s3 cp "s3://${DEPLOY_BUCKET}/${COMPOSE_ZIP}" "/tmp/${COMPOSE_ZIP}" --region "${AWS_REGION}"; then
  log "✗ FAILED: Could not download artifacts from S3"
  exit 1
fi
log "✓ Downloaded successfully ($(du -h /tmp/${COMPOSE_ZIP} | cut -f1))"

# Remove old app directory structure (but keep /run/$APP_NAME/.env)
log "Cleaning old artifacts..."
rm -rf /app/nginx /app/docker-compose.prod.yaml

# Extract to /app - this preserves directory structure from zip
log "Extracting to /app/"
if ! unzip -o "/tmp/${COMPOSE_ZIP}" -d /app 2>&1 | head -20; then
  log "✗ FAILED: Extraction failed"
  exit 1
fi
log "✓ Extracted successfully"

log "Directory structure after extraction:"
find /app -type f \( -name "*.yaml" -o -name "*.conf" \) 2>/dev/null | head -20

# Verify critical files exist
log ""
log "Verifying artifact files:"
for file in \
  /app/docker-compose.prod.yaml \
  /app/nginx/nginx.conf \
  /app/nginx/conf.d/health.conf \
  /app/nginx/conf.d/web.prod.conf \
  /app/nginx/conf.d/api.prod.conf \
  /app/nginx/conf.d/mattermost.prod.conf \
  /app/nginx/upstreams/upstreams.prod.conf; do

  if [ -f "$file" ]; then
    log "✓ $file"
  else
    log "✗ MISSING: $file"
    exit 1
  fi
done

# ============================================================================
# STEP 2: Sync frontend files
# ============================================================================
log ""
log "--- STEP 2: Syncing frontend assets ---"

if [ -n "${FRONTEND_BUCKET}" ]; then
  log "Cleaning existing frontend directory..."
  rm -rf /var/www/frontend/*
  rm -rf /var/www/frontend/.[!.]*
  log "✓ Frontend directory cleaned"

  mkdir -p /var/www/frontend
  log "Syncing s3://${FRONTEND_BUCKET} to /var/www/frontend"

  if aws s3 sync "s3://${FRONTEND_BUCKET}" /var/www/frontend --region "${AWS_REGION}" --delete 2>&1 | tail -5; then
    FRONTEND_COUNT=$(find /var/www/frontend -type f | wc -l)
    log "✓ Frontend synced ($FRONTEND_COUNT files)"
  else
    log "✗ FAILED: Frontend sync failed"
    exit 1
  fi
else
  log "⚠ WARNING: FRONTEND_BUCKET not set, skipping frontend sync"
fi

# ============================================================================
# STEP 3: Write environment file from Secrets Manager
# ============================================================================
log ""
log "--- STEP 3: Fetching secrets from AWS Secrets Manager ---"

if [ -n "${SECRETS_NAME}" ]; then
  log "Retrieving ${SECRETS_NAME} from Secrets Manager"

  secret_json=$(aws secretsmanager get-secret-value \
    --secret-id "${SECRETS_NAME}" \
    --region "${AWS_REGION}" \
    --query SecretString \
    --output text 2>/dev/null || true)

  if [ -z "$secret_json" ]; then
    log "✗ FAILED: Could not retrieve secret"
    exit 1
  fi

  # Create .env file from JSON secret
  mkdir -p "/run/${APP_NAME}"
  echo "$secret_json" | jq -r 'to_entries | map("\(.key)=\(.value | gsub("\\n"; "\\\\n"))") | .[]' > "/run/${APP_NAME}/.env"
  chmod 600 "/run/${APP_NAME}/.env"

  VAR_COUNT=$(cat /run/${APP_NAME}/.env | wc -l)
  log "✓ Environment file created at /run/${APP_NAME}/.env ($VAR_COUNT variables)"
else
  log "⚠ WARNING: SECRETS_NAME not set, skipping secrets fetch"
fi

# ============================================================================
# STEP 4: ECR Authentication (robust)
# ============================================================================
log ""
log "--- STEP 4: ECR Authentication ---"

log "Authenticating with ECR registry"
registry=$(echo "${ECR_REGISTRY}" | cut -d'/' -f1)
log "Registry: $registry"

# Retry loop
max_attempts=3
attempt=1
while [ $attempt -le $max_attempts ]; do
  log "Attempt $attempt/$max_attempts: getting ECR login password and logging in..."
  login_output=$(aws ecr get-login-password --region "${AWS_REGION}" 2>&1 | docker login --username AWS --password-stdin "$registry" 2>&1) || login_err=$?
  rc=$?
  # If docker login succeeded (exit code 0) we break.
  if [ $rc -eq 0 ]; then
    log "✓ ECR login successful"
    # optional: log the first line of docker output
    log "docker login output: $(echo "$login_output" | head -n1)"
    break
  fi

  # On failure, log what happened
  log "✗ ECR login failed (attempt $attempt). Output:"
  echo "$login_output" | sed -n '1,40p' | sed 's/^/    /'
  # last attempt -> bail out
  if [ $attempt -eq $max_attempts ]; then
    log "✗ FAILED: ECR login failed after $max_attempts attempts"
    exit 1
  fi
  # backoff
  sleep_time=$((attempt * 5))
  log "Retrying in ${sleep_time}s..."
  sleep $sleep_time
  attempt=$((attempt + 1))
done


# ============================================================================
# STEP 5: Stop existing containers
# ============================================================================
log ""
log "--- STEP 5: Stopping existing containers ---"

cd /app || exit 1

if [ -f docker-compose.prod.yaml ]; then
  log "Stopping old containers..."
  if docker compose -f docker-compose.prod.yaml down --remove-orphans 2>&1 | tail -10; then
    log "✓ Containers stopped"
  else
    log "⚠ WARNING: Could not stop containers (may not exist)"
  fi
  sleep 2
else
  log "⚠ WARNING: docker-compose.prod.yaml not found, skipping stop"
fi

# ============================================================================
# STEP 5.5: Generate SSL Certificates
# ============================================================================
log ""
log "--- STEP 5.5: Checking SSL Certificates ---"

# Only request cert if it doesn't exist to avoid hitting rate limits
if [ ! -d "/etc/letsencrypt/live/spixord.com" ]; then
    log "Certificate not found. Generating new SSL certificate..."

    # Ensure port 80 is free (stop any lingering nginx processes)
    sudo systemctl stop nginx || true

    sudo certbot certonly --standalone \
      -d spixord.com \
      -d www.spixord.com \
      -d waitlist.spixord.com \
      -d api.spixord.com

    log "✓ Certificate generated."
else
    log "✓ Certificate already exists. Skipping generation."
    # Optional: Attempt renewal if close to expiry
    # sudo certbot renew --standalone
fi

# ============================================================================
# STEP 6: Start containers with docker-compose
# ============================================================================
log ""
log "--- STEP 6: Starting containers ---"

if [ ! -f docker-compose.prod.yaml ]; then
  log "✗ FAILED: docker-compose.prod.yaml NOT FOUND in /app"
  log "Contents of /app:"
  ls -laR /app
  exit 1
fi

log "Docker compose file contents (first 50 lines):"
head -50 docker-compose.prod.yaml

log ""
log "Pulling Docker images (this may take a few minutes)..."
# Export vars so docker-compose can use them
export ECR_REGISTRY
export app_name="spixord"

# Pull with progress output every 30 seconds
timeout 600 bash -c 'while true; do docker compose -f docker-compose.prod.yaml pull 2>&1 | tail -20; sleep 30; done' || {
  if [ $? -eq 124 ]; then
    log "✓ Images pulled (or already cached)"
  else
    log "✗ FAILED: Image pull failed"
    docker compose -f docker-compose.prod.yaml logs 2>&1 | tail -100
    exit 1
  fi
}

log "✓ Images ready"

log ""
log "Starting containers..."
if ! docker compose -f docker-compose.prod.yaml up -d --remove-orphans 2>&1 | tail -20; then
  log "✗ FAILED: Containers failed to start"
  docker compose -f docker-compose.prod.yaml logs 2>&1 | tail -100
  exit 1
fi
log "✓ Containers started"

log ""
log "Container status:"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

log ""
log "Giving containers time to initialize..."
sleep 5

# ============================================================================
# STEP 6.5: Start Mattermost
# ============================================================================
log ""
log "--- STEP 6.5: Starting Mattermost ---"

# 1. Ensure the persistent data directory exists (Should be mounted by user_data)
mkdir -p /opt/mattermost/data

# 2. Move the Mattermost compose file from the artifact to the correct location
# Assuming you packed it into the zip as /app/mattermost/docker-compose.yml
if [ -f "/app/mattermost/docker-compose.yml" ]; then
    mkdir -p /opt/mattermost
    cp /app/mattermost/docker-compose.yml /opt/mattermost/docker-compose.yml
    log "✓ Mattermost compose file installed to /opt/mattermost/"
else
    log "⚠ WARNING: Mattermost compose file not found in artifacts!"
fi

# 3. Start Mattermost
if [ -f "/opt/mattermost/docker-compose.yml" ]; then
    log "Starting Mattermost containers..."
    cd /opt/mattermost

    # Pull images first
    docker compose pull --quiet

    # Start up
    if docker compose up -d; then
        log "✓ Mattermost started successfully"
    else
        log "✗ FAILED: Mattermost failed to start"
        # We don't exit 1 here to ensure we still check health of main app,
        # but you might want to strict fail depending on preference.
    fi

    # Return to app dir for health checks
    cd /app
else
    log "✗ SKIPPING: No docker-compose found for Mattermost"
fi

# ============================================================================
# STEP 7: Health checks
# ============================================================================
log ""
log "--- STEP 7: Health checks ---"

log "Checking auth backend health..."
AUTH_HEALTHY=0
for i in $(seq 1 30); do
  log "  [$i/30] Waiting for auth service..."
  if docker exec auth curl -sf http://localhost:8000/health >/dev/null 2>&1; then
    log "✓ Auth backend is healthy"
    AUTH_HEALTHY=1
    break
  fi
  sleep 2
done

if [ $AUTH_HEALTHY -eq 0 ]; then
  log "✗ FAILED: Auth backend health check failed after 60 seconds"
  log "Auth container logs (last 100 lines):"
  docker logs auth 2>&1 | tail -100
  exit 1
fi

log ""
log "Checking nginx health..."
NGINX_HEALTHY=0
for i in $(seq 1 15); do
  log "  [$i/15] Waiting for nginx..."
  if curl -sf http://127.0.0.1/health >/dev/null 2>&1; then
    log "✓ Nginx is healthy"
    NGINX_HEALTHY=1
    break
  fi
  sleep 2
done

if [ $NGINX_HEALTHY -eq 0 ]; then
  log "✗ FAILED: Nginx health check failed"
  log "Nginx config test:"
  docker exec nginx-reverse-proxy nginx -t 2>&1 | tail -20
  log "Nginx container logs (last 100 lines):"
  docker logs nginx-reverse-proxy 2>&1 | tail -100
  exit 1
fi

log ""
log "=== DEPLOY SCRIPT COMPLETED SUCCESSFULLY ==="
log "Deployment finished at $(date '+%Y-%m-%d %H:%M:%S')"
log "Full logs available at: $LOG"

exit 0