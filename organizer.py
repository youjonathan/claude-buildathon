import json
import re
import anthropic


def generate_plan(schema: dict, file_index: list[dict]) -> list[dict]:
    """Send the schema and file index to Claude to produce a reorganization plan.

    Returns a list of dicts, each with keys:
        source, destination, new_name, confidence, reasoning
    """
    client = anthropic.Anthropic()

    prompt = f"""You are a file organizer. Given the organizational schema and a file index, produce a reorganization plan.

For each file in the file index, decide:
1. Which category from the schema it belongs to
2. What folder and filename it should have
3. Your confidence (0-100) in the placement
4. Brief reasoning

Rules for renaming:
- Rename cryptic filenames (e.g. IMG_4072, a8fk2x, DSC_001) to descriptive names based on available content and metadata.
- Keep filenames that are already clear and descriptive mostly intact.
- Follow the naming conventions defined in the schema.
- Be honest about confidence — if you're unsure, give a lower score.

Schema:
{json.dumps(schema, indent=2)}

File index:
{json.dumps(file_index, indent=2)}

Respond with ONLY a JSON array inside a ```json code fence. Each element must have these keys:
- "source": the original relative path
- "destination": the new relative path including category folder and new filename
- "new_name": just the new filename with extension
- "confidence": integer 0-100
- "reasoning": short explanation of why this file goes here

Example:
```json
[
  {{
    "source": "IMG_4072.jpg",
    "destination": "photos/vacation/beach_sunset.jpg",
    "new_name": "beach_sunset.jpg",
    "confidence": 82,
    "reasoning": "Image metadata indicates beach location, taken during evening hours"
  }}
]
```"""

    message = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=4096,
        messages=[{"role": "user", "content": prompt}],
    )

    response_text = message.content[0].text
    plan = _parse_plan(response_text)
    if not plan:
        print(f"[ORGANIZER] Failed to parse plan. Raw response:\n{response_text[:500]}")
    else:
        print(f"[ORGANIZER] Successfully parsed {len(plan)} items")
    return plan


def _parse_plan(text: str) -> list[dict]:
    """Extract a JSON array from the response, trying multiple strategies."""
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

    # Strategy 3: raw text
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return []
