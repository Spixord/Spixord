#!/usr/bin/env bash
set -euo pipefail

# Config
GQL_ENDPOINTS=(
  "http://auth:8000/graphql/ backend/auth/schema.graphql"
  "http://applications:8000/graphql/ backend/applications/schema.graphql"
  "http://admin:8000/graphql/ backend/admin/schema.graphql"
  "http://upload:8000/graphql/ backend/upload/schema.graphql"
#  "http://editor-backend:8000/graphql/ backend/editor/schema.graphql"
)
FUSION_PROJECT_DIR=/app/gateway
COMPOSE_OUTPUT_DIR=/app/gateway/generated
mkdir -p "$COMPOSE_OUTPUT_DIR"

# Retry config
MAX_RETRIES=12
INITIAL_DELAY=2
MAX_DELAY=30
# grep pattern to validate schema content
SCHEMA_PATTERN='(^|[[:space:]])(type|schema|query|mutation|directive)\b'

# Helper: fetch and validate schema
fetch_schema() {
  local url=$1
  local out=$2
  local tmp
  tmp="$(mktemp)"
  local attempt=1
  local delay=$INITIAL_DELAY
  local last_err_file
  last_err_file="$(mktemp)"

  while : ; do
    echo "attempt ${attempt} -> fetching schema from $url"
    # run fetch
    if get-graphql-schema "$url" > "$tmp" 2> "$last_err_file"; then
      # got output file, validate
      if [ ! -s "$tmp" ]; then
        echo "fetch returned empty file"
      elif grep -qiE '<!doctype html|<html' "$tmp"; then
        echo "fetch returned HTML (likely an error page)"
      elif grep -Eq -i "$SCHEMA_PATTERN" "$tmp"; then
        mkdir -p "$(dirname "$out")"
        mv "$tmp" "$out"
        rm -f "$last_err_file"
        echo "successfully fetched and validated $url -> $out"
        return 0
      else
        echo "fetched file does not look like a GraphQL schema (missing keywords)"
      fi
    else
      echo "get-graphql-schema command failed (exit code $?); see diagnostics below."
      echo "---- stderr ----"
      sed -n '1,200p' "$last_err_file" || true
      echo "----------------"
    fi

    # failure path
    if (( attempt >= MAX_RETRIES )); then
      echo "failed to fetch valid schema from $url after $attempt attempts"
      echo "last stderr:"
      sed -n '1,200p' "$last_err_file" || true
      rm -f "$tmp" "$last_err_file"
      return 1
    fi

    echo "attempt $attempt failed; retrying in ${delay}s..."
    sleep "$delay"
    attempt=$((attempt + 1))
    delay=$(( delay * 2 ))
    if (( delay > MAX_DELAY )); then delay=$MAX_DELAY; fi
  done
}

# small initial sleep to allow containers to spin up (optional)
sleep 5

# Fetch all schemas with validation
for spec in "${GQL_ENDPOINTS[@]}"; do
  set -- $spec
  url=$1; out=$2
  if ! fetch_schema "$url" "$out"; then
    echo "Aborting: schema fetch failed for $url"
    exit 1
  fi
done

# Pack each subgraph. Adjust -w paths if your subgraph pack workspaces differ.
echo "packing subgraphs..."
fusion subgraph pack -w backend/auth/ || { echo "auth pack failed"; exit 1; }
fusion subgraph pack -w backend/applications/ || { echo "applications pack failed"; exit 1; }
fusion subgraph pack -w backend/admin/ || { echo "admin pack failed"; exit 1; }
fusion subgraph pack -w backend/upload/ || { echo "upload pack failed"; exit 1; }
fusion subgraph pack -w backend/editor/ || { echo "editor pack failed"; exit 1; }

# Compose gateway
echo "composing gateway..."
fusion compose -p "$FUSION_PROJECT_DIR/gateway" \
  -s backend/auth/auth.fsp \
  -s backend/applications/applications.fsp \
  -s backend/upload/upload.fsp \
  -s backend/admin/admin.fsp \
  -s backend/editor/editor.fsp \
  || { echo "compose failed"; exit 1; }

# Run the gateway
export ASPNETCORE_URLS="http://0.0.0.0:5098"
cd "$FUSION_PROJECT_DIR"
echo "starting gateway..."
dotnet run --project . --urls "$ASPNETCORE_URLS"
