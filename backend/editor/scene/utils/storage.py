import hashlib
import os


def blob_key_for_id(
    blob_id: str, filename: str | None = None, content_type: str | None = None
) -> str:
    # extension fallback
    ext = None
    if filename and "." in filename:
        ext = filename.rsplit(".", 1)[1].lower()
    if not ext and content_type:
        if "/" in content_type:
            ext = content_type.split("/")[-1]
    ext = ext or "bin"
    return f"blobs/{blob_id[:2]}/{blob_id}.{ext}"


def compute_pseudo_id(filename: str, size: int, owner_id: str) -> str:
    # Not a content hash. Used when client cannot supply sha256.
    rnd = os.urandom(8)
    return hashlib.sha256(
        f"{filename}:{size}:{owner_id}:{rnd.hex()}".encode("utf-8")
    ).hexdigest()
