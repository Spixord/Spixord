#!/usr/bin/env python3
"""
Configure local Spixord environment files.

- Generates an RS256 RSA keypair and JWKS.
- Preserves existing keys and generated credentials between runs.
- Generates matching local HMAC secrets for Admin -> Auth/Applications.
- Loads email credentials from the shell environment.
- Merges .env.example templates with existing local settings.
- Never prints secret values.
"""

import base64
import json
import os
import secrets
import stat
import uuid
from pathlib import Path

from cryptography.hazmat.backends import default_backend
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa

BASE_DIR = Path(__file__).resolve().parent


def ensure_dirs(path: Path):
    path.mkdir(parents=True, exist_ok=True)


def int_to_base64(number: int) -> str:
    raw = number.to_bytes((number.bit_length() + 7) // 8, "big")
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _unquote_env_value(value: str) -> str:
    value = value.strip()

    if (
        len(value) >= 2
        and value[0] == value[-1]
        and value[0] in ("'", '"')
    ):
        quote = value[0]
        value = value[1:-1]

        if quote == '"':
            value = value.replace('\\"', '"').replace("\\\\", "\\")
        else:
            value = value.replace("\\'", "'").replace("\\\\", "\\")

    return value


def _has_value(value: str) -> bool:
    return bool(_unquote_env_value(value).strip())


def _read_env_values(path: Path) -> dict[str, str]:
    """Read simple KEY=VALUE entries without evaluating the file."""
    values = {}

    if not path.exists():
        return values

    with path.open("r", encoding="utf-8") as file:
        for line in file:
            stripped = line.strip()

            if not stripped or stripped.startswith("#") or "=" not in line:
                continue

            key, _, value = line.partition("=")
            key = key.strip()

            if key:
                values[key] = value.strip()

    return values


def _quote_env_value(value) -> str:
    """Safely quote values written to generated env files."""
    if value is None:
        return '""'

    value = str(value)

    if "\n" in value or "\r" in value:
        raise ValueError("Environment values cannot contain newlines.")

    # Single quotes avoid interpolation of $, which matters for credentials.
    if "'" not in value:
        return f"'{value}'"

    escaped = (
        value.replace("\\", "\\\\")
        .replace('"', '\\"')
        .replace("$", "\\$")
    )
    return f'"{escaped}"'


def read_env_value(path: Path, key: str) -> str | None:
    raw = _read_env_values(path).get(key)

    if raw is None or not _has_value(raw):
        return None

    return _unquote_env_value(raw)


def process_env_file(
    example_path: Path,
    output_path: Path,
    defaults: dict[str, str],
    force_keys: set[str] | None = None,
):
    """
    Generate an env file from a template.

    Precedence:
      1. Existing local value, unless its key is forced.
      2. Non-empty value from the example.
      3. Generated default.
      4. Empty template value.

    This preserves local overrides and generated secrets across runs.
    """

    if not example_path.exists():
        print(f"Skipping {example_path}: example file not found.")
        return

    force_keys = force_keys or set()

    ensure_dirs(output_path.parent)

    existing = _read_env_values(output_path)

    with example_path.open("r", encoding="utf-8") as file:
        lines = file.readlines()

    new_lines = []
    found_keys = set()

    for line in lines:
        stripped = line.strip()

        if (
            not stripped
            or stripped.startswith("#")
            or "=" not in line
        ):
            new_lines.append(line)
            continue

        key, _, template_value = line.partition("=")
        key = key.strip()
        template_value = template_value.rstrip("\r\n")

        found_keys.add(key)

        existing_value = existing.get(key)

        # Preserve an existing local value unless explicitly forced.
        if (
            key not in force_keys
            and existing_value is not None
            and _has_value(existing_value)
        ):
            new_lines.append(f"{key}={existing_value}\n")

        # Otherwise preserve a non-empty template value.
        elif _has_value(template_value):
            new_lines.append(line if line.endswith("\n") else line + "\n")

        # Fill empty template values using generated defaults.
        elif key in defaults:
            new_lines.append(
                f"{key}={_quote_env_value(defaults[key])}\n"
            )

        else:
            new_lines.append(line if line.endswith("\n") else line + "\n")

    # Append generated keys not present in the example.
    for key, default_value in defaults.items():
        if key in found_keys:
            continue

        existing_value = existing.get(key)

        if (
            key not in force_keys
            and existing_value is not None
            and _has_value(existing_value)
        ):
            value = existing_value
        else:
            value = _quote_env_value(default_value)

        new_lines.append(f"{key}={value}\n")

    with output_path.open("w", encoding="utf-8", newline="\n") as file:
        file.writelines(new_lines)

    # Restrict permissions on generated local credentials where supported.
    try:
        os.chmod(output_path, stat.S_IRUSR | stat.S_IWUSR)
    except OSError:
        pass

    print(f"Processed {output_path.relative_to(BASE_DIR)}")


def generate_rsa_and_jwks(
    auth_dir: Path,
    preferred_kid: str | None = None,
) -> dict[str, str]:
    """
    Reuse an existing RSA key if present.
    Rebuild the public JWKS from that key to keep both files consistent.
    """

    keys_dir = auth_dir / "keys"
    well_known_dir = auth_dir / ".well-known"

    ensure_dirs(keys_dir)
    ensure_dirs(well_known_dir)

    private_path = keys_dir / "private.pem"
    jwks_path = well_known_dir / "jwks.json"

    if private_path.exists():
        with private_path.open("rb") as file:
            private_key = serialization.load_pem_private_key(
                file.read(),
                password=None,
                backend=default_backend(),
            )

        if not isinstance(private_key, rsa.RSAPrivateKey):
            raise TypeError("Existing JWT private key is not an RSA key.")

        # Reuse the existing JWKS kid when the private key is retained.
        existing_kid = None

        if jwks_path.exists():
            try:
                old_jwks = json.loads(jwks_path.read_text(encoding="utf-8"))
                old_keys = old_jwks.get("keys", [])

                if old_keys:
                    existing_kid = old_keys[0].get("kid")
            except (json.JSONDecodeError, OSError):
                pass

        kid = existing_kid or preferred_kid or str(uuid.uuid4())

    else:
        private_key = rsa.generate_private_key(
            public_exponent=65537,
            key_size=2048,
            backend=default_backend(),
        )

        kid = str(uuid.uuid4())

        private_pem = private_key.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.TraditionalOpenSSL,
            encryption_algorithm=serialization.NoEncryption(),
        )

        private_path.write_bytes(private_pem)

        try:
            os.chmod(
                private_path,
                stat.S_IRUSR | stat.S_IWUSR,
            )
        except OSError:
            pass

    public_numbers = private_key.public_key().public_numbers()

    jwk = {
        "kty": "RSA",
        "kid": kid,
        "use": "sig",
        "alg": "RS256",
        "n": int_to_base64(public_numbers.n),
        "e": int_to_base64(public_numbers.e),
    }

    jwks_path.write_text(
        json.dumps({"keys": [jwk]}, indent=2),
        encoding="utf-8",
    )

    return {
        "private_key_path": "keys/private.pem",
        "jwks_path": str(jwks_path),
        "kid": kid,
    }


def main():
    print("Setting up Spixord development environment...")

    # ---------------------------------------------------------
    # Database
    # ---------------------------------------------------------

    db_user = "postgres"
    db_password = "root"  # Local development only.
    db_name = "local-rds-spixord"
    db_host = "postgres"
    db_port = "5432"

    # ---------------------------------------------------------
    # Application URLs
    # ---------------------------------------------------------

    frontend_url = "http://localhost:5173"
    artemis_url = "http://artemis:4200"

    cors_allowed_origins = (
        "http://frontend:5173,"
        "http://localhost:5173,"
        "http://127.0.0.1:5173,"
        "http://artemis:4200,"
        "http://localhost:4200,"
        "http://127.0.0.1:4200,"
        "http://localhost,"
        "http://gateway:5098,"
        "http://127.0.0.1"
    )

    # ---------------------------------------------------------
    # Email: credentials must come from the shell environment.
    # ---------------------------------------------------------

    email_user = os.environ.get("SPIXORD_EMAIL_USER", "")
    email_password = os.environ.get("SPIXORD_EMAIL_PASSWORD", "")
    default_from_email = os.environ.get(
        "SPIXORD_FROM_EMAIL",
        email_user,
    )

    # ---------------------------------------------------------
    # JWT configuration
    # ---------------------------------------------------------

    jwt_algorithm = "RS256"
    jwt_issuer = "http://auth.local"
    jwt_audience = "spixord-api"
    auth_jwks_url = "http://auth:8000/.well-known/jwks.json"
    auth_url = "http://auth:8000/graphql/"

    # ---------------------------------------------------------
    # Local message brokers
    # ---------------------------------------------------------

    # Must match RABBITMQ_DEFAULT_USER and RABBITMQ_DEFAULT_PASS
    # in docker-compose.local.yaml.
    broker_url = (
        "amqp://spixord_dev:local-dev-only-change-me@rabbitmq:5672//"
    )

    # ---------------------------------------------------------
    # Local internal authentication secrets
    #
    # Reuse existing global values instead of rotating them.
    # These are local-dev credentials, not production secrets.
    # ---------------------------------------------------------

    global_env = BASE_DIR / "backend/.env.global.local"

    auth_from_admin_secret = (
        read_env_value(global_env, "AUTH_FROM_ADMIN_SECRET")
        or secrets.token_urlsafe(48)
    )

    applications_from_admin_secret = (
        read_env_value(global_env, "APPLICATIONS_FROM_ADMIN_SECRET")
        or secrets.token_urlsafe(48)
    )

    # ---------------------------------------------------------
    # Shared environment
    # ---------------------------------------------------------

    backend_defaults = {
        "POSTGRES_DB": db_name,
        "POSTGRES_USER": db_user,
        "POSTGRES_PASSWORD": db_password,
        "POSTGRES_HOST": db_host,
        "POSTGRES_PORT": db_port,

        "FRONTEND_URL": frontend_url,
        "ARTEMIS_URL": artemis_url,
        "CORS_ALLOWED_ORIGINS": cors_allowed_origins,

        "JWT_ALGORITHM": jwt_algorithm,
        "JWT_ISSUER": jwt_issuer,
        "JWT_AUDIENCE": jwt_audience,
        "AUTH_JWKS_URL": auth_jwks_url,
        "JWT_LEEWAY_SECONDS": "30",

        "CELERY_BROKER_URL": broker_url,
        "EVENT_BROKER_URL": broker_url,

        "AUTH_FROM_ADMIN_SECRET": auth_from_admin_secret,
        "APPLICATIONS_FROM_ADMIN_SECRET": applications_from_admin_secret,
    }

    process_env_file(
        BASE_DIR / "backend/.env.example",
        global_env,
        backend_defaults,
        force_keys=set(backend_defaults),
    )

    # ---------------------------------------------------------
    # Auth environment and RSA keypair
    # ---------------------------------------------------------

    auth_example = BASE_DIR / "backend/auth/.env.example"
    auth_output = BASE_DIR / "backend/auth/.env.local"

    existing_kid = read_env_value(auth_output, "JWT_KID")

    rsa_info = generate_rsa_and_jwks(
        BASE_DIR / "backend/auth",
        preferred_kid=existing_kid,
    )

    auth_defaults = {
        "JWT_ALGORITHM": jwt_algorithm,
        "JWT_PRIVATE_KEY_PATH": rsa_info["private_key_path"],
        "JWT_KID": rsa_info["kid"],
        "JWT_ISSUER": jwt_issuer,
        "JWT_AUDIENCE": jwt_audience,

        "JWT_ACCESS_TOKEN_EXPIRES_SECONDS": "86400",
        "JWT_REFRESH_TOKEN_EXPIRES_SECONDS": "1209600",

        "AUTH_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),

        "EMAIL_HOST_USER": email_user,
        "EMAIL_HOST_PASSWORD": email_password,
        "DEFAULT_FROM_EMAIL": default_from_email,

        "AUTH_FROM_ADMIN_SECRET": auth_from_admin_secret,
    }

    process_env_file(
        auth_example,
        auth_output,
        auth_defaults,
        force_keys={
            "JWT_KID",
            "EMAIL_HOST_USER",
            "EMAIL_HOST_PASSWORD",
            "DEFAULT_FROM_EMAIL",
            "AUTH_FROM_ADMIN_SECRET",
        },
    )

    # ---------------------------------------------------------
    # Applications environment
    # ---------------------------------------------------------

    applications_defaults = {
        "JWT_ALGORITHM": jwt_algorithm,
        "AUTH_JWKS_URL": auth_jwks_url,
        "JWT_ISSUER": jwt_issuer,
        "JWT_AUDIENCE": jwt_audience,
        "JWT_LEEWAY_SECONDS": "30",

        "APPL_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),

        "AUTH_URL": auth_url,
        "AUTH_SERVICE_GRAPHQL_URL": auth_url,

        "REDIS_URL": "redis://redis:6379/2",

        "APPLICATIONS_FROM_ADMIN_SECRET": applications_from_admin_secret,
    }

    process_env_file(
        BASE_DIR / "backend/applications/.env.example",
        BASE_DIR / "backend/applications/.env.local",
        applications_defaults,
        force_keys={
            "APPLICATIONS_FROM_ADMIN_SECRET",
        },
    )

    # ---------------------------------------------------------
    # Upload environment
    # ---------------------------------------------------------

    upload_defaults = {
        "JWT_ALGORITHM": jwt_algorithm,
        "AUTH_JWKS_URL": auth_jwks_url,
        "JWT_ISSUER": jwt_issuer,
        "JWT_AUDIENCE": jwt_audience,
        "JWT_LEEWAY_SECONDS": "30",

        "UPL_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),

        "AUTH_URL": auth_url,
        "AUTH_SERVICE_GRAPHQL_URL": auth_url,
    }

    process_env_file(
        BASE_DIR / "backend/upload/.env.example",
        BASE_DIR / "backend/upload/.env.local",
        upload_defaults,
    )

    # ---------------------------------------------------------
    # Editor environment
    # ---------------------------------------------------------

    editor_defaults = {
        "JWT_ALGORITHM": jwt_algorithm,
        "AUTH_JWKS_URL": auth_jwks_url,
        "JWT_ISSUER": jwt_issuer,
        "JWT_AUDIENCE": jwt_audience,
        "JWT_LEEWAY_SECONDS": "30",

        "EDITOR_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),

        "AUTH_URL": auth_url,
        "AUTH_SERVICE_GRAPHQL_URL": auth_url,
    }

    process_env_file(
        BASE_DIR / "backend/editor/.env.example",
        BASE_DIR / "backend/editor/.env.local",
        editor_defaults,
    )

    # ---------------------------------------------------------
    # Admin environment
    # ---------------------------------------------------------

    admin_defaults = {
        "ADMIN_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),

        "REDIS_URL": "redis://redis:6379/3",

        "AUTH_INTERNAL_URL": "http://auth:8000",
        "APPLICATIONS_INTERNAL_URL": "http://applications:8000",

        "JWT_LEEWAY_SECONDS": "30",

        "AUTH_FROM_ADMIN_SECRET": auth_from_admin_secret,
        "APPLICATIONS_FROM_ADMIN_SECRET": applications_from_admin_secret,
    }

    process_env_file(
        BASE_DIR / "backend/admin/.env.example",
        BASE_DIR / "backend/admin/.env.local",
        admin_defaults,
        force_keys={
            "AUTH_FROM_ADMIN_SECRET",
            "APPLICATIONS_FROM_ADMIN_SECRET",
        },
    )

    # ---------------------------------------------------------
    # Frontend environment
    # ---------------------------------------------------------

    process_env_file(
        BASE_DIR / "frontend/.env.example",
        BASE_DIR / "frontend/.env.local",
        {},
    )

    # ---------------------------------------------------------
    # Artemis environment
    # ---------------------------------------------------------

    artemis_dir = BASE_DIR.parent / "Artemis"
    artemis_example = artemis_dir / ".env.example"
    artemis_output = artemis_dir / ".env"

    artemis_defaults = {
        "NG_API_BASE_URL": "http://localhost/api",
        "NG_AUTH_API_URL": "http://localhost/api/auth",
        "NG_ADMIN_API_URL": "http://localhost/api/admin",
    }

    if artemis_example.exists():
        process_env_file(
            artemis_example,
            artemis_output,
            artemis_defaults,
        )
    elif not artemis_output.exists():
        ensure_dirs(artemis_output.parent)

        artemis_output.write_text(
            "\n".join(
                f"{key}={value}"
                for key, value in artemis_defaults.items()
            ) + "\n",
            encoding="utf-8",
        )

        print("Created Artemis .env")

    print("Environment configuration completed.")


if __name__ == "__main__":
    main()