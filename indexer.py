"""File indexer module — walks a directory and returns metadata for each file."""

import os
import mimetypes


def _human_size(size_bytes: int) -> str:
    """Convert bytes to a human-readable string (B, KB, MB, GB)."""
    for unit in ("B", "KB", "MB", "GB"):
        if size_bytes < 1024 or unit == "GB":
            return f"{size_bytes:.1f} {unit}" if unit != "B" else f"{size_bytes} B"
        size_bytes /= 1024


def index_folder(folder_path: str) -> list[dict]:
    """Walk a directory recursively, skip hidden files/dirs, return file metadata."""
    folder_path = os.path.abspath(folder_path)
    results = []

    for dirpath, dirnames, filenames in os.walk(folder_path):
        # Skip hidden directories (in-place so os.walk won't recurse into them)
        dirnames[:] = [d for d in dirnames if not d.startswith(".")]

        for filename in filenames:
            if filename.startswith("."):
                continue

            full_path = os.path.join(dirpath, filename)
            rel_path = os.path.relpath(full_path, folder_path)
            stat = os.stat(full_path)
            ext = os.path.splitext(filename)[1]
            mime_type, _ = mimetypes.guess_type(filename)
            mime_type = mime_type or "application/octet-stream"

            # Content preview for text files
            content_preview = ""
            if mime_type.startswith("text"):
                try:
                    with open(full_path, "r", errors="ignore") as f:
                        words = f.read().split()[:200]
                        content_preview = " ".join(words)
                except Exception:
                    content_preview = ""

            results.append({
                "name": filename,
                "path": rel_path,
                "full_path": full_path,
                "extension": ext,
                "size_bytes": stat.st_size,
                "size_human": _human_size(stat.st_size),
                "last_modified": stat.st_mtime,
                "parent_folder": os.path.basename(dirpath),
                "mime_type": mime_type,
                "content_preview": content_preview,
            })

    return results
