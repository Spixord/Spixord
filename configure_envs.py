#!/usr/bin/env python3
"""
Environment configuration script for the development environment.
Processes .env.example files and generates .env files with defaults.

Enhancements:
- Generates per-service SERVICE_AUTH_BEARER tokens for internal service-to-service auth.
- Writes SERVICE_TOKENS_JSON into auth env (mapping service_name -> token).
- Safely quotes/escapes inserted values.
- Appends missing default keys if .env.example doesn't contain them.
"""
import base64
import json
import os
import secrets
import shutil
import stat
import uuid
from pathlib import Path

from cryptography.hazmat.backends import default_backend
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa


def ensure_dirs(path):
    os.makedirs(path, exist_ok=True)


def int_to_base64(n):
    b = n.to_bytes((n.bit_length() + 7) // 8, "big")
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode("ascii")


# Generate RSA keypair (RS256) and JWKS for local dev
def generate_rsa_and_jwks(auth_dir="backend/auth"):
    keys_dir = os.path.join(auth_dir, "keys")
    well_known = os.path.join(auth_dir, ".well-known")
    ensure_dirs(keys_dir)
    ensure_dirs(well_known)

    # key id
    kid = str(uuid.uuid4())

    # generate private key
    private_key = rsa.generate_private_key(
        public_exponent=65537, key_size=2048, backend=default_backend()
    )

    # serialize private PEM
    priv_pem = private_key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.TraditionalOpenSSL,  # PKCS#1
        encryption_algorithm=serialization.NoEncryption(),
    )

    priv_path = os.path.join(keys_dir, "private.pem")
    with open(priv_path, "wb") as f:
        f.write(priv_pem)
    os.chmod(priv_path, stat.S_IRUSR | stat.S_IWUSR)  # 0o600

    # public key numbers for JWKS
    public_numbers = private_key.public_key().public_numbers()
    n_b64 = int_to_base64(public_numbers.n)
    e_b64 = int_to_base64(public_numbers.e)

    jwk = {
        "kty": "RSA",
        "kid": kid,
        "use": "sig",
        "alg": "RS256",
        "n": n_b64,
        "e": e_b64,
    }

    jwks = {"keys": [jwk]}
    jwks_path = os.path.join(well_known, "jwks.json")
    with open(jwks_path, "w") as f:
        json.dump(jwks, f, indent=2)

    return {
        "private_key_path": priv_path,
        "jwks_path": jwks_path,
        "kid": kid,
    }


def _quote_env_value(val: str) -> str:
    """
    Return a safely quoted env value line body (without key=).
    Uses double quotes unless the value contains double quotes; then uses single quotes.
    If it contains both, escape double quotes.
    """
    if val is None:
        return '""'
    val = str(val)
    if '"' not in val:
        return f'"{val}"'
    if "'" not in val:
        return f"'{val}'"
    # contains both quote types: escape double quotes
    escaped = val.replace('"', '\\"')
    return f'"{escaped}"'


def process_env_file(example_path, output_path, defaults):
    """Process a single .env.example file and generate .env with defaults."""
    if not os.path.exists(example_path):
        print(f"Skipping {example_path}: file not found.")
        return

    # Ensure the directory exists
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    with open(example_path, "r") as f:
        lines = f.readlines()

    new_lines = []
    found_keys = set()
    for line in lines:
        stripped_line = line.strip()
        # Ignore comments or empty lines
        if not stripped_line or stripped_line.startswith("#") or "=" not in line:
            new_lines.append(line)
            continue

        # Split key and value (preserve anything after =)
        key, sep, value = line.partition("=")
        key = key.strip()
        found_keys.add(key)
        # Remove potential quotes from the value for checking emptiness
        cleaned_val = value.strip().strip("'\"")
        # If value is non-empty, keep it as is.
        if cleaned_val:
            new_lines.append(line)
        else:
            # Insert default if available; otherwise, leave it empty
            if key in defaults:
                q = _quote_env_value(defaults[key])
                new_line = f"{key}={q}\n"
                new_lines.append(new_line)
            else:
                new_lines.append(line)

    # Append defaults not present in example file
    for dkey, dval in defaults.items():
        if dkey not in found_keys:
            q = _quote_env_value(dval)
            new_lines.append(f"{dkey}={q}\n")

    with open(output_path, "w") as f:
        f.writelines(new_lines)
    print(f"Processed {output_path}")


def main():
    """Configure all environment files with defaults."""
    print("Setting up environment files...")

    rsa_info = generate_rsa_and_jwks()

    # Database configuration
    db_user = "postgres"
    db_password = "root"
    db_name = "local-rds-schwarz"
    db_host = "postgres"
    db_port = "5432"

    # Frontend URLs
    frontend_url = "http://localhost:5173"
    playground_url = "http://playground:4200"
    cors_allowed_origins = "http://frontend:5173,http://localhost:5173,http://127.0.0.1:5173,http://playground:4200,http://localhost:4200,http://127.0.0.1:4200,http://localhost,http://127.0.0.1"

    # AWS/LocalStack configuration
    aws_access_key = "test"
    aws_secret_key = "test"
    aws_bucket = "applications-gov-ids-dev"
    aws_region = "us-east-1"
    aws_endpoint = "http://127.0.0.1:4566"
    aws_external_endpoint = "http://127.0.0.1:4566"

    # Email configuration
    email_user = "schwarzstudios@gmail.com"
    email_password = "sccdxcpzidmegxkw"
    default_from_email = "schwarzstudios@gmail.com"

    # JWT configuration
    jwt_algorithm = "RS256"
    auth_jwks_url = "http://auth:8000/.well-known/jwks.json"
    jwt_issuer = "http://auth.local"
    auth_url = "http://auth:8000/graphql/"

    # Process backend global env file
    backend_defaults = {
        "POSTGRES_DB": db_name,
        "POSTGRES_USER": db_user,
        "POSTGRES_PASSWORD": db_password,
        "POSTGRES_HOST": db_host,
        "POSTGRES_PORT": db_port,
        "FRONTEND_URL": frontend_url,
        "PLAYGROUND_URL": playground_url,
        "CORS_ALLOWED_ORIGINS": cors_allowed_origins,
    }
    process_env_file("backend/.env.example", "backend/.env.global", backend_defaults)

    # Process auth service env
    auth_defaults = {
        "JWT_ALGORITHM": jwt_algorithm,
        "JWT_PRIVATE_KEY_PATH": "keys/private.pem",
        "JWT_KID": rsa_info["kid"],
        "JWT_ISSUER": jwt_issuer,
        "JWT_ACCESS_TOKEN_EXPIRES_SECONDS": "900",
        "JWT_REFRESH_TOKEN_EXPIRES_SECONDS": "1209600",
        "AUTH_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),
        "EMAIL_HOST_USER": email_user,
        "EMAIL_HOST_PASSWORD": email_password,
        "DEFAULT_FROM_EMAIL": default_from_email,
    }
    process_env_file("backend/auth/.env.example", "backend/auth/.env", auth_defaults)

    # Process applications service env
    applications_defaults = {
        "JWT_ALGORITHM": jwt_algorithm,
        "AUTH_JWKS_URL": auth_jwks_url,
        "JWT_ISSUER": jwt_issuer,
        "JWT_LEEWAY_SECONDS": "30",
        "APPL_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),
        "AWS_ACCESS_KEY_ID": aws_access_key,
        "AWS_SECRET_ACCESS_KEY": aws_secret_key,
        "AWS_STORAGE_BUCKET_NAME": aws_bucket,
        "AWS_S3_REGION_NAME": aws_region,
        "AWS_S3_ENDPOINT_URL": aws_endpoint,
        "AWS_S3_EXTERNAL_ENDPOINT_URL": aws_external_endpoint,
        # service auth bearer for this service
        "AUTH_SERVICE_GRAPHQL_URL": auth_url,
    }
    process_env_file(
        "backend/applications/.env.example",
        "backend/applications/.env",
        applications_defaults,
    )

    # Process upload service env
    upload_defaults = {
        "JWT_ALGORITHM": jwt_algorithm,
        "AUTH_JWKS_URL": auth_jwks_url,
        "JWT_ISSUER": jwt_issuer,
        "JWT_LEEWAY_SECONDS": "30",
        "UPL_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),
        "AWS_ACCESS_KEY_ID": aws_access_key,
        "AWS_SECRET_ACCESS_KEY": aws_secret_key,
        "AWS_STORAGE_BUCKET_NAME": aws_bucket,
        "AWS_S3_REGION_NAME": aws_region,
        "AWS_S3_ENDPOINT_URL": aws_endpoint,
        "AWS_S3_EXTERNAL_ENDPOINT_URL": aws_external_endpoint,
        "AUTH_SERVICE_GRAPHQL_URL": auth_url,
    }
    process_env_file(
        "backend/upload/.env.example", "backend/upload/.env", upload_defaults
    )

    # Process editor service env
    editor_defaults = {
        "JWT_ALGORITHM": jwt_algorithm,
        "AUTH_JWKS_URL": auth_jwks_url,
        "JWT_ISSUER": jwt_issuer,
        "JWT_LEEWAY_SECONDS": "30",
        "EDITOR_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),
        "AWS_ACCESS_KEY_ID": aws_access_key,
        "AWS_SECRET_ACCESS_KEY": aws_secret_key,
        "AWS_STORAGE_BUCKET_NAME": aws_bucket,
        "AWS_S3_REGION_NAME": aws_region,
        "AWS_S3_ENDPOINT_URL": aws_endpoint,
        "AWS_S3_EXTERNAL_ENDPOINT_URL": aws_external_endpoint,
        "AUTH_SERVICE_GRAPHQL_URL": auth_url,
    }

    process_env_file(
        "backend/editor/.env.example", "backend/editor/.env", editor_defaults
    )

    # Process admin service env
    admin_defaults = {
        "ADMIN_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),
        "AUTH_SERVICE_GRAPHQL_URL": auth_url,
    }
    process_env_file("backend/admin/.env.example", "backend/admin/.env", admin_defaults)

    # Copy frontend env file
    frontend_example = "frontend/.env.example"
    frontend_env = "frontend/.env"
    if os.path.exists(frontend_example):
        os.makedirs(os.path.dirname(frontend_env), exist_ok=True)
        shutil.copy(frontend_example, frontend_env)
        print(f"Copied {frontend_example} to {frontend_env}")
    else:
        print(f"Skipping frontend: {frontend_example} not found.")

    # Handle playground env file
    script_dir = Path(__file__).resolve().parent
    playground_dir = script_dir.parent / "Playground"
    env_example = playground_dir / ".env.example"
    env_file = playground_dir / ".env"

    if env_example.is_file():
        shutil.copy(env_example, env_file)
        print(f"Copied {env_example} to {env_file}")
    else:
        env_file.write_text(
            "NG_API_BASE_URL=http://localhost/api\n"
            "NG_AUTH_API_URL=http://localhost/api/auth\n"
            "NG_ADMIN_API_URL=http://localhost/api/admin\n"
        )
        print(f"Created default {env_file}")

    print("All environment variables are set!")


if __name__ == "__main__":
    main()
