from contextlib import contextmanager

from django_redis import get_redis_connection
from redis.exceptions import LockError


@contextmanager
def redis_lock(
    key: str, blocking: bool = False, timeout: int = 30, blocking_timeout: float = 0.5
):
    """
    Usage:
      with redis_lock(f"scene:{scene_id}:lock", blocking=False, timeout=30):
          # do exclusive critical section
    Raises RuntimeError if lock not acquired (when blocking=False).
    """
    # use the same cache connection as CACHES['default']
    r = get_redis_connection("default")
    lock = r.lock(key, timeout=timeout)
    try:
        acquired = lock.acquire(blocking=blocking, blocking_timeout=blocking_timeout)
        if not acquired:
            raise RuntimeError("lock_not_acquired")
        yield
    finally:
        try:
            lock.release()
        except (LockError, Exception):
            # lock may have expired or been released; safe to ignore or log
            pass
