import json
import re
import anthropic


_client = anthropic.Anthropic()
_MODEL = "claude-sonnet-4-20250514"

# Conversation history for the query engine so it remembers context
_query_history: list[dict] = []

_SYSTEM_PROMPT = """You are a file organizer assistant. The user will ask natural language questions about their files and ask you to reorganize them.

You have access to a file index (list of file metadata dicts) and an organizational schema.

Classify every query into exactly one of these types:

1. **find** — The user is looking for a specific file or set of files. Search the index and return the path(s) with reasoning.
2. **summarize** — The user wants aggregate information (counts, sizes, types, patterns). Analyze the index metadata and respond conversationally.
3. **bulk** — The user wants to act on a batch of files (e.g., "show me everything I haven't opened in 6 months", "find duplicate files"). Return actions that MOVE matching files to a staging folder for review. Use "Review These/" as the default staging folder, or "Possible Duplicates/" for duplicate detection.
4. **reorganize** — The user wants to restructure, re-sort, or create new subfolder organization for existing files. Return move actions that implement the reorganization they asked for.

Respond with a JSON object inside a ```json code fence:

```json
{
    "type": "find" | "summarize" | "bulk" | "reorganize",
    "answer": "A conversational response to the user explaining what you found or did",
    "actions": []
}
```

For **find** and **summarize**, actions is always an empty list.

For **bulk** and **reorganize**, actions is a list of move operations:
```json
{
    "source": "current/path/to/file.ext",
    "destination": "new/path/to/file.ext"
}
```

CRITICAL RULES:
- NEVER delete files. Only move them.
- For duplicates, keep the original in place and move copies to "Possible Duplicates/".
- Always ground your answers in the actual file index data provided. Do not invent files.
- When the user says "yes" or confirms a suggestion you made earlier, DO IT. Generate the actions to implement what you suggested.
- When the user asks you to reorganize files in a specific way, generate the move actions immediately. Don't just describe what you could do — do it.
- CRITICAL: The "source" field in every action MUST be the EXACT "path" value from the file index. Copy it character-for-character. Never rename, modify, or guess source paths. The source is where the file IS right now. The destination is where you want it to GO."""


def _parse_response(text: str) -> dict:
    """Extract JSON from Claude's response, trying multiple strategies."""
    # Strategy 1: ```json ... ```
    match = re.search(r"```json\s*(.*?)\s*```", text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            pass

    # Strategy 2: ``` ... ```
    match = re.search(r"```\s*(.*?)\s*```", text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            pass

    # Strategy 3: raw text as JSON
    try:
        return json.loads(text.strip())
    except json.JSONDecodeError:
        pass

    # All strategies failed
    return {"type": "error", "answer": text, "actions": []}


def query(question: str, file_index: list[dict], schema: dict) -> dict:
    """Send a natural language question about files to Claude and return a structured response."""
    global _query_history

    context = (
        f"## Organizational Schema\n```json\n{json.dumps(schema, indent=2)}\n```\n\n"
        f"## File Index ({len(file_index)} files)\n```json\n{json.dumps(file_index, indent=2)}\n```\n\n"
        f"## User Question\n{question}"
    )

    _query_history.append({"role": "user", "content": context})

    # Keep only last 10 exchanges to stay within context limits
    if len(_query_history) > 20:
        _query_history = _query_history[-20:]

    response = _client.messages.create(
        model=_MODEL,
        max_tokens=2048,
        system=_SYSTEM_PROMPT,
        messages=_query_history,
    )

    raw_text = response.content[0].text
    _query_history.append({"role": "assistant", "content": raw_text})

    result = _parse_response(raw_text)

    # Ensure required keys exist
    result.setdefault("type", "error")
    result.setdefault("answer", "")
    result.setdefault("actions", [])

    return result


def reset_history():
    """Clear query conversation history."""
    global _query_history
    _query_history = []
