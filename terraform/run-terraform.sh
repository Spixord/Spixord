#!/bin/bash
set -euo pipefail
cd /terraform/environments/local

ENDPOINT=http://localstack:4566
export AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test AWS_DEFAULT_REGION=us-east-1

BUCKETS="applications_gov_ids:applications-gov-ids-dev store_dev:store-dev editor_scenes:editor-scenes-dev"
TABLES="dynamodb_assets:Assets dynamodb_comments:Comments"

echo "Waiting for LocalStack at $ENDPOINT..."
for i in $(seq 1 60); do
  if error=$( {
       aws --endpoint-url="$ENDPOINT" s3api list-buckets &&
       aws --endpoint-url="$ENDPOINT" dynamodb list-tables
     } 2>&1 >/dev/null ); then
    break
  fi
  if [ "$i" -eq 60 ]; then
    echo "LocalStack did not become ready. Last error:" >&2
    echo "$error" >&2
    exit 1
  fi
  sleep 2
done

terraform init -input=false

# Forget modules that are no longer in the config (nothing gets deleted)
known=" "
for item in $BUCKETS $TABLES; do known+="${item%%:*} "; done
for module in $(terraform state list 2>/dev/null | sed -n 's/^module\.\([^.]*\)\..*/\1/p' | sort -u); do
  case "$known" in
    *" $module "*) ;;
    *) terraform state rm "module.$module" ;;
  esac
done

# adopt <module> <resource> <name> <command that checks it exists>
adopt() {
  local module=$1 address="module.$1.$2" name=$3 current
  shift 3

  current=$(terraform state show -no-color "$address" 2>/dev/null |
    sed -n 's/^    id *= *"\(.*\)"$/\1/p' || true)

  if [ "$current" = "$name" ]; then return 0; fi
  if [ -n "$current" ]; then terraform state rm "module.$module"; fi

  if "$@" >/dev/null 2>&1; then
    terraform import -input=false "$address" "$name"
  fi
}

for item in $BUCKETS; do
  adopt "${item%%:*}" aws_s3_bucket.main "${item#*:}" \
    aws --endpoint-url="$ENDPOINT" s3api head-bucket --bucket "${item#*:}"
done

for item in $TABLES; do
  adopt "${item%%:*}" aws_dynamodb_table.this "${item#*:}" \
    aws --endpoint-url="$ENDPOINT" dynamodb describe-table --table-name "${item#*:}"
done

terraform apply -input=false -auto-approve
