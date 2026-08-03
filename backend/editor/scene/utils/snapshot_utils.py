import hashlib
import json
import re
from typing import Any, Dict, List, Set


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


def validate_snapshot_structure(snapshot_json):
    if not isinstance(snapshot_json, dict):
        return False, "snapshot_must_be_object"

    required = ["schema_version", "scene_uuid", "objects", "graphs"]
    missing = [k for k in required if k not in snapshot_json]
    if missing:
        return False, f"Missing required top-level key(s): {', '.join(missing)}"

    if snapshot_json["schema_version"] != 1:
        return False, "unsupported_schema_version"

    if (
        not isinstance(snapshot_json["scene_uuid"], str)
        or not snapshot_json["scene_uuid"]
    ):
        return False, "invalid_scene_uuid"

    if not isinstance(snapshot_json["objects"], list):
        return False, "objects_must_be_array"

    if not isinstance(snapshot_json["graphs"], list):
        return False, "graphs_must_be_array"

    for obj in snapshot_json["objects"]:
        if not isinstance(obj, dict):
            return False, "invalid_object_entry"
        for k in ("objectUuid", "name", "graphs"):
            if k not in obj:
                return False, f"missing_object_key:{k}"
        if not isinstance(obj["objectUuid"], str) or not obj["objectUuid"]:
            return False, "invalid_object_uuid"
        if not isinstance(obj["graphs"], dict):
            return False, "invalid_object_graphs"

    for graph in snapshot_json["graphs"]:
        if not isinstance(graph, dict):
            return False, "invalid_graph_entry"
        for k in ("graphUuid", "objectUuid", "domain", "nodes", "connections"):
            if k not in graph:
                return False, f"missing_graph_key:{k}"
        if not isinstance(graph["graphUuid"], str) or not graph["graphUuid"]:
            return False, "invalid_graph_uuid"
        if not isinstance(graph["objectUuid"], str) or not graph["objectUuid"]:
            return False, "invalid_graph_object_uuid"
        if not isinstance(graph["domain"], str) or not graph["domain"]:
            return False, "invalid_graph_domain"
        if not isinstance(graph["nodes"], list):
            return False, "graph_nodes_must_be_array"
        if not isinstance(graph["connections"], list):
            return False, "graph_connections_must_be_array"

    return True, None
