import json
import re
import anthropic

MODEL = "claude-sonnet-4-20250514"

SYSTEM_PROMPT = """You are a file organization expert. The user has a messy folder and wants help organizing it.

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

Be conversational and friendly. Ask ONE question at a time. Keep it quick — the user is in a hurry."""


def _extract_schema(text: str) -> dict | None:
    """Try to extract a JSON schema from the assistant's response."""
    # Try ```json ... ``` first
    match = re.search(r"```json\s*(.*?)\s*```", text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            pass

    # Try plain ``` ... ```
    match = re.search(r"```\s*(.*?)\s*```", text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            pass

    # Try parsing the whole string
    try:
        return json.loads(text.strip())
    except json.JSONDecodeError:
        return None


def start_conversation(file_index: list[dict]) -> tuple[str, list[dict]]:
    """Send the file index to Claude and get the first question.

    Returns (assistant_message, conversation_history).
    """
    client = anthropic.Anthropic()

    file_summary = json.dumps(file_index[:50], indent=2, default=str)
    user_message = f"Here's my file index:\n\n{file_summary}\n\nHelp me organize these files."

    conversation = [{"role": "user", "content": user_message}]

    response = client.messages.create(
        model=MODEL,
        max_tokens=1024,
        system=SYSTEM_PROMPT,
        messages=conversation,
    )

    assistant_text = response.content[0].text
    conversation.append({"role": "assistant", "content": assistant_text})

    return assistant_text, conversation


def continue_conversation(
    conversation: list[dict], user_message: str
) -> tuple[str, dict | None]:
    """Continue the conversation with the user's response.

    Returns (assistant_message, schema_or_none).
    """
    client = anthropic.Anthropic()

    conversation.append({"role": "user", "content": user_message})

    response = client.messages.create(
        model=MODEL,
        max_tokens=2048,
        system=SYSTEM_PROMPT,
        messages=conversation,
    )

    assistant_text = response.content[0].text
    conversation.append({"role": "assistant", "content": assistant_text})

    schema = _extract_schema(assistant_text)

    return assistant_text, schema
