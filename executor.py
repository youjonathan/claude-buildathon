import os
import shutil

from state import state


def _safe_resolve(base_folder: str, relative_path: str) -> str | None:
    """Resolve a relative path within base_folder. Returns None if it escapes."""
    resolved = os.path.realpath(os.path.join(base_folder, relative_path))
    base = os.path.realpath(base_folder)
    if resolved == base or resolved.startswith(base + os.sep):
        return resolved
    return None


def _cleanup_empty_dirs(dir_path: str, base_folder: str):
    """Walk up from dir_path, removing empty directories until we hit base_folder."""
    while dir_path and dir_path != base_folder and os.path.isdir(dir_path):
        if not os.listdir(dir_path):
            os.rmdir(dir_path)
            dir_path = os.path.dirname(dir_path)
        else:
            break


def execute_action(action: dict, base_folder: str) -> dict:
    source = _safe_resolve(base_folder, action["source"])
    destination = _safe_resolve(base_folder, action["destination"])

    if not source or not destination:
        return {"status": "error", "action": action, "error": "Path traversal blocked"}

    if not os.path.exists(source):
        return {"status": "error", "action": action, "error": "Source file not found"}

    os.makedirs(os.path.dirname(destination), exist_ok=True)
    shutil.move(source, destination)

    # Clean up empty parent directories left behind
    _cleanup_empty_dirs(os.path.dirname(source), os.path.realpath(base_folder))

    result = {
        "status": "completed",
        "source": action["source"],
        "destination": action["destination"],
        "original_full_path": source,
        "new_full_path": destination,
    }
    state.action_log.append(result)
    return result


def execute_hands_off(plan: list[dict], base_folder: str, threshold: int) -> dict:
    auto_executed = []
    needs_review = []

    for action in plan:
        if action.get("confidence", 0) >= threshold:
            result = execute_action(action, base_folder)
            auto_executed.append(result)
        else:
            needs_review.append(action)

    return {"auto_executed": auto_executed, "needs_review": needs_review}


def undo_last() -> dict:
    if not state.action_log:
        return {"error": "Nothing to undo"}

    last = state.action_log.pop()
    try:
        shutil.move(last["new_full_path"], last["original_full_path"])
    except FileNotFoundError:
        return {"error": f"Cannot undo: file no longer exists at {last['new_full_path']}"}
    return {"status": "undone", "action": last}
