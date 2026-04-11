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


# --- New question-based schema flow ---

QUESTION_PROMPT = """You are a file organization expert. The user has a messy folder. You've been given their file index (names, types, sizes, dates, content previews).

Your task: generate 3-5 yes/no questions that will help you understand how they want their files organized. Each question should start with "Should we" or similar phrasing that works with yes/no answers.

Good questions probe for:
- Whether work and personal files should be separated
- Whether to organize by project vs. by file type
- Whether to create date-based subfolders
- Whether to rename cryptic filenames to descriptive ones
- Whether to keep a flat structure or use nested folders

Respond with ONLY a JSON array of question strings, inside a ```json code fence:
```json
["Should we separate your work and personal files?", "Should we organize by project name rather than file type?", ...]
```"""

SCHEMA_FROM_ANSWERS_PROMPT = """You are a file organization expert. The user has a messy folder. You've been given:
1. Their file index (names, types, sizes, dates, content previews)
2. A set of yes/no questions and the user's answers

Based on the file index and the user's answers, produce a JSON organization schema. Respond with ONLY a JSON block in this exact format:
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

Make the schema reflect the user's preferences as expressed through their yes/no answers. Be practical and create categories that match the actual files in the index."""


def generate_questions(file_index: list[dict]) -> list[str]:
    """Generate 3-5 yes/no questions about file organization based on the file index.

    Returns a list of question strings.
    """
    client = anthropic.Anthropic()

    file_summary = json.dumps(file_index[:50], indent=2, default=str)
    user_message = f"Here's the file index:\n\n{file_summary}\n\nGenerate yes/no organization questions."

    response = client.messages.create(
        model=MODEL,
        max_tokens=1024,
        system=QUESTION_PROMPT,
        messages=[{"role": "user", "content": user_message}],
    )

    text = response.content[0].text

    # Extract JSON array
    match = re.search(r"```json\s*(.*?)\s*```", text, re.DOTALL)
    if match:
        try:
            questions = json.loads(match.group(1))
            if isinstance(questions, list):
                return questions
        except json.JSONDecodeError:
            pass

    # Try plain parse
    try:
        questions = json.loads(text.strip())
        if isinstance(questions, list):
            return questions
    except json.JSONDecodeError:
        pass

    # Fallback: default questions
    return [
        "Should we separate your work and personal files?",
        "Should we organize files by project rather than file type?",
        "Should we rename cryptic filenames to be more descriptive?",
        "Should we create a nested folder structure with subfolders?",
    ]


def build_schema_from_answers(file_index: list[dict], qa_pairs: list[dict]) -> dict:
    """Build an organization schema from the file index and question/answer pairs.

    Args:
        file_index: List of file metadata dicts.
        qa_pairs: List of {"question": str, "answer": "yes"|"no"} dicts.

    Returns the organization schema dict.
    """
    client = anthropic.Anthropic()

    file_summary = json.dumps(file_index[:50], indent=2, default=str)
    qa_text = "\n".join(
        f"Q: {qa['question']}\nA: {qa['answer']}" for qa in qa_pairs
    )

    user_message = (
        f"File index:\n{file_summary}\n\n"
        f"User's answers:\n{qa_text}\n\n"
        f"Build the organization schema based on these files and preferences."
    )

    response = client.messages.create(
        model=MODEL,
        max_tokens=2048,
        system=SCHEMA_FROM_ANSWERS_PROMPT,
        messages=[{"role": "user", "content": user_message}],
    )

    text = response.content[0].text
    schema = _extract_schema(text)

    if schema is None:
        # Return a sensible default if parsing fails
        schema = {
            "categories": [
                {
                    "name": "Documents",
                    "folder": "documents",
                    "description": "Text documents, PDFs, and spreadsheets",
                    "file_types": [".pdf", ".docx", ".xlsx", ".txt"],
                    "keywords": [],
                }
            ],
            "naming_convention": "lowercase_with_underscores",
            "structure": "flat",
            "special_rules": [],
        }

    return schema
