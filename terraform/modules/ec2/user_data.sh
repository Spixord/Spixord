terraform/modules/ec2/user_data.sh

#!/bin/bash
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
LOG=/var/log/user-data.log
exec > >(tee -a "$LOG") 2>&1

# Terraform template variables
aws_region="${aws_region}"
app_name="${app_name}"
environment="${environment}"
secrets_name="${secrets_name}"
domain_name="${domain_name}"
docker_registry_url="${docker_registry_url}"
s3_frontend_bucket="${s3_frontend_bucket}"
s3_compose_bucket="${s3_compose_bucket}"
s3_compose_key="${s3_compose_key}"

echo "$(date -u) starting user-data for $${app_name}-$${environment}"

# ---------- prerequisites ----------
apt-get update -qq
apt-get install -y -qq jq unzip curl apt-transport-https ca-certificates gnupg lsb-release awscli certbot python3-certbot-nginx || true

# install docker and compose plugin if missing
if ! command -v docker >/dev/null 2>&1; then
  apt-get install -y -qq docker.io
fi
if ! docker compose version >/dev/null 2>&1; then
  apt-get install -y -qq docker-compose-plugin || true
fi

# create runtime dirs
mkdir -p /run/"$${app_name}" /app /var/www/frontend /var/www/certbot /app/nginx/conf.d /app/ssl
chmod 700 /run/"$${app_name}"

# ============================================================================
# 2. WAIT FOR & MOUNT DATA VOLUME
# ============================================================================
echo "$(date -u) checking for data volume..."

# We don't know the Volume ID, but we know it will be the second disk.
# On AWS Nitro instances (t3, m5, etc), Root is nvme0n1, First data disk is nvme1n1.
DATA_DEVICE="/dev/nvme1n1"
MOUNT_ROOT="/mnt/mmdata"

# Loop for up to 20 minutes waiting for you to run the Private Terraform
MAX_RETRIES=120 # 120 * 10s = 20 minutes
COUNT=0

while [ ! -b "$DATA_DEVICE" ]; do
    if [ "$COUNT" -ge "$MAX_RETRIES" ]; then
        echo "$(date -u) TIMEOUT: Data device $DATA_DEVICE did not appear after 20 minutes."
        # Optional: Fail hard, or start empty (risky)
        exit 1
    fi

    echo "$(date -u) Waiting for data device $DATA_DEVICE to be attached... (Attempt $COUNT/$MAX_RETRIES)"
    echo "  -> NOTE: Run the Private Terraform now to attach the volume!"
    sleep 10
    COUNT=$((COUNT+1))
done

echo "$(date -u) Found data device: $DATA_DEVICE"

# --- MOUNT LOGIC (Standard from here on) ---

# Check/Create Filesystem (Safety check)
if ! blkid "$DATA_DEVICE" >/dev/null; then
    echo "Formatting new volume..."
    mkfs.ext4 -F "$DATA_DEVICE"
fi

mkdir -p "$MOUNT_ROOT"

# Mount main volume
if ! mountpoint -q "$MOUNT_ROOT"; then
    mount "$DATA_DEVICE" "$MOUNT_ROOT"
fi

# Ensure sub-directories exist on the disk
mkdir -p "$MOUNT_ROOT/mattermost" "$MOUNT_ROOT/postgres" "$MOUNT_ROOT/letsencrypt"

# Create container mount targets
mkdir -p /opt/mattermost/data /var/lib/postgresql /etc/letsencrypt

# Bind Mounts
mount --bind "$MOUNT_ROOT/mattermost" /opt/mattermost/data
mount --bind "$MOUNT_ROOT/postgres" /var/lib/postgresql
mount --bind "$MOUNT_ROOT/letsencrypt" /etc/letsencrypt

# Persist in fstab
echo "$DATA_DEVICE $MOUNT_ROOT ext4 defaults,nofail 0 2" >> /etc/fstab
echo "$MOUNT_ROOT/mattermost /opt/mattermost/data none bind,defaults,nofail 0 0" >> /etc/fstab
echo "$MOUNT_ROOT/postgres /var/lib/postgresql none bind,defaults,nofail 0 0" >> /etc/fstab
echo "$MOUNT_ROOT/letsencrypt /etc/letsencrypt none bind,defaults,nofail 0 0" >> /etc/fstab

echo "$(date -u) Volume mounted successfully."

# ---------- fetch secrets ----------
echo "$(date -u) fetching secrets $${secrets_name}"
secret_json=$(aws secretsmanager get-secret-value \
  --secret-id "$${secrets_name}" \
  --region "$${aws_region}" \
  --query SecretString \
  --output text) || {
  echo "$(date -u) ERROR: cannot read secrets $${secrets_name}"
  exit 1
}

# create .env lines
echo "$${secret_json}" | jq -r 'to_entries | map("\(.key)=\(.value | gsub("\n"; "\\\\n"))") | .[]' > /run/"$${app_name}"/.env
chmod 600 /run/"$${app_name}"/.env
echo "$(date -u) wrote /run/$${app_name}/.env"

# write JWT PEM files if present
jwt_priv=$(echo "$${secret_json}" | jq -r '.JWT_PRIVATE_KEY // empty')
jwt_pub=$(echo "$${secret_json}" | jq -r '.JWT_PUBLIC_KEY // empty')

if [ -n "$${jwt_priv}" ]; then
  printf '%b\n' "$${jwt_priv}" > /run/"$${app_name}"/jwt_private.pem
  chmod 600 /run/"$${app_name}"/jwt_private.pem
  echo "$(date -u) jwt_private.pem written"
fi

if [ -n "$${jwt_pub}" ]; then
  printf '%b\n' "$${jwt_pub}" > /run/"$${app_name}"/jwt_public.pem
  chmod 644 /run/"$${app_name}"/jwt_public.pem
  echo "$(date -u) jwt_public.pem written"
fi

# ---------- sync frontend ----------
if [ -n "$${s3_frontend_bucket}" ]; then
  if aws s3 ls "s3://$${s3_frontend_bucket}" --region "$${aws_region}" >/dev/null 2>&1; then
    echo "$(date -u) syncing frontend from s3://$${s3_frontend_bucket}"
    aws s3 sync "s3://$${s3_frontend_bucket}" /var/www/frontend \
      --region "$${aws_region}" \
      --delete || echo "$(date -u) warning: s3 sync failed"
  else
    echo "$(date -u) warning: s3 bucket $${s3_frontend_bucket} not accessible"
  fi
fi

# ---------- docker-compose: obtain from S3 ----------
compose_dest="/app/docker-compose.prod.yaml"
if [ -n "$${s3_compose_bucket}" ] && [ -n "$${s3_compose_key}" ]; then
  echo "$(date -u) downloading compose from s3://$${s3_compose_bucket}/$${s3_compose_key}"
  aws s3 cp "s3://$${s3_compose_bucket}/$${s3_compose_key}" "$${compose_dest}" \
    --region "$${aws_region}" || {
    echo "$(date -u) ERROR: failed to download compose file"
    exit 1
  }
else
  echo "$(date -u) ERROR: s3_compose_bucket and s3_compose_key required"
  exit 1
fi
chmod 644 "$${compose_dest}"

# ---------- ECR login ----------
if [ -n "$${docker_registry_url}" ]; then
  registry=$(echo "$${docker_registry_url}" | cut -d'/' -f1)
  echo "$(date -u) logging into ECR $${registry}"
  aws ecr get-login-password --region "$${aws_region}" | \
    docker login --username AWS --password-stdin "$${registry}" || {
    echo "$(date -u) warning: ecr login failed"
  }
fi

# ---------- certbot setup for Let's Encrypt ----------
echo "$(date -u) setting up certbot and Let's Encrypt"
# Note: Copy your pre-generated certs to /etc/letsencrypt/live/api.spixord.com/ manually first time
# Then certbot will manage renewal

# Create renewal hook for docker restart
mkdir -p /etc/letsencrypt/renewal-hooks/post
cat > /etc/letsencrypt/renewal-hooks/post/docker-restart.sh <<'HOOK'
#!/bin/bash
cd /app
docker compose -f docker-compose.prod.yaml exec -T nginx nginx -s reload || true
HOOK
chmod +x /etc/letsencrypt/renewal-hooks/post/docker-restart.sh

# Add certbot renewal to crontab
(crontab -l 2>/dev/null | grep -v "certbot renew"; echo "0 3 * * * /usr/bin/certbot renew --quiet") | crontab -

echo "$(date -u) certbot setup completed"

# ---------- start containers ----------
cd /app
echo "$(date -u) pulling container images from ECR"
docker compose -f "$${compose_dest}" pull --quiet || {
  echo "$(date -u) warning: docker compose pull had issues"
}

echo "$(date -u) starting docker-compose services"
docker compose -f "$${compose_dest}" up -d --remove-orphans

echo "$(date -u) verifying containers are running"
if docker compose -f "$${compose_dest}" ps | grep -q "Up"; then
  echo "$(date -u) ✅ containers started successfully"
else
  echo "$(date -u) ⚠️  containers may not have started correctly, check logs"
  docker compose -f "$${compose_dest}" logs --tail=50
fi

echo "$(date -u) user-data completed"