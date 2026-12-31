from contextlib import contextmanager, suppress

from django_redis import get_redis_connection
from redis.exceptions import LockError


@contextmanager
def redis_lock(key: str, blocking: bool = False, timeout: int = 30, blocking_timeout: float = 0.5):
    """
    Usage:
      with redis_lock(f"scene:{scene_id}:lock", blocking=False, timeout=30):
          # do exclusive critical section
    Raises RuntimeError if lock not acquired (when blocking=False).
    """
    # use the same cache connection as CACHES['default']
    r = get_redis_connection("default")
    lock = r.lock(key, timeout=timeout)
    if not lock.acquire(blocking=blocking, blocking_timeout=blocking_timeout):
        raise RuntimeError("lock_not_acquired")
    try:
        yield
    finally:
        # LockError: the lock already expired or is no longer ours
        with suppress(LockError):
            lock.release()
