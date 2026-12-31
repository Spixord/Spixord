import hashlib
import hmac
import secrets

from django.conf import settings
from django.core.cache import cache

OTP_TTL = 600
OTP_MAX_ATTEMPTS = 5
LOGIN_MAX_FAILURES = 10
LOGIN_WINDOW = 900


def _h(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def _digest(code: str) -> str:
    return hmac.new(settings.SECRET_KEY.encode(), code.encode(), hashlib.sha256).hexdigest()


def _otp_keys(purpose, email):
    base = f"otp:{purpose}:{_h(email)}"
    return f"{base}:code", f"{base}:tries"


def issue_otp(purpose: str, email: str) -> str:
    code_key, tries_key = _otp_keys(purpose, email)
    code = f"{secrets.randbelow(1_000_000):06d}"
    cache.set(code_key, _digest(code), OTP_TTL)
    cache.set(tries_key, 0, OTP_TTL)
    return code


def check_otp(purpose: str, email: str, code: str) -> bool:
    """Attempt-limited, constant-time, single-use (delete is the atomic consume)."""
    code_key, tries_key = _otp_keys(purpose, email)
    try:
        tries = cache.incr(tries_key)
    except ValueError:
        return False  # no active code
    if tries > OTP_MAX_ATTEMPTS:
        cache.delete(code_key)
        return False
    stored = cache.get(code_key)
    if not stored or not hmac.compare_digest(stored, _digest(code or "")):
        return False
    return bool(cache.delete(code_key))


def cooldown(key: str, seconds: int) -> bool:
    """True if allowed; starts the cooldown atomically."""
    return bool(cache.add(key, 1, seconds))


def _login_key(email):
    return f"login_fail:{_h(email)}"


def login_blocked(email: str) -> bool:
    return (cache.get(_login_key(email)) or 0) >= LOGIN_MAX_FAILURES


def record_login_failure(email: str) -> None:
    key = _login_key(email)
    cache.add(key, 0, LOGIN_WINDOW)
    try:
        cache.incr(key)
    except ValueError:
        pass


def clear_login_failures(email: str) -> None:
    cache.delete(_login_key(email))
