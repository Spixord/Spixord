import json
from typing import Optional

from django_redis import get_redis_connection

CACHE_KEY = "user_status:{user_id}"


def get_cached_user_status(user_id: str) -> Optional[dict]:
    r = get_redis_connection("default")
    v = r.get(CACHE_KEY.format(user_id=user_id))
    if not v:
        return None
    try:
        return json.loads(v)
    except Exception:
        return None


def set_cached_user_status(user_id: str, payload: dict, ttl: int = 120):
    r = get_redis_connection("default")
    r.set(CACHE_KEY.format(user_id=user_id), json.dumps(payload), ex=ttl)
