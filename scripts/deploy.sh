#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
# shellcheck disable=SC1091
set -a
source ./release.env
set +a

# A replaced server may still be running first-boot setup (exit 2 = done with warnings)
cloud-init status --wait >/dev/null || [ $? -eq 2 ]

umask 077
mkdir -p /run/spixord
secret=$(aws secretsmanager get-secret-value --secret-id "$SECRET_ARN" \
  --region "$AWS_REGION" --query SecretString --output text)

for section in global auth applications admin store editor rabbitmq nginx; do
  jq -r --arg s "$section" \
    '(.[$s] // error("missing secret section " + $s)) | to_entries[] | "\(.key)=\u0027\(.value)\u0027"' \
    <<<"$secret" > "/run/spixord/$section.env"
done
unset secret

compose() { docker compose --env-file release.env -f docker-compose.prod.yaml "$@"; }

aws ecr get-login-password --region "$AWS_REGION" |
  docker login --username AWS --password-stdin "$REGISTRY"
compose pull --quiet
compose up -d --wait redis rabbitmq

for service in auth applications admin store editor-backend; do
  compose run --rm --no-deps "$service" python manage.py migrate --noinput
done
compose run --rm --no-deps auth python manage.py register_oidc_clients

cert="/etc/letsencrypt/live/api.$DOMAIN/fullchain.pem"
if [ ! -f "$cert" ]; then
  # nginx can't start without a certificate, so certbot takes port 80 this once
  compose stop nginx
  certbot certonly --standalone -d "api.$DOMAIN" -m "$ALERT_EMAIL" --agree-tos --non-interactive
fi

mkdir -p /etc/letsencrypt/renewal-hooks/deploy
printf '#!/bin/sh\ndocker exec spixord-nginx nginx -s reload\n' \
  > /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
chmod 755 /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh

compose up -d --remove-orphans --wait --wait-timeout 300
# nginx caches container addresses, so recreate it after the others
compose up -d --force-recreate --no-deps nginx

# Renewals must go through nginx. Checked every time, so a failed first deploy self-repairs.
if grep -q "authenticator = standalone" "/etc/letsencrypt/renewal/api.$DOMAIN.conf"; then
  certbot reconfigure --cert-name "api.$DOMAIN" --webroot -w /var/www/certbot --non-interactive
fi

ln -sfn "$PWD" /opt/spixord/current
docker image prune -af --filter "until=168h"
