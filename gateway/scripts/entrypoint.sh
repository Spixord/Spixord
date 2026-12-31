#!/usr/bin/env bash
set -euo pipefail

# Config
FUSION_PROJECT_DIR=/app/gateway

# Pack each subgraph
echo "packing subgraphs..."
fusion subgraph pack -w backend/auth/ || { echo "auth pack failed"; exit 1; }
fusion subgraph pack -w backend/applications/ || { echo "applications pack failed"; exit 1; }
fusion subgraph pack -w backend/admin/ || { echo "admin pack failed"; exit 1; }
fusion subgraph pack -w backend/store/ || { echo "store pack failed"; exit 1; }

# Compose gateway
echo "composing gateway..."
fusion compose -p "$FUSION_PROJECT_DIR/gateway" \
  -s backend/auth/auth.fsp \
  -s backend/applications/applications.fsp \
  -s backend/store/store.fsp \
  -s backend/admin/admin.fsp \
  || { echo "compose failed"; exit 1; }

# Run the gateway
export ASPNETCORE_URLS="http://0.0.0.0:5098"
cd "$FUSION_PROJECT_DIR"
echo "starting gateway..."
dotnet run --project . --urls "$ASPNETCORE_URLS"
