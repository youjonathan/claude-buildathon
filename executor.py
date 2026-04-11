import os
import shutil

from state import state


def execute_action(action: dict, base_folder: str) -> dict:
    source = os.path.join(base_folder, action["source"])
    destination = os.path.join(base_folder, action["destination"])

    if not os.path.exists(source):
        return {"status": "error", "action": action, "error": "Source file not found"}

    os.makedirs(os.path.dirname(destination), exist_ok=True)
    shutil.move(source, destination)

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
    shutil.move(last["new_full_path"], last["original_full_path"])
    return {"status": "undone", "action": last}
