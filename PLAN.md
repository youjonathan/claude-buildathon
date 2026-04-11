# Buildathon Implementation Plan

**Goal:** Build a local web app where users drop in a messy folder, an AI learns their organizational preferences via conversation, organizes their files in two modes (hands-on/hands-off), and answers natural language queries about their file system.

**Architecture:** Schema-first — a Python backend (Flask) handles file indexing, Claude API calls for schema building/organizing/querying, and file execution. A lightweight HTML/CSS/JS frontend handles the UI. The schema JSON is the single source of truth powering organization, maintenance, and queries.

**Tech Stack:** Python 3, Flask, Anthropic SDK, watchdog, vanilla HTML/CSS/JS

---

## Execution Strategy

**Wave 1 (sequential):** Build the scaffold — `state.py`, `app.py` with ALL routes pre-stubbed, `requirements.txt`. This must complete before anything else.

**Wave 2 (6 parallel agents):** Each agent creates exactly ONE file. They do NOT touch `app.py` — all routes are already stubbed. Agents:
- Agent A: `indexer.py`
- Agent B: `schema_builder.py`
- Agent C: `organizer.py`
- Agent D: `executor.py`
- Agent E: `query_engine.py`
- Agent F: `static/index.html` + `static/style.css` + `static/app.js`

**Wave 3 (sequential):** Maintainer (stretch), demo folder, integration testing.

---

## Wave 1: Scaffold

### Task 1: Project scaffold with all routes pre-stubbed

Create these files in the repo root:

**`requirements.txt`**

```
flask
anthropic
watchdog
```

**`state.py`**

```python
from dataclasses import dataclass, field

@dataclass
class AppState:
    index: list[dict] = field(default_factory=list)
    schema: dict | None = None
    plan: list[dict] = field(default_factory=list)
    action_log: list[dict] = field(default_factory=list)
    conversation: list[dict] = field(default_factory=list)
    mode: str = "hands_on"
    confidence_threshold: int = 75
    folder_path: str | None = None

state = AppState()
```

**`app.py`**

```python
import os
from flask import Flask, request, jsonify, send_from_directory
from state import state
from indexer import index_folder
from schema_builder import start_conversation, continue_conversation
from organizer import generate_plan
from executor import execute_action, execute_hands_off, undo_last
from query_engine import query

app = Flask(__name__, static_folder="static", static_url_path="")


@app.route("/")
def serve_index():
    return send_from_directory("static", "index.html")


@app.route("/api/state")
def get_state():
    return jsonify({
        "mode": state.mode,
        "threshold": state.confidence_threshold,
        "has_schema": state.schema is not None,
        "file_count": len(state.index),
        "action_count": len(state.action_log),
    })


@app.route("/api/index", methods=["POST"])
def index_files():
    data = request.json
    folder_path = data.get("folder_path")
    if not folder_path or not os.path.isdir(folder_path):
        return jsonify({"error": "Invalid folder path"}), 400
    state.folder_path = folder_path
    state.index = index_folder(folder_path)
    return jsonify({"file_count": len(state.index), "files": state.index})


@app.route("/api/schema/start", methods=["POST"])
def start_schema():
    if not state.index:
        return jsonify({"error": "Index files first"}), 400
    response_text, conversation = start_conversation(state.index)
    state.conversation = conversation
    return jsonify({"message": response_text, "schema": None})


@app.route("/api/schema/chat", methods=["POST"])
def schema_chat():
    data = request.json
    user_message = data.get("message", "")
    response_text, schema = continue_conversation(state.conversation, user_message)
    if schema:
        state.schema = schema
    return jsonify({"message": response_text, "schema": schema})


@app.route("/api/organize", methods=["POST"])
def organize():
    if not state.schema:
        return jsonify({"error": "Build schema first"}), 400
    if not state.index:
        return jsonify({"error": "Index files first"}), 400
    state.plan = generate_plan(state.schema, state.index)
    return jsonify({"plan": state.plan, "count": len(state.plan)})


@app.route("/api/mode", methods=["POST"])
def set_mode():
    data = request.json
    state.mode = data.get("mode", "hands_on")
    state.confidence_threshold = data.get("threshold", 75)
    return jsonify({"mode": state.mode, "threshold": state.confidence_threshold})


@app.route("/api/execute/single", methods=["POST"])
def execute_single():
    data = request.json
    action_index = data.get("index", 0)
    if action_index >= len(state.plan):
        return jsonify({"error": "No more actions"}), 400
    action = state.plan[action_index]
    result = execute_action(action, state.folder_path)
    return jsonify(result)


@app.route("/api/execute/auto", methods=["POST"])
def execute_auto():
    result = execute_hands_off(state.plan, state.folder_path, state.confidence_threshold)
    return jsonify(result)


@app.route("/api/undo", methods=["POST"])
def undo():
    result = undo_last()
    return jsonify(result)


@app.route("/api/query", methods=["POST"])
def handle_query():
    data = request.json
    question = data.get("question", "")
    if not state.schema or not state.index:
        return jsonify({"error": "Index and schema required first"}), 400
    result = query(question, state.index, state.schema)
    if result.get("actions"):
        executed = []
        for action in result["actions"]:
            res = execute_action(action, state.folder_path)
            executed.append(res)
        result["executed"] = executed
    return jsonify(result)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
```

After creating these files, run `pip install -r requirements.txt`.

---

## Wave 2: Parallel Module Tasks

Each task below is assigned to one subagent. Each agent creates ONLY the file(s) listed. Do NOT modify `app.py` or `state.py` — they already exist with all routes and imports.

---

### Task 2A: Indexer

**Create:** `indexer.py`

**Contract:** `app.py` imports `index_folder` from this module and calls it as:
```python
from indexer import index_folder
files = index_folder(folder_path)  # returns list[dict]
```

**What it does:**
- `index_folder(folder_path: str) -> list[dict]` — walks a directory recursively, skips hidden files/dirs, returns a list of dicts with this shape:

```python
{
    "name": "IMG_4072.png",           # original filename
    "path": "IMG_4072.png",           # relative path from folder root
    "full_path": "/abs/path/IMG_4072.png",
    "extension": ".png",
    "size_bytes": 245000,
    "size_human": "239.3 KB",
    "last_modified": 1712345678.0,    # os.stat st_mtime
    "parent_folder": "demo_folder",
    "mime_type": "image/png",
    "content_preview": ""             # first 200 words for text files, empty otherwise
}
```

**Implementation details:**
- Use `os.walk` to traverse, `os.stat` for metadata, `mimetypes.guess_type` for MIME types
- For files where `mime_type` starts with `"text"`, read the first 200 words as `content_preview`
- Include a helper `_human_size(size_bytes: int) -> str` that converts bytes to human-readable (B, KB, MB, GB)
- Wrap text file reading in try/except — use `errors="ignore"` on open

**Verify:** Run `python -c "from indexer import index_folder; import json; print(json.dumps(index_folder('.'), indent=2))"` and confirm you get a JSON array of file metadata.

---

### Task 2B: Schema Builder

**Create:** `schema_builder.py`

**Contract:** `app.py` imports two functions:
```python
from schema_builder import start_conversation, continue_conversation

# Start: returns (assistant_message: str, conversation_history: list[dict])
text, history = start_conversation(file_index)

# Continue: returns (assistant_message: str, schema_or_none: dict | None)
text, schema = continue_conversation(conversation_history, user_message)
```

**What it does:**
- `start_conversation(file_index: list[dict]) -> tuple[str, list[dict]]` — sends the file index to Claude with a system prompt, returns Claude's first question and the conversation history
- `continue_conversation(conversation: list[dict], user_message: str) -> tuple[str, dict | None]` — appends the user's message, gets Claude's response, checks if the response contains a JSON schema. Returns the response text and the schema (or None if Claude is still asking questions)

**System prompt for Claude:**
```
You are a file organization expert. The user has a messy folder and wants help organizing it.

You have their file index (names, types, sizes, dates, content previews). Your job:
1. Ask 2-3 targeted questions to understand HOW THEY think about organizing. Examples:
   - "Do you think of these by project or by type?"
   - "These look work-related and personal — do you want those separate?"
   - "How do you feel about deep folder nesting vs. flat structure?"
2. After enough answers, produce a JSON organization schema.

When you have enough info to build the schema, respond with ONLY a JSON block in this exact format:
```json
{
  "categories": [
    {
      "name": "Category Name",
      "folder": "folder_name",
      "description": "What goes here",
      "file_types": [".pdf", ".docx"],
      "keywords": ["keyword1", "keyword2"]
    }
  ],
  "naming_convention": "description of how to rename files",
  "structure": "flat or nested",
  "special_rules": ["any special rules"]
}
```

Be conversational and friendly. Ask ONE question at a time. Keep it quick — the user is in a hurry.
```

**Implementation details:**
- Use `anthropic.Anthropic()` client, model `"claude-sonnet-4-20250514"`, max_tokens 1024 for start, 2048 for continue
- Cap the file index to first 50 entries in `start_conversation` to stay within context (serialize with `json.dumps(file_index[:50], indent=2, default=str)`)
- `_extract_schema(text: str) -> dict | None` helper: try to parse JSON from markdown code fences (`\`\`\`json ... \`\`\``), falling back to plain `\`\`\` ... \`\`\``, falling back to parsing the whole string. Return None if all fail.

**Verify:** Run `python -c "from schema_builder import start_conversation; text, hist = start_conversation([{'name': 'test.pdf', 'extension': '.pdf', 'size_human': '1.2 MB'}]); print(text)"` and confirm Claude asks a question.

---

### Task 2C: Organizer

**Create:** `organizer.py`

**Contract:** `app.py` imports:
```python
from organizer import generate_plan
plan = generate_plan(schema, file_index)  # returns list[dict]
```

**What it does:**
- `generate_plan(schema: dict, file_index: list[dict]) -> list[dict]` — sends the schema and file index to Claude, asks it to produce a reorganization plan. Returns a list of dicts:

```python
{
    "source": "original/relative/path.ext",
    "destination": "category_folder/new_name.ext",
    "new_name": "descriptive_name.ext",
    "confidence": 85,          # 0-100, Claude self-assessed
    "reasoning": "Short explanation of why this file goes here"
}
```

**Prompt for Claude:**
Tell Claude: given the schema and file index, for each file decide which category it belongs to, what folder and name it should have, its confidence (0-100), and brief reasoning. It must rename cryptic filenames (IMG_4072, a8fk2x) to descriptive names based on content/metadata. Keep clear filenames mostly intact. Use the schema's naming conventions. Be honest about confidence.

**Implementation details:**
- Use `anthropic.Anthropic()` client, model `"claude-sonnet-4-20250514"`, max_tokens 4096
- Response should be a JSON array inside a code fence. Parse with same fence-extraction logic as schema_builder.
- If parsing fails, return empty list `[]`

**Verify:** Create a small test schema and file index, call `generate_plan`, confirm you get back a list of move operations with confidence scores.

---

### Task 2D: Executor

**Create:** `executor.py`

**Contract:** `app.py` imports:
```python
from executor import execute_action, execute_hands_off, undo_last
```

**What it does:**

`execute_action(action: dict, base_folder: str) -> dict` — executes a single file move/rename.
- `action` has keys: `source`, `destination` (both relative to `base_folder`)
- Joins paths with `base_folder`, creates destination directories with `os.makedirs(exist_ok=True)`, moves file with `shutil.move`
- Appends to `state.action_log` on success
- Returns `{"status": "completed", "source": ..., "destination": ..., "original_full_path": ..., "new_full_path": ...}` on success
- Returns `{"status": "error", "action": action, "error": "Source file not found"}` if source doesn't exist

`execute_hands_off(plan: list[dict], base_folder: str, threshold: int) -> dict` — iterates the plan. Actions with `confidence >= threshold` get executed via `execute_action`. Others go into a `needs_review` list. Returns `{"auto_executed": [...], "needs_review": [...]}`.

`undo_last() -> dict` — pops the last entry from `state.action_log`, reverses the move. Returns `{"status": "undone", "action": last}` on success, `{"error": "Nothing to undo"}` if log is empty.

**Implementation details:**
- Import `from state import state` to access and append to `state.action_log`
- Use `os` and `shutil` — no other dependencies
- NEVER delete files. Only move and rename.

**Verify:** Create a temp folder with a test file, call `execute_action` to move it, confirm it moved. Call `undo_last`, confirm it moved back.

---

### Task 2E: Query Engine

**Create:** `query_engine.py`

**Contract:** `app.py` imports:
```python
from query_engine import query
result = query(question, file_index, schema)  # returns dict
```

**What it does:**
- `query(question: str, file_index: list[dict], schema: dict) -> dict` — sends a natural language question to Claude along with the schema and file index. Returns:

```python
{
    "type": "find" | "summarize" | "bulk",
    "answer": "Conversational response to the user",
    "actions": []  # empty for find/summarize; for bulk: list of {"source": "path", "destination": "Review These/filename"}
}
```

**Three query tiers:**
1. **Find** — "Where's that PDF from last week?" → search the index, return path + reasoning
2. **Summarize** — "How much space are my class files taking up?" → aggregate index metadata, respond conversationally
3. **Bulk** — "Show me everything I haven't opened in 6 months" → return actions that move matching files to `Review These/` folder. "Find all duplicate files" → move dupes to `Possible Duplicates/`, keep originals

**Critical rule:** The system NEVER deletes files. Bulk operations move files to staging folders for the user to review manually.

**Implementation details:**
- Use `anthropic.Anthropic()` client, model `"claude-sonnet-4-20250514"`, max_tokens 2048
- Tell Claude the query type taxonomy and have it classify + respond in one call
- Parse JSON response from code fences, same pattern as other modules
- If parsing fails, return `{"type": "error", "answer": raw_text, "actions": []}`

**Verify:** With a test schema and index, call `query("How many files do I have?", index, schema)` and confirm a summarize-type response.

---

### Task 2F: Frontend

**Create:** `static/index.html`, `static/style.css`, `static/app.js`

**These files are served by Flask** — `app.py` already serves `static/index.html` at `/` and all static files from the `static/` directory.

**API routes the frontend calls** (all exist in `app.py`):

| Method | Route | Request Body | Response |
|---|---|---|---|
| POST | `/api/index` | `{"folder_path": "/abs/path"}` | `{"file_count": N, "files": [...]}` |
| POST | `/api/schema/start` | (none) | `{"message": "...", "schema": null}` |
| POST | `/api/schema/chat` | `{"message": "user text"}` | `{"message": "...", "schema": null or {...}}` |
| POST | `/api/organize` | (none) | `{"plan": [...], "count": N}` |
| POST | `/api/mode` | `{"mode": "hands_on"|"hands_off", "threshold": 75}` | `{"mode": "...", "threshold": N}` |
| POST | `/api/execute/single` | `{"index": 0}` | `{"status": "completed"|"error", ...}` |
| POST | `/api/execute/auto` | (none) | `{"auto_executed": [...], "needs_review": [...]}` |
| POST | `/api/undo` | (none) | `{"status": "undone"|"error", ...}` |
| POST | `/api/query` | `{"question": "..."}` | `{"type": "find"|"summarize"|"bulk", "answer": "...", "actions": [...]}` |

**UI flow (4 steps, shown one at a time):**

1. **Drop folder** — text input for folder path + "Scan" button. Shows file count on success. Auto-advances to step 2.
2. **Conversation** — chat interface. Shows Claude's questions, user types answers. When schema is returned, auto-advances to step 3.
3. **Organization plan** — list of planned actions. Each shows source → destination, confidence score (color-coded: green ≥80, yellow ≥60, red <60), reasoning, and approve/reject buttons (for hands-on mode). "Organize!" button executes based on current mode.
4. **Results + Query** — shows what was done. Query input for natural language questions about the file system. Shows answers and any bulk actions taken.

**Mode toggle** — always visible in header. Two buttons: "Hands-On" (default, active) and "Hands-Off". When hands-off is selected, show a confidence threshold slider (50-100, default 75) with the current value displayed.

**Implementation details:**
- Vanilla JS — no frameworks, no build step
- Use `fetch()` for all API calls
- `showStep(stepId)` function toggles which step section is visible
- Style: clean, minimal, Apple-system-font. White cards on light gray background. This is a functional skeleton — a designer will restyle it later.
- Plan items: flexbox row with source→destination on left, confidence badge + approve/reject buttons on right
- Approved items: fade opacity, replace buttons with "Done" text
- Rejected items: fade more, replace buttons with "Skipped" text
- In hands-off mode, the "Organize!" button calls `/api/execute/auto`. If there are `needs_review` items, re-render the plan with just those items for manual review.
- In hands-on mode, the "Organize!" button shows an alert telling the user to use the approve/reject buttons.

**Verify:** Open http://localhost:5000 in a browser. Confirm all 4 steps render, mode toggle works, and API calls fire correctly (check browser console for errors).

---

## Wave 3: Integration + Demo

### Task 3A: Maintainer (stretch — cut first if behind)

**Create:** `maintainer.py`

**Contract:** `app.py` will import `start_watching, stop_watching` (add these imports and two routes to `app.py` when this task is done — this is the ONE exception where you modify `app.py`).

**What it does:**
- Uses `watchdog` to monitor the target folder for new files
- When a new file is detected, re-indexes the folder, asks Claude where the new file should go based on the existing schema
- Appends the decision to `state.plan` for the frontend to pick up
- Respects the current mode — in hands-off mode with high confidence, could auto-execute

**Routes to add to `app.py`:**
```python
from maintainer import start_watching, stop_watching

@app.route("/api/watch/start", methods=["POST"])
def start_watch():
    start_watching()
    return jsonify({"status": "watching"})

@app.route("/api/watch/stop", methods=["POST"])
def stop_watch():
    stop_watching()
    return jsonify({"status": "stopped"})
```

---

### Task 3B: Demo Folder

**Create:** `demo_folder/` with ~30 realistic messy files

Create files with realistic names that a college student would have. Mix of:
- Cryptic camera names: `IMG_4072.png`, `IMG_4073.png`, `IMG_4074.png`, `IMG_4075.png`, `DSC00234.jpg`
- Random downloads: `a8fk2x.pdf`, `download.pdf`, `random_download.zip`
- Lazy naming: `document (3).pdf`, `Untitled.docx`, `Untitled 2.docx`
- School files: `homework4.py`, `econ_reading_week5.pdf`, `syllabus_cs152.pdf`, `midterm_study_guide.pdf`, `essay_rough_draft.docx`
- Screenshots: `Screenshot 2026-03-15 at 10.44.13 AM.png`, `Screen Recording 2026-04-01.mov`
- Personal: `resume_v3_FINAL_final.pdf`, `cover_letter_anthropic.pdf`, `photo_beach.jpg`, `song_idea_recording.m4a`
- Finance: `budgetfinal.xlsx`, `receipt_amazon_0392.pdf`, `tax_2025_w2.pdf`
- Misc: `notes_meeting_apr9.txt`, `club_meeting_notes.txt`, `old_project_backup.zip`, `presentation_draft.pptx`, `config_backup.json`

Add real content to text files so the indexer has something to preview:
- `notes_meeting_apr9.txt`: "Meeting notes from CS152 section. Discussed alignment techniques and RLHF. Action items: read Christiano et al. paper by Friday."
- `club_meeting_notes.txt`: "Club meeting agenda: budget review, spring event planning, new member onboarding. Treasurer reported $2,400 in account."
- `homework4.py`: "# Homework 4\ndef gradient_descent(f, x0, lr=0.01):\n    pass  # TODO: implement"

---

### Task 3C: Integration Test

Run through the full flow manually:
1. Start server: `python app.py`
2. Open http://localhost:5000
3. Paste demo_folder path → verify indexing works
4. Answer schema builder questions → verify schema JSON is produced
5. Review organization plan → verify confidence scores and reasoning
6. Test hands-on mode (approve/reject a few files) → verify files move on disk
7. Test hands-off mode → verify auto-execution and review queue
8. Test all three query types → verify responses
9. Test undo → verify file moves back

Fix any bugs found during integration.
