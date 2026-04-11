# v2 — Your File System, v2

An AI that learns how you organize and handles the maintenance for you — so your brain is free for real work.

## The Problem

Everyone hits the "storage full" notification eventually. That's when you realize you have 6 copies of the same file, folders full of `IMG_4072.png` and `a8fk2x.pdf`, and no idea what's safe to delete. You've been putting off organizing for years because it takes forever.

## The Solution

**v2** scans your files, asks a few questions to learn how *you* think about organization, then reorganizes everything to match your mental model. Two modes let you choose your level of control:

- **Hands-On:** Approve every action, see the reasoning behind each move
- **Hands-Off:** Set a confidence threshold, let the AI handle the rest

Need to find something later? Just ask in plain English — "Where's my CS152 syllabus?" — and v2 finds it instantly.

**The AI organizes. The human decides what goes away.** v2 never deletes files — it only moves, renames, and stages things for your review.

## How It Works

1. **Drop** your messy folder into v2
2. **Answer** 3-5 quick yes/no questions about how you think about organization
3. **Review** the plan — approve groups of moves or skip them
4. **Query** your newly organized files in natural language

## Tech Stack

- **Backend:** Python, Flask, Anthropic SDK (Claude)
- **Frontend:** Vanilla HTML/CSS/JS
- **No database** — runs entirely locally

## Running

```bash
cd claude-buildathon
pip install -r requirements.txt
export ANTHROPIC_API_KEY="your-key"
python app.py
```

Open http://localhost:8080

## Team

Built at the Claude@Stanford Buildathon (April 2026) by Jonathan You and Hannah Cheng.
