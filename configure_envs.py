#!/usr/bin/env python3
"""
Configure local Spixord environment files.

- Generates one HMAC secret per (caller -> target) service pair and writes it
  ONLY to the two services that use it. Nothing secret goes in the global file,
  because every container loads that file.
- Reuses existing secrets between runs, so a re-run never silently rotates one
  side of a pair.
- Merges .env.example templates with existing local settings. Keys that are in
  neither the template nor the defaults are dropped (names are printed).
- Verifies the result and exits non-zero if the files are inconsistent.
- Never prints secret values.
"""

import os
import secrets
import stat
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
BACKEND = BASE_DIR / "backend"

GLOBAL_ENV = BACKEND / ".env.global.local"
ENV_FILES = {
    "auth": BACKEND / "auth/.env.local",
    "applications": BACKEND / "applications/.env.local",
    "admin": BACKEND / "admin/.env.local",
    "store": BACKEND / "store/.env.local",
    "editor": BACKEND / "editor/.env.local",
}

# Secret name -> the two services that hold it.
#   <TARGET>_FROM_<CALLER>_SECRET
# The target stores it in INTERNAL_CALLER_SECRETS[caller];
# the caller stores it in INTERNAL_OUTBOUND_SECRETS[target].
PAIR_SECRETS = {
    "AUTH_FROM_ADMIN_SECRET": ("auth", "admin"),
    "AUTH_FROM_APPLICATIONS_SECRET": ("auth", "applications"),
    "AUTH_FROM_STORE_SECRET": ("auth", "store"),
    "AUTH_FROM_EDITOR_SECRET": ("auth", "editor"),
    "APPLICATIONS_FROM_ADMIN_SECRET": ("applications", "admin"),
}


# ----------------------------------------------------------------------------
# env file helpers
# ----------------------------------------------------------------------------
def ensure_dirs(path: Path):
    path.mkdir(parents=True, exist_ok=True)


def _unquote_env_value(value: str) -> str:
    value = value.strip()
    if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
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
    values: dict[str, str] = {}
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
    """Quote values for generated env files ($ must not be interpolated)."""
    if value is None:
        return '""'
    value = str(value)
    if "\n" in value or "\r" in value:
        raise ValueError("Environment values cannot contain newlines.")
    if "'" not in value:
        return f"'{value}'"
    escaped = value.replace("\\", "\\\\").replace('"', '\\"').replace("$", "\\$")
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

    Precedence per key:
      1. Forced key with a generated default  -> the default.
      2. Existing local value                 -> kept.
      3. Non-empty value in the template      -> used.
      4. Generated default                    -> used.
      5. Otherwise                            -> the template line as-is.

    Keys present in the old output but in neither the template nor the
    defaults are dropped; their names are printed.
    """
    if not example_path.exists():
        print(f"Skipping {example_path.relative_to(BASE_DIR)}: example file not found.")
        return

    force_keys = force_keys or set()
    ensure_dirs(output_path.parent)
    existing = _read_env_values(output_path)

    with example_path.open("r", encoding="utf-8") as file:
        lines = file.readlines()

    new_lines: list[str] = []
    found_keys: set[str] = set()

    for line in lines:
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in line:
            new_lines.append(line if line.endswith("\n") else line + "\n")
            continue

        key, _, template_value = line.partition("=")
        key = key.strip()
        template_value = template_value.rstrip("\r\n")
        found_keys.add(key)
        existing_value = existing.get(key)

        if key in force_keys and key in defaults:
            new_lines.append(f"{key}={_quote_env_value(defaults[key])}\n")
        elif existing_value is not None and _has_value(existing_value):
            new_lines.append(f"{key}={existing_value}\n")
        elif _has_value(template_value):
            new_lines.append(f"{key}={template_value}\n")
        elif key in defaults:
            new_lines.append(f"{key}={_quote_env_value(defaults[key])}\n")
        else:
            new_lines.append(f"{key}={template_value}\n")

    # Generated keys that the template does not declare.
    for key, default_value in defaults.items():
        if key in found_keys:
            continue
        existing_value = existing.get(key)
        if (
            key not in force_keys
            and existing_value is not None
            and _has_value(existing_value)
        ):
            new_lines.append(f"{key}={existing_value}\n")
        else:
            new_lines.append(f"{key}={_quote_env_value(default_value)}\n")

    dropped = sorted(set(existing) - found_keys - set(defaults))

    with output_path.open("w", encoding="utf-8", newline="\n") as file:
        file.writelines(new_lines)

    try:
        os.chmod(output_path, stat.S_IRUSR | stat.S_IWUSR)
    except OSError:
        pass

    print(f"Processed {output_path.relative_to(BASE_DIR)}")
    if dropped:
        print(f"  dropped stale keys: {', '.join(dropped)}")


# ----------------------------------------------------------------------------
# secrets
# ----------------------------------------------------------------------------
def resolve_pair_secrets() -> dict[str, str]:
    """
    One value per pair secret. Prefer a value already present in either holder's
    file (or the legacy global file), so re-runs never rotate half a pair.
    """
    resolved: dict[str, str] = {}
    for name, holders in PAIR_SECRETS.items():
        candidates = [read_env_value(ENV_FILES[h], name) for h in holders]
        candidates.append(read_env_value(GLOBAL_ENV, name))  # legacy location
        present = [c for c in candidates if c]
        if len(set(present)) > 1:
            print(f"  note: {name} differed between files; re-syncing.")
        resolved[name] = present[0] if present else secrets.token_urlsafe(48)
    return resolved


def secrets_for(service: str, pair_secrets: dict[str, str]) -> dict[str, str]:
    return {n: v for n, v in pair_secrets.items() if service in PAIR_SECRETS[n]}


# ----------------------------------------------------------------------------
# verification
# ----------------------------------------------------------------------------
def verify() -> list[str]:
    problems: list[str] = []

    for name, holders in PAIR_SECRETS.items():
        values = {read_env_value(ENV_FILES[h], name) for h in holders}
        if None in values or len(values) != 1:
            problems.append(f"{name} is missing or differs between {holders}")
        for service, path in ENV_FILES.items():
            if service not in holders and read_env_value(path, name):
                problems.append(f"{name} must not be in the {service} env file")

    for key in _read_env_values(GLOBAL_ENV):
        if key.endswith(("_SECRET", "_API_KEY")) or "SECRET_KEY" in key:
            problems.append(f"secret-like key {key} found in the global env file")

    return problems


def main():
    print("Setting up Spixord development environment...")

    # values that are the same for every service
    db = {
        "POSTGRES_DB": "local-rds-spixord",
        "POSTGRES_USER": "postgres",
        "POSTGRES_PASSWORD": "root",
        "POSTGRES_HOST": "postgres",
        "POSTGRES_PORT": "5432",
    }
    cors_allowed_origins = ",".join(  # noqa: FLY002
        [
            "http://frontend:5173",
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://artemis:4200",
            "http://localhost:4200",
            "http://127.0.0.1:4200",
            "http://localhost",
            "http://gateway:5098",
            "http://127.0.0.1",
        ]
    )
    # Must match RABBITMQ_DEFAULT_USER / _PASS in docker-compose.local.yaml.
    broker_url = "amqp://spixord_dev:local-dev-only-change-me@rabbitmq:5672//"

    # email (Resend). Credentials come from the shell environment
    resend_api_key = os.environ.get("SPIXORD_RESEND_API_KEY", "")
    from_email = os.environ.get("SPIXORD_FROM_EMAIL", "")

    pair_secrets = resolve_pair_secrets()

    # global
    backend_defaults = {
        **db,
        "FRONTEND_URL": "http://localhost:5173",
        "ARTEMIS_URL": "http://artemis:4200",
        "CORS_ALLOWED_ORIGINS": cors_allowed_origins,
        "AUTH_INTERNAL_URL": "http://auth:8000",
        "CELERY_BROKER_URL": broker_url,
        "EVENT_BROKER_URL": broker_url,
    }
    process_env_file(
        BACKEND / ".env.example",
        GLOBAL_ENV,
        backend_defaults,
        force_keys=set(backend_defaults),
    )

    auth_defaults = {
        "AUTH_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),
        "AUTH_PUBLIC_ORIGIN": "http://localhost",
        "RESEND_API_KEY": resend_api_key,
        "DEFAULT_FROM_EMAIL": from_email,
        **secrets_for("auth", pair_secrets),
    }
    auth_force = set(secrets_for("auth", pair_secrets))
    # Only overwrite email settings when the shell actually provides them,
    # so a value typed into .env.local by hand is not wiped.
    if resend_api_key:
        auth_force.add("RESEND_API_KEY")
    if from_email:
        auth_force.add("DEFAULT_FROM_EMAIL")
    process_env_file(
        BACKEND / "auth/.env.example", ENV_FILES["auth"], auth_defaults, auth_force
    )

    applications_defaults = {
        "APPL_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),
        "REDIS_URL": "redis://redis:6379/2",
        **secrets_for("applications", pair_secrets),
    }
    process_env_file(
        BACKEND / "applications/.env.example",
        ENV_FILES["applications"],
        applications_defaults,
        set(secrets_for("applications", pair_secrets)),
    )

    # --- admin -------------------------------------------------------------------
    admin_defaults = {
        "ADMIN_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),
        "REDIS_URL": "redis://redis:6379/3",
        "APPLICATIONS_INTERNAL_URL": "http://applications:8000",
        **secrets_for("admin", pair_secrets),
    }
    process_env_file(
        BACKEND / "admin/.env.example",
        ENV_FILES["admin"],
        admin_defaults,
        set(secrets_for("admin", pair_secrets)),
    )

    # --- store ------------------------------------------------------------------
    store_defaults = {
        "UPL_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),
        "REDIS_URL": "redis://redis:6379/4",
        **secrets_for("store", pair_secrets),
    }
    process_env_file(
        BACKEND / "store/.env.example",
        ENV_FILES["store"],
        store_defaults,
        set(secrets_for("store", pair_secrets)),
    )

    # --- editor ------------------------------------------------------------------
    editor_defaults = {
        "EDITOR_DJANGO_SECRET_KEY": secrets.token_urlsafe(50),
        **secrets_for("editor", pair_secrets),
    }
    process_env_file(
        BACKEND / "editor/.env.example",
        ENV_FILES["editor"],
        editor_defaults,
        set(secrets_for("editor", pair_secrets)),
    )

    # --- frontend ----------------------------------------------------------------
    process_env_file(
        BASE_DIR / "frontend/.env.example", BASE_DIR / "frontend/.env.local", {}
    )

    # --- artemis -----------------------------------------------------------------
    artemis_dir = BASE_DIR.parent / "Artemis"
    artemis_example = artemis_dir / ".env.example"
    artemis_output = artemis_dir / ".env"
    artemis_defaults = {
        "NG_API_BASE_URL": "http://localhost/api",
        "NG_AUTH_API_URL": "http://localhost/api/auth",
        "NG_ADMIN_API_URL": "http://localhost/api/admin",
    }
    if artemis_example.exists():
        process_env_file(artemis_example, artemis_output, artemis_defaults)
    elif not artemis_output.exists():
        ensure_dirs(artemis_output.parent)
        artemis_output.write_text(
            "\n".join(f"{k}={v}" for k, v in artemis_defaults.items()) + "\n",
            encoding="utf-8",
        )
        print("Created Artemis .env")

    # leftovers from the JWT era (reported, never deleted)
    for stale in (BACKEND / "auth/keys", BACKEND / "auth/.well-known"):
        if stale.exists():
            print(
                f"Note: {stale.relative_to(BASE_DIR)} is a leftover from JWT auth; delete it."
            )

    # verify
    problems = verify()
    if problems:
        print("\nEnvironment verification FAILED:")
        for p in problems:
            print(f"  - {p}")
        sys.exit(1)

    print("Environment configuration completed and verified.")


if __name__ == "__main__":
    main()
