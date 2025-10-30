import hashlib
import json
import re
from typing import Any, Dict, List, Set, Tuple


def canonicalize_json(data: Any) -> bytes:
    """Convert JSON data to canonical form (sorted keys, compact separators)."""
    return json.dumps(data, sort_keys=True, separators=(",", ":")).encode("utf-8")


def compute_sha256_bytes(b: bytes) -> str:
    """Compute SHA256 hash of bytes and return hex string."""
    return hashlib.sha256(b).hexdigest()


def validate_sha256(sha: str) -> bool:
    """Validate SHA256 format: exactly 64 lowercase hex chars."""
    return bool(re.match(r"^[a-f0-9]{64}$", sha.lower()))


def sanitize_filename(filename: str, max_len: int = 255) -> str:
    """Remove path traversal and dangerous chars from filename."""
    # Remove null bytes
    filename = filename.replace("\x00", "")
    # Reject path traversal
    if ".." in filename or "/" in filename or "\\" in filename:
        raise ValueError("Filename contains path traversal characters")
    # Limit length
    return filename[:max_len]


def extract_blob_placeholders(data: Any, visited: Set[int] = None) -> List[str]:
    """Recursively extract all __blobPlaceholder values (SHA hashes) from nested data."""
    if visited is None:
        visited = set()

    placeholders = []

    if isinstance(data, dict):
        obj_id = id(data)
        if obj_id in visited:
            return placeholders
        visited.add(obj_id)

        if "__blobPlaceholder" in data:
            sha = data["__blobPlaceholder"]
            if isinstance(sha, str) and validate_sha256(sha):
                placeholders.append(sha.lower())

        for value in data.values():
            placeholders.extend(extract_blob_placeholders(value, visited))

    elif isinstance(data, list):
        obj_id = id(data)
        if obj_id in visited:
            return placeholders
        visited.add(obj_id)

        for item in data:
            placeholders.extend(extract_blob_placeholders(item, visited))

    return list(set(placeholders))


def resolve_blob_placeholders(
    data: Any, sha_to_blob_id: Dict[str, str], visited: Set[int] = None
) -> Any:
    """Recursively replace __blobPlaceholder entries with {blob: blob_id}."""
    if visited is None:
        visited = set()

    if isinstance(data, dict):
        obj_id = id(data)
        if obj_id in visited:
            return data
        visited.add(obj_id)

        if "__blobPlaceholder" in data:
            sha = data["__blobPlaceholder"]
            if sha.lower() in sha_to_blob_id:
                blob_id = sha_to_blob_id[sha.lower()]
                return {"blob": blob_id}

        for key, value in list(data.items()):
            data[key] = resolve_blob_placeholders(value, sha_to_blob_id, visited)

    elif isinstance(data, list):
        obj_id = id(data)
        if obj_id in visited:
            return data
        visited.add(obj_id)

        for i in range(len(data)):
            data[i] = resolve_blob_placeholders(data[i], sha_to_blob_id, visited)

    return data


def validate_snapshot_structure(data: Any) -> Tuple[bool, str]:
    """Validate that snapshot has expected structure."""
    if not isinstance(data, dict):
        return False, "Snapshot must be a JSON object"

    required_top_level = ["object", "geometries", "materials", "textures", "images"]
    for key in required_top_level:
        if key not in data:
            return False, f"Missing required top-level key: {key}"

    return True, ""
