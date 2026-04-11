from dataclasses import dataclass, field

@dataclass
class AppState:
    index: list[dict] = field(default_factory=list)
    schema: dict | None = None
    plan: list[dict] = field(default_factory=list)
    action_log: list[dict] = field(default_factory=list)
    conversation: list[dict] = field(default_factory=list)
    questions: list[str] = field(default_factory=list)
    qa_pairs: list[dict] = field(default_factory=list)
    mode: str = "hands_on"
    confidence_threshold: int = 75
    folder_path: str | None = None

state = AppState()
