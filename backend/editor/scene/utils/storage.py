from scene.utils.snapshot_utils import sanitize_filename


def blob_key_for_id(blob_id: str, filename: str, content_type: str) -> str:
    """Generate S3 key with proper extension based on content type."""
    sanitize_filename(filename)  # Validate first

    if content_type == "application/octet-stream":
        ext = "bin"
    else:
        ext = content_type.split("/")[-1] if "/" in content_type else "bin"
        if ext in ["jpeg", "jpg"]:
            ext = "jpg"
        elif ext not in ("png", "webp", "gif"):
            ext = "bin"
        else:
            ext = "bin"

    return f"blobs/{blob_id[:2]}/{blob_id}.{ext}"


def snapshot_blob_key(blob_id: str) -> str:
    """Generate S3 key for snapshot JSON blob."""
    return f"snapshots/{blob_id[:2]}/{blob_id}.json"
