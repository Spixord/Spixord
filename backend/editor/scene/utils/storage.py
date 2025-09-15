import hashlib
import os


def blob_key_for_id(blob_id: str, filename: str, content_type: str) -> str:
    """Generate S3 key with proper extension based on content type"""
    # For geometry data, always use .bin
    if content_type == "application/octet-stream":
        ext = "bin"
    else:
        # Extract from content type
        ext = content_type.split("/")[-1] if "/" in content_type else "bin"
        # Handle common image types
        if ext in ["jpeg", "jpg"]:
            ext = "jpg"
        elif ext == "png":
            ext = "png"
        elif ext == "webp":
            ext = "webp"
        elif ext == "gif":
            ext = "gif"
        else:
            ext = "bin"

    return f"blobs/{blob_id[:2]}/{blob_id}.{ext}"


def compute_pseudo_id(filename: str, size: int, owner_id: str) -> str:
    # Not a content hash. Used when client cannot supply sha256.
    rnd = os.urandom(8)
    return hashlib.sha256(
        f"{filename}:{size}:{owner_id}:{rnd.hex()}".encode("utf-8")
    ).hexdigest()
