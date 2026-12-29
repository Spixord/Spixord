#!/bin/sh
set -eu
mkdir -p /etc/nginx/upstreams
cp nginx/nginx.conf /etc/nginx/nginx.conf
cp nginx/upstreams/upstreams.prod.conf /etc/nginx/upstreams/
# Test copy only: drop TLS so no certificate or download is needed
# shellcheck disable=SC2016 # match the literal placeholder
sed -e 's/${ORIGIN_VERIFY}/test/' \
  -e 's/listen 443 ssl/listen 443/' \
  -e '/^[[:space:]]*ssl_/d' \
  nginx/prod/default.conf.template > /etc/nginx/conf.d/default.conf
nginx -t
