import json
import re
import anthropic


_client = anthropic.Anthropic()
_MODEL = "claude-sonnet-4-20250514"

_SYSTEM_PROMPT = """You are a file organizer assistant. The user will ask natural language questions about their files.

You have access to a file index (list of file metadata dicts) and an organizational schema.

Classify every query into exactly one of three tiers:

1. **find** — The user is looking for a specific file or set of files. Search the index and return the path(s) with reasoning.
2. **summarize** — The user wants aggregate information (counts, sizes, types, patterns). Analyze the index metadata and respond conversationally.
3. **bulk** — The user wants to act on a batch of files (e.g., "show me everything I haven't opened in 6 months", "find duplicate files"). Return actions that MOVE matching files to a staging folder for review. Use "Review These/" as the default staging folder, or "Possible Duplicates/" for duplicate detection. NEVER delete files.

Respond with a JSON object inside a ```json code fence:

```json
{
    "type": "find" | "summarize" | "bulk",
    "answer": "A conversational response to the user explaining what you found",
    "actions": []
}
```

For **find** and **summarize**, actions is always an empty list.

For **bulk**, actions is a list of move operations:
```json
{
    "source": "original/path/to/file.ext",
    "destination": "Review These/file.ext"
}
```

CRITICAL RULES:
- NEVER suggest deleting files. Only move them to staging folders for manual review.
- For duplicates, keep the original in place and move copies to "Possible Duplicates/".
- Always ground your answers in the actual file index data provided. Do not invent files."""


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
    """Send a natural language question about files to Claude and return a structured response.

    Args:
        question: The user's natural language question.
        file_index: List of dicts with file metadata (paths, sizes, dates, etc.).
        schema: The organizational schema dict describing how files should be organized.

    Returns:
        Dict with keys: type ("find"|"summarize"|"bulk"|"error"), answer (str), actions (list).
    """
    user_message = (
        f"## Organizational Schema\n```json\n{json.dumps(schema, indent=2)}\n```\n\n"
        f"## File Index ({len(file_index)} files)\n```json\n{json.dumps(file_index, indent=2)}\n```\n\n"
        f"## User Question\n{question}"
    )

    response = _client.messages.create(
        model=_MODEL,
        max_tokens=2048,
        system=_SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_message}],
    )

    raw_text = response.content[0].text
    result = _parse_response(raw_text)

    # Ensure required keys exist
    result.setdefault("type", "error")
    result.setdefault("answer", "")
    result.setdefault("actions", [])

    return result
