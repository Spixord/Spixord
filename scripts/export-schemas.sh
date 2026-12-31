#!/bin/bash
# Run from the repo root.
set -euo pipefail
usage="usage: export-schemas.sh <env-file> <image-prefix> <tag>"
env_file=${1:?$usage}
prefix=${2:?$usage}
tag=${3:?$usage}

for s in auth applications admin store; do
  settings="$s.settings"
  if [ "$s" = auth ]; then settings=auth.settings.prod; fi
  docker run --rm --env-file "$env_file" -e DJANGO_SETTINGS_MODULE="$settings" \
    -w "/app/backend/$s" "$prefix/$s:$tag" \
    python manage.py shell -v 0 -c "from $s.schema import schema; print(schema)" \
    > "backend/$s/schema.graphql"
  test -s "backend/$s/schema.graphql"
done
