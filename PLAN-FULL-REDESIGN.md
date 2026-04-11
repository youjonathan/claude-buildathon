# Full Redesign Plan — `full-redesign` branch

## Overview

Implement Hannah's final Canva mockup across 4 parallel agent tasks. The redesign changes both visual design (blue gradient, frosted glass, glowing text) AND the UX flow (structured yes/no questions instead of free-form chat, grouped plan review, results dashboard, query with drag & drop for more files).

### Screens (from final PNGs 3-11):
1. **Drop Zone (5.png):** v2 logo centered with glow, frosted card with upload icon, "Drag & Drop here or Select File"
2. **Scanning (6.png):** v2 logo, "scanning..." glowing text, light blue progress bar, stats like "32 duplicates found"
3. **Schema Questions (7.png, 8.png):** "Should we..." glowing header, "1 of 5" counter, frosted card with question text, dark navy "Yes" and lighter "No" pill buttons
4. **Plan Review (9.png):** Split panel. Left: "Your Files" with file name chips. Right: "Plan Review" header, "2 of 7" counter, action card with "Move Files to 'CS146'?" + description + "Approve" (dark) and "Skip for Now" (lighter) pill buttons
5. **Results (10.png) — NEW:** "Results" header, progress/completion bar with percentage (e.g. "65%"), bullet stats: "You saved 17% of storage", "Files are organized into 5 folders", "57 duplicate files identified"
6. **Query (11.png) — CHANGED:** Split panel. Left: "Organise More Files" with drag & drop zone (NOT a file tree). Right: "Ask Me a Question" glowing header, query input with example "Show me everything I haven't opened in 6 months", circle send button

### Key differences from earlier draft:
- Plan Review buttons are "Approve" and "Skip for Now" (not "Reject")
- NEW Results screen with stats dashboard between Plan Review and Query
- Query left panel is a drag & drop zone for adding more files, NOT a file tree

**Branch:** `full-redesign`

**Files modified:**
- `static/style.css` — complete rewrite (Agent 1)
- `static/index.html` — complete rewrite (Agent 2)
- `static/app.js` — complete rewrite (Agent 3)
- `schema_builder.py` — add new functions (Agent 4)
- `app.py` — add new routes (Agent 4)
- `state.py` — add questions field (Agent 4)

---

## Agent 1: CSS (`static/style.css`)

**Goal:** Complete rewrite of `static/style.css` to match Hannah's design system.

**Dependencies:** None. Can run in parallel.

**Instructions:** Overwrite `static/style.css` with the following content exactly:

```css
/* ============================================================
   v2 — Full Redesign (Hannah's Canva Mockup)
   Design tokens: blue gradient bg, frosted glass cards,
   glowing text, dark navy pill buttons, yellow progress bar
   ============================================================ */

/* ----- Reset & Base ----- */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: "Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont,
    "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  min-height: 100vh;
  color: #ffffff;
  line-height: 1.6;
  overflow-x: hidden;

  /* Full-page blue gradient with radial light spots */
  background: #0a1628;
  background-image:
    radial-gradient(ellipse 80% 60% at 50% 0%, rgba(37, 99, 235, 0.45) 0%, transparent 70%),
    radial-gradient(ellipse 60% 50% at 80% 20%, rgba(6, 182, 212, 0.3) 0%, transparent 60%),
    radial-gradient(ellipse 50% 40% at 20% 80%, rgba(37, 99, 235, 0.2) 0%, transparent 60%),
    linear-gradient(180deg, #0a1628 0%, #112240 40%, #0a1628 100%);
}

/* ----- Logo ----- */
.logo {
  text-align: center;
  padding-top: 2.5rem;
  padding-bottom: 1rem;
  user-select: none;
}

.logo h1 {
  font-size: 2.5rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #ffffff;
  text-shadow:
    0 0 20px rgba(255, 255, 255, 0.6),
    0 0 40px rgba(255, 255, 255, 0.3),
    0 0 80px rgba(255, 255, 255, 0.15);
}

.logo-small {
  position: fixed;
  top: 1.25rem;
  left: 1.5rem;
  z-index: 200;
}

.logo-small h1 {
  font-size: 1.5rem;
  font-weight: 800;
  color: #ffffff;
  text-shadow:
    0 0 14px rgba(255, 255, 255, 0.5),
    0 0 30px rgba(255, 255, 255, 0.2);
}

/* ----- Screen layout ----- */
.screen {
  display: none;
  min-height: 100vh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.screen.active {
  display: flex;
}

/* Screens 4 & 5 use split layout, override justify */
.screen.split-layout {
  flex-direction: row;
  align-items: stretch;
  justify-content: stretch;
  padding: 5rem 2rem 2rem;
  gap: 1.5rem;
}

/* ----- Frosted glass card ----- */
.glass-card {
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 20px;
  padding: 2.5rem;
  color: #1e293b;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
  max-width: 520px;
  width: 100%;
}

/* ----- Glowing section headers ----- */
.glow-header {
  font-size: 1.75rem;
  font-weight: 700;
  color: #ffffff;
  text-align: center;
  margin-bottom: 1.5rem;
  text-shadow:
    0 0 10px rgba(255, 255, 255, 0.7),
    0 0 30px rgba(255, 255, 255, 0.4),
    0 0 60px rgba(255, 255, 255, 0.2);
}

/* ----- Pill buttons ----- */
.btn-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.75rem 2rem;
  border: none;
  border-radius: 999px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.15s, background 0.15s;
  letter-spacing: 0.01em;
}

.btn-pill:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
}

.btn-pill:active {
  transform: translateY(0);
}

.btn-pill:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
}

.btn-primary {
  background: #1e293b;
  color: #ffffff;
}

.btn-primary:hover {
  background: #334155;
}

.btn-secondary {
  background: rgba(30, 41, 59, 0.15);
  color: #1e293b;
  border: 1px solid rgba(30, 41, 59, 0.25);
}

.btn-secondary:hover {
  background: rgba(30, 41, 59, 0.25);
}

/* ===========================
   Screen 1: Drop Zone
   =========================== */
#screen-drop .glass-card {
  text-align: center;
  max-width: 560px;
  padding: 3rem 2.5rem;
}

.drop-zone-icon {
  width: 80px;
  height: 80px;
  margin: 0 auto 1.25rem;
  opacity: 0.45;
}

.drop-zone-icon svg {
  width: 100%;
  height: 100%;
}

.drop-zone-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 0.25rem;
}

.drop-zone-divider {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin: 1.25rem 0;
  color: #94a3b8;
  font-size: 0.9rem;
}

.drop-zone-divider::before,
.drop-zone-divider::after {
  content: "";
  flex: 1;
  height: 1px;
  background: #cbd5e1;
}

.folder-input {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  font-size: 0.95rem;
  color: #1e293b;
  background: rgba(255, 255, 255, 0.7);
  outline: none;
  margin-bottom: 1rem;
  transition: border-color 0.2s, box-shadow 0.2s;
  text-align: center;
}

.folder-input:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.folder-input::placeholder {
  color: #94a3b8;
}

/* ===========================
   Screen 2: Scanning
   =========================== */
#screen-scanning {
  gap: 1.5rem;
}

.scanning-text {
  font-size: 2rem;
  font-weight: 700;
  color: #ffffff;
  text-shadow:
    0 0 10px rgba(255, 255, 255, 0.7),
    0 0 30px rgba(255, 255, 255, 0.4),
    0 0 60px rgba(255, 255, 255, 0.2);
}

/* Yellow progress bar */
.progress-bar-track {
  width: 360px;
  max-width: 80vw;
  height: 14px;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 999px;
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  width: 0%;
  background: #facc15;
  border-radius: 999px;
  transition: width 0.3s ease;
  box-shadow: 0 0 12px rgba(250, 204, 21, 0.5);
}

.scanning-stats {
  font-size: 1rem;
  color: rgba(255, 255, 255, 0.7);
  min-height: 1.5em;
}

/* ===========================
   Screen 3: Schema Questions
   =========================== */
#screen-questions {
  gap: 1rem;
}

.question-counter {
  position: absolute;
  top: 1.5rem;
  right: 2rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.6);
}

.question-wrapper {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.25rem;
  width: 100%;
  max-width: 560px;
}

.question-card {
  width: 100%;
}

.question-card .glass-card {
  max-width: 100%;
  text-align: center;
}

.question-text {
  font-size: 1.15rem;
  font-weight: 500;
  color: #1e293b;
  line-height: 1.6;
  margin-bottom: 2rem;
}

.question-buttons {
  display: flex;
  gap: 1rem;
  justify-content: center;
}

.question-buttons .btn-pill {
  min-width: 120px;
  padding: 0.75rem 2.5rem;
  font-size: 1.05rem;
}

/* ===========================
   Screen 4: Plan Review — split panel
   =========================== */
.panel-left {
  flex: 0 0 300px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  padding: 1.5rem;
  overflow-y: auto;
  max-height: calc(100vh - 7rem);
}

.panel-left h2 {
  font-size: 1.1rem;
  font-weight: 700;
  margin-bottom: 1rem;
  color: #ffffff;
  text-shadow: 0 0 8px rgba(255, 255, 255, 0.3);
}

.panel-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.25rem;
  overflow-y: auto;
  max-height: calc(100vh - 7rem);
  padding: 0 1rem;
}

/* File pill chips in left panel */
.file-chip {
  display: inline-block;
  padding: 0.35rem 0.75rem;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 999px;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.85);
  margin: 0.2rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 260px;
}

/* Plan group card */
.plan-group-card {
  width: 100%;
  max-width: 560px;
}

.plan-group-card .glass-card {
  max-width: 100%;
}

.plan-group-destination {
  font-size: 1.2rem;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 0.75rem;
}

.plan-group-files {
  list-style: none;
  margin-bottom: 1.25rem;
}

.plan-group-files li {
  padding: 0.4rem 0;
  font-size: 0.9rem;
  color: #475569;
  border-bottom: 1px solid rgba(0, 0, 0, 0.06);
}

.plan-group-files li:last-child {
  border-bottom: none;
}

.plan-group-files .file-source {
  color: #94a3b8;
  font-size: 0.8rem;
}

.plan-group-files .file-arrow {
  color: #94a3b8;
  margin: 0 0.3rem;
}

.plan-group-files .file-dest {
  color: #1e293b;
  font-weight: 500;
}

.plan-group-reasoning {
  font-size: 0.85rem;
  color: #64748b;
  margin-bottom: 1rem;
  font-style: italic;
}

.plan-group-actions {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
}

.plan-nav {
  display: flex;
  align-items: center;
  gap: 1rem;
  color: rgba(255, 255, 255, 0.6);
  font-size: 0.9rem;
}

/* ===========================
   Screen 5: Query — split panel
   =========================== */

/* File tree in left panel */
.file-tree {
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.8);
}

.file-tree ul {
  list-style: none;
  padding-left: 1rem;
}

.file-tree > ul {
  padding-left: 0;
}

.file-tree li {
  padding: 0.2rem 0;
}

.tree-folder {
  font-weight: 600;
  color: #ffffff;
  cursor: pointer;
  user-select: none;
}

.tree-folder::before {
  content: "📁 ";
  font-size: 0.9em;
}

.tree-file::before {
  content: "📄 ";
  font-size: 0.9em;
}

/* Results dashboard */
.results-wrapper {
  max-width: 600px;
  margin: 0 auto;
  padding: 2rem;
}

.results-bar-container {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin: 1.5rem 0;
}

.results-bar {
  flex: 1;
  height: 20px;
  background: rgba(255, 255, 255, 0.3);
  border-radius: 999px;
  transition: width 1.5s ease-out;
  background-image: linear-gradient(90deg, rgba(255,255,255,0.6), rgba(255,255,255,0.8));
  background-size: 0% 100%;
  background-repeat: no-repeat;
}

.results-percent {
  font-size: 1.2rem;
  font-weight: 700;
  color: #fff;
}

.results-stats {
  list-style: disc;
  padding-left: 1.5rem;
  font-size: 1.1rem;
  line-height: 2;
  color: #fff;
}

/* Mini drop zone for query screen */
.drop-zone-mini {
  background: rgba(255, 255, 255, 0.9);
  border-radius: 16px;
  padding: 2rem;
  text-align: center;
  color: #1e293b;
}

.drop-zone-mini .upload-icon { margin-bottom: 0.5rem; }
.drop-zone-mini .drop-zone-text { font-size: 1rem; font-weight: 700; color: #1e293b; }
.drop-zone-mini .drop-zone-or { font-size: 0.85rem; color: #64748b; margin: 0.25rem 0; }
.btn-small { padding: 0.4rem 1.2rem; font-size: 0.85rem; }

/* Send button (circle arrow) */
.btn-send {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 2px solid #1e293b;
  background: transparent;
  color: #1e293b;
  font-size: 1.1rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background 0.2s;
}
.btn-send:hover {
  background: rgba(30, 41, 59, 0.1);
}

/* Query interface */
.query-container {
  width: 100%;
  max-width: 560px;
  text-align: center;
}

.query-input-row {
  display: flex;
  gap: 0.75rem;
  margin-top: 1rem;
}

.query-input {
  flex: 1;
  padding: 0.75rem 1.25rem;
  border: 1px solid #cbd5e1;
  border-radius: 999px;
  font-size: 0.95rem;
  color: #1e293b;
  background: rgba(255, 255, 255, 0.92);
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.query-input:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
}

.query-messages {
  margin-top: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  max-height: 50vh;
  overflow-y: auto;
  text-align: left;
}

.query-bubble {
  padding: 0.75rem 1.25rem;
  border-radius: 16px;
  font-size: 0.95rem;
  line-height: 1.5;
  max-width: 90%;
  white-space: pre-wrap;
}

.query-bubble.user {
  background: rgba(37, 99, 235, 0.15);
  color: #ffffff;
  align-self: flex-end;
  border: 1px solid rgba(37, 99, 235, 0.25);
}

.query-bubble.assistant {
  background: rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.9);
  align-self: flex-start;
  border: 1px solid rgba(255, 255, 255, 0.15);
}

.query-actions {
  margin-top: 0.5rem;
}

.query-actions button {
  margin: 0.25rem;
}

/* ----- Loading / spinner ----- */
.loading-indicator {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem;
  color: rgba(255, 255, 255, 0.6);
  font-size: 0.95rem;
}

.loading-spinner {
  width: 20px;
  height: 20px;
  border: 2.5px solid rgba(255, 255, 255, 0.2);
  border-top-color: #ffffff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  flex-shrink: 0;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* Pulse animation for scanning text */
@keyframes pulse-glow {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.scanning-text {
  animation: pulse-glow 2s ease-in-out infinite;
}

/* Progress bar animation */
@keyframes progress-glow {
  0%, 100% { box-shadow: 0 0 8px rgba(250, 204, 21, 0.4); }
  50% { box-shadow: 0 0 20px rgba(250, 204, 21, 0.7); }
}

.progress-bar-fill {
  animation: progress-glow 1.5s ease-in-out infinite;
}

/* ----- Responsive ----- */
@media (max-width: 768px) {
  .screen.split-layout {
    flex-direction: column;
    padding: 5rem 1rem 1rem;
  }

  .panel-left {
    flex: 0 0 auto;
    max-height: 200px;
  }

  .panel-right {
    max-height: none;
  }

  .logo h1 {
    font-size: 2rem;
  }

  .glass-card {
    padding: 1.5rem;
  }

  .question-counter {
    position: static;
    text-align: right;
    margin-bottom: 0.5rem;
  }
}
```

---

## Agent 2: HTML (`static/index.html`)

**Goal:** Complete rewrite of `static/index.html` with 5 screens matching Hannah's mockup.

**Dependencies:** None. Can run in parallel.

**Instructions:** Overwrite `static/index.html` with the following content exactly:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>v2</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/style.css">
</head>
<body>

  <!-- Fixed small logo (visible on screens 2-5) -->
  <div id="logo-small" class="logo-small" style="display:none;">
    <h1>v2</h1>
  </div>

  <!-- ============================
       Screen 1: Drop Zone
       ============================ -->
  <section id="screen-drop" class="screen active">
    <div class="logo">
      <h1>v2</h1>
    </div>
    <div class="glass-card">
      <div class="drop-zone-icon">
        <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M40 12 L40 52 M24 36 L40 52 L56 36" stroke="#1e293b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" transform="rotate(180 40 32)"/>
          <path d="M16 56 L16 64 Q16 68 20 68 L60 68 Q64 68 64 64 L64 56" stroke="#1e293b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
      <div class="drop-zone-title">Drag &amp; Drop here</div>
      <div class="drop-zone-divider">or</div>
      <input
        type="text"
        id="folder-path"
        class="folder-input"
        placeholder="/path/to/your/folder"
      >
      <button id="btn-scan" class="btn-pill btn-primary" onclick="scanFolder()">Select Folder</button>
    </div>
  </section>

  <!-- ============================
       Screen 2: Scanning
       ============================ -->
  <section id="screen-scanning" class="screen">
    <div class="scanning-text">scanning...</div>
    <div class="progress-bar-track">
      <div id="progress-fill" class="progress-bar-fill"></div>
    </div>
    <div id="scanning-stats" class="scanning-stats"></div>
  </section>

  <!-- ============================
       Screen 3: Schema Questions
       ============================ -->
  <section id="screen-questions" class="screen">
    <div class="question-wrapper">
      <div class="glow-header">Should we...</div>
      <div id="question-counter" class="question-counter">1 of 5</div>
      <div class="question-card">
        <div class="glass-card">
          <div id="question-text" class="question-text">Loading question...</div>
          <div class="question-buttons">
            <button class="btn-pill btn-primary" onclick="answerQuestion('yes')">Yes</button>
            <button class="btn-pill btn-secondary" onclick="answerQuestion('no')">No</button>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ============================
       Screen 4: Plan Review (split panel)
       ============================ -->
  <section id="screen-plan" class="screen split-layout">
    <div class="panel-left">
      <h2>Your Files</h2>
      <div id="file-chips"></div>
    </div>
    <div class="panel-right">
      <div class="glow-header">Plan Review</div>
      <div id="plan-group-container" class="plan-group-card">
        <!-- Populated by JS -->
      </div>
      <div id="plan-nav" class="plan-nav"></div>
    </div>
  </section>

  <!-- ============================
       Screen 5: Results Dashboard
       ============================ -->
  <section id="screen-results" class="screen">
    <div class="results-wrapper">
      <h2 class="glow-header" style="text-align:left;">Results</h2>
      <div class="results-bar-container">
        <div id="results-bar" class="results-bar"></div>
        <span id="results-percent" class="results-percent">0%</span>
      </div>
      <ul id="results-stats" class="results-stats">
        <!-- Populated by JS: storage saved, folders created, duplicates found -->
      </ul>
      <button class="btn-pill btn-primary" onclick="showScreen('screen-query')" style="margin-top:2rem;">Continue to Query</button>
    </div>
  </section>

  <!-- ============================
       Screen 6: Query (split panel)
       ============================ -->
  <section id="screen-query" class="screen split-layout">
    <div class="panel-left">
      <h2>Organise More Files</h2>
      <div class="drop-zone-mini">
        <div class="upload-icon">
          <svg width="32" height="32" viewBox="0 0 48 48" fill="none"><path d="M24 6v28M14 16l10-10 10 10" stroke="#1e293b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 34v4a4 4 0 004 4h24a4 4 0 004-4v-4" stroke="#1e293b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>
        <div class="drop-zone-text"><strong>Drag & Drop here</strong></div>
        <div class="drop-zone-or">or</div>
        <button class="btn-pill btn-primary btn-small" onclick="addMoreFiles()">Select File</button>
      </div>
    </div>
    <div class="panel-right">
      <div class="glow-header">Ask Me a Question</div>
      <div class="query-container">
        <div class="query-input-row">
          <input
            type="text"
            id="query-input"
            class="query-input"
            placeholder="Show me everything I haven't opened in 6 months"
            onkeydown="if(event.key==='Enter')sendQuery()"
          >
          <button class="btn-send" onclick="sendQuery()">&#x27A4;</button>
        </div>
        <div id="query-messages" class="query-messages"></div>
      </div>
    </div>
  </section>

  <script src="/app.js"></script>
</body>
</html>
```

---

## Agent 3: JavaScript (`static/app.js`)

**Goal:** Complete rewrite of `static/app.js` for the new 5-screen UX flow with question cards, grouped plan review, and file tree.

**Dependencies:** Depends on Agent 4's API routes existing. However, the JS can be written now since the API contract is defined. The frontend will work once the backend routes are in place.

**Instructions:** Overwrite `static/app.js` with the following content exactly:

```javascript
// =============================================================
// v2 — Full Redesign App Logic
// Flow: Drop Zone → Scanning → Questions → Plan Review → Results → Query
// =============================================================

// ---- State ----
let fileIndex = [];
let questions = [];
let currentQuestionIndex = 0;
let answers = {};
let planGroups = [];
let currentGroupIndex = 0;
let planItems = [];

// ---- Screen Navigation ----
function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  const el = document.getElementById(screenId);
  if (el) el.classList.add("active");

  // Show/hide small logo (hidden on drop screen, visible on all others)
  const logoSmall = document.getElementById("logo-small");
  if (logoSmall) {
    logoSmall.style.display = screenId === "screen-drop" ? "none" : "block";
  }
}

// ---- Screen 1: Drop Zone / Scan Folder ----
async function scanFolder() {
  const pathInput = document.getElementById("folder-path");
  const btn = document.getElementById("btn-scan");
  const folderPath = pathInput.value.trim();

  if (!folderPath) return;

  btn.disabled = true;
  btn.textContent = "Scanning...";

  // Transition to scanning screen immediately
  showScreen("screen-scanning");
  startProgressAnimation();

  try {
    const res = await fetch("/api/index", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folder_path: folderPath }),
    });
    const data = await res.json();

    if (!res.ok || data.error) {
      alert(data.error || "Error scanning folder");
      showScreen("screen-drop");
      return;
    }

    fileIndex = data.files || [];

    // Update scanning stats
    const statsEl = document.getElementById("scanning-stats");
    statsEl.textContent = `${data.file_count} files found`;

    // Fill progress bar to 100% then transition
    setProgress(100);
    setTimeout(() => {
      loadQuestions();
    }, 800);
  } catch (err) {
    alert("Error scanning folder: " + err.message);
    showScreen("screen-drop");
  } finally {
    btn.disabled = false;
    btn.textContent = "Select Folder";
  }
}

// ---- Progress Bar ----
let progressInterval = null;
let currentProgress = 0;

function startProgressAnimation() {
  currentProgress = 0;
  setProgress(0);

  // Animate to ~80% over ~3 seconds (the indexing will finish and jump to 100%)
  progressInterval = setInterval(() => {
    if (currentProgress < 80) {
      currentProgress += Math.random() * 8 + 2;
      if (currentProgress > 80) currentProgress = 80;
      setProgress(currentProgress);
    }
  }, 200);
}

function setProgress(pct) {
  const fill = document.getElementById("progress-fill");
  if (fill) fill.style.width = Math.min(pct, 100) + "%";
  if (pct >= 100 && progressInterval) {
    clearInterval(progressInterval);
    progressInterval = null;
  }
}

// ---- Screen 3: Schema Questions ----
async function loadQuestions() {
  showScreen("screen-questions");

  const questionText = document.getElementById("question-text");
  questionText.textContent = "Analyzing your files...";

  try {
    const res = await fetch("/api/schema/questions", { method: "POST" });
    const data = await res.json();

    if (!res.ok || data.error) {
      questionText.textContent = "Error: " + (data.error || "Could not generate questions");
      return;
    }

    questions = data.questions || [];
    currentQuestionIndex = 0;
    answers = {};

    if (questions.length === 0) {
      questionText.textContent = "No questions needed — building schema...";
      await buildSchemaFromAnswers();
      return;
    }

    renderQuestion();
  } catch (err) {
    questionText.textContent = "Error loading questions: " + err.message;
  }
}

function renderQuestion() {
  const questionText = document.getElementById("question-text");
  const counter = document.getElementById("question-counter");

  questionText.textContent = questions[currentQuestionIndex];
  counter.textContent = `${currentQuestionIndex + 1} of ${questions.length}`;
}

async function answerQuestion(answer) {
  answers[currentQuestionIndex] = answer;

  // Disable buttons briefly to prevent double-clicks
  const buttons = document.querySelectorAll(".question-buttons .btn-pill");
  buttons.forEach((b) => (b.disabled = true));

  try {
    const res = await fetch("/api/schema/answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question_index: currentQuestionIndex,
        answer: answer,
      }),
    });
    const data = await res.json();

    if (data.schema) {
      // Schema is built — move to plan generation
      await loadPlan();
      return;
    }

    // More questions to go
    currentQuestionIndex++;
    if (currentQuestionIndex < questions.length) {
      renderQuestion();
    } else {
      // All questions answered but schema not returned yet — request it
      await buildSchemaFromAnswers();
    }
  } catch (err) {
    alert("Error submitting answer: " + err.message);
  } finally {
    buttons.forEach((b) => (b.disabled = false));
  }
}

async function buildSchemaFromAnswers() {
  const questionText = document.getElementById("question-text");
  questionText.textContent = "Building your organization schema...";
  document.querySelector(".question-buttons").style.display = "none";

  try {
    // Send a final answer call to trigger schema build
    const res = await fetch("/api/schema/answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question_index: -1, answer: "done" }),
    });
    const data = await res.json();

    if (data.schema) {
      await loadPlan();
    } else {
      questionText.textContent = "Error building schema. Please refresh and try again.";
    }
  } catch (err) {
    questionText.textContent = "Error: " + err.message;
  }
}

// ---- Screen 4: Plan Review ----
async function loadPlan() {
  showScreen("screen-plan");

  // Render file chips in left panel
  renderFileChips();

  const container = document.getElementById("plan-group-container");
  container.innerHTML =
    '<div class="glass-card"><div class="question-text">Generating organization plan...</div></div>';

  try {
    const res = await fetch("/api/organize", { method: "POST" });
    const data = await res.json();

    if (!res.ok || data.error) {
      container.innerHTML =
        '<div class="glass-card"><div class="question-text" style="color:#dc2626;">' +
        escapeHtml(data.error || "Error loading plan") +
        "</div></div>";
      return;
    }

    planItems = data.plan || [];
    planGroups = groupPlanByDestination(planItems);
    currentGroupIndex = 0;

    if (planGroups.length === 0) {
      container.innerHTML =
        '<div class="glass-card"><div class="question-text">No actions needed — your files look organized!</div></div>';
      return;
    }

    renderPlanGroup();
  } catch (err) {
    container.innerHTML =
      '<div class="glass-card"><div class="question-text" style="color:#dc2626;">Error: ' +
      escapeHtml(err.message) +
      "</div></div>";
  }
}

function groupPlanByDestination(items) {
  const groups = {};

  items.forEach((item, index) => {
    // Get the destination folder (first path segment of destination)
    const destParts = (item.destination || "").split("/");
    const destFolder = destParts.length > 1 ? destParts[0] : "Root";

    if (!groups[destFolder]) {
      groups[destFolder] = {
        folder: destFolder,
        items: [],
        reasoning: item.reasoning || "",
      };
    }
    groups[destFolder].items.push({ ...item, originalIndex: index });
  });

  return Object.values(groups);
}

function renderPlanGroup() {
  const container = document.getElementById("plan-group-container");
  const nav = document.getElementById("plan-nav");
  const group = planGroups[currentGroupIndex];

  if (!group) return;

  const filesHtml = group.items
    .map(
      (item) =>
        `<li>
          <span class="file-source">${escapeHtml(item.source || "")}</span>
          <span class="file-arrow">&rarr;</span>
          <span class="file-dest">${escapeHtml(item.destination || "")}</span>
        </li>`
    )
    .join("");

  container.innerHTML = `
    <div class="glass-card">
      <div class="plan-group-destination">Move ${group.items.length} file${group.items.length > 1 ? "s" : ""} to '${escapeHtml(group.folder)}'?</div>
      <div class="plan-group-reasoning">${escapeHtml(group.reasoning)}</div>
      <ul class="plan-group-files">${filesHtml}</ul>
      <div class="plan-group-actions">
        <button class="btn-pill btn-primary" onclick="approveGroup()">Approve</button>
        <button class="btn-pill btn-secondary" onclick="skipGroup()">Skip for Now</button>
      </div>
    </div>
  `;

  nav.textContent = `Group ${currentGroupIndex + 1} of ${planGroups.length}`;
}

async function approveGroup() {
  const group = planGroups[currentGroupIndex];
  if (!group) return;

  // Disable buttons during execution
  const buttons = document.querySelectorAll(".plan-group-actions .btn-pill");
  buttons.forEach((b) => (b.disabled = true));

  let successCount = 0;
  let errorCount = 0;

  for (const item of group.items) {
    try {
      const res = await fetch("/api/execute/single", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: { source: item.source, destination: item.destination },
        }),
      });
      const data = await res.json();
      if (data.error) {
        errorCount++;
      } else {
        successCount++;
      }
    } catch {
      errorCount++;
    }
  }

  advanceGroup();
}

function skipGroup() {
  advanceGroup();
}

function advanceGroup() {
  currentGroupIndex++;
  if (currentGroupIndex < planGroups.length) {
    renderPlanGroup();
  } else {
    transitionToResults();
  }
}

// ---- Screen 5: Results Dashboard ----
function transitionToResults() {
  showScreen("screen-results");

  // Calculate stats from action log
  const totalFiles = fileIndex.length;
  const movedCount = approvedCount;  // tracked during plan review
  const percentage = totalFiles > 0 ? Math.round((movedCount / totalFiles) * 100) : 0;

  // Count unique destination folders
  const folders = new Set();
  planGroups.forEach((g) => folders.add(g.destination));

  // Animate progress bar
  const bar = document.getElementById("results-bar");
  const pct = document.getElementById("results-percent");
  bar.style.width = "0%";
  pct.textContent = "0%";
  setTimeout(() => {
    bar.style.width = percentage + "%";
    pct.textContent = percentage + "%";
  }, 100);

  // Populate stats
  const stats = document.getElementById("results-stats");
  stats.innerHTML = `
    <li>Files are organized into <strong>${folders.size} folders</strong></li>
    <li><strong>${movedCount} files</strong> moved successfully</li>
    <li><strong>${totalFiles - movedCount} files</strong> skipped for review</li>
  `;
}

function renderFileChips() {
  const container = document.getElementById("file-chips");
  if (!container) return;

  container.innerHTML = fileIndex
    .map((f) => `<span class="file-chip" title="${escapeHtml(f.path || f.name)}">${escapeHtml(f.name)}</span>`)
    .join("");
}

// ---- Screen 5: Query ----
async function transitionToQuery() {
  // Re-index to get current file state after moves
  try {
    const folderPath = document.getElementById("folder-path").value.trim();
    if (folderPath) {
      const res = await fetch("/api/index", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder_path: folderPath }),
      });
      const data = await res.json();
      if (data.files) fileIndex = data.files;
    }
  } catch {
    // Use existing index if re-index fails
  }

  showScreen("screen-query");
  renderFileTree();
}

function renderFileTree() {
  const container = document.getElementById("file-tree");
  if (!container) return;

  // Build tree structure from file paths
  const tree = {};
  fileIndex.forEach((f) => {
    const parts = (f.path || f.name).split("/");
    let node = tree;
    parts.forEach((part, i) => {
      if (i === parts.length - 1) {
        // It's a file
        if (!node.__files__) node.__files__ = [];
        node.__files__.push(part);
      } else {
        // It's a folder
        if (!node[part]) node[part] = {};
        node = node[part];
      }
    });
  });

  container.innerHTML = "<ul>" + renderTreeNode(tree) + "</ul>";
}

function renderTreeNode(node) {
  let html = "";

  // Render folders first
  const folders = Object.keys(node).filter((k) => k !== "__files__").sort();
  folders.forEach((folder) => {
    html += `<li><span class="tree-folder">${escapeHtml(folder)}</span>`;
    html += "<ul>" + renderTreeNode(node[folder]) + "</ul></li>";
  });

  // Then files
  if (node.__files__) {
    node.__files__.sort().forEach((file) => {
      html += `<li><span class="tree-file">${escapeHtml(file)}</span></li>`;
    });
  }

  return html;
}

async function sendQuery() {
  const input = document.getElementById("query-input");
  const question = input.value.trim();
  if (!question) return;

  const container = document.getElementById("query-messages");

  // Add user bubble
  const qDiv = document.createElement("div");
  qDiv.className = "query-bubble user";
  qDiv.textContent = question;
  container.appendChild(qDiv);
  input.value = "";

  try {
    const res = await fetch("/api/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    const data = await res.json();

    // Add assistant bubble
    const aDiv = document.createElement("div");
    aDiv.className = "query-bubble assistant";
    aDiv.textContent = data.answer || data.error || "No response";
    container.appendChild(aDiv);

    // If there are suggested actions, show execute buttons
    if (data.actions && data.actions.length > 0) {
      const actDiv = document.createElement("div");
      actDiv.className = "query-bubble assistant query-actions";
      actDiv.innerHTML =
        `<strong>${data.actions.length} suggested action${data.actions.length > 1 ? "s" : ""}:</strong><br>` +
        data.actions
          .map(
            (a, i) =>
              `${escapeHtml(a.source)} &rarr; ${escapeHtml(a.destination)} ` +
              `<button class="btn-pill btn-primary" style="padding:0.4rem 1rem;font-size:0.8rem;" onclick="executeQueryAction(this, ${i})">Move</button>`
          )
          .join("<br>");
      actDiv.dataset.actions = JSON.stringify(data.actions);
      container.appendChild(actDiv);
    }

    container.scrollTop = container.scrollHeight;
  } catch (err) {
    const eDiv = document.createElement("div");
    eDiv.className = "query-bubble assistant";
    eDiv.textContent = "Error: " + err.message;
    container.appendChild(eDiv);
  }
}

async function executeQueryAction(btn, index) {
  const actDiv = btn.closest("[data-actions]");
  if (!actDiv) return;

  const actions = JSON.parse(actDiv.dataset.actions);
  const action = actions[index];
  if (!action) return;

  btn.disabled = true;
  btn.textContent = "Moving...";

  try {
    const res = await fetch("/api/execute/single", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();

    btn.textContent = data.error ? "Error" : "Done";

    // Refresh file tree
    const folderPath = document.getElementById("folder-path").value.trim();
    if (folderPath) {
      const reindexRes = await fetch("/api/index", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder_path: folderPath }),
      });
      const reindexData = await reindexRes.json();
      if (reindexData.files) {
        fileIndex = reindexData.files;
        renderFileTree();
      }
    }
  } catch (err) {
    btn.textContent = "Error";
  }
}

// ---- Utility ----
function escapeHtml(str) {
  if (!str) return "";
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
```

---

## Agent 4: Schema Builder Backend (`schema_builder.py`, `app.py`, `state.py`)

**Goal:** Add question-based schema building. New prompt generates yes/no questions upfront, then builds schema from answers. Add new API routes. Keep old functions for backward compatibility.

**Dependencies:** None. Can run in parallel.

**Instructions:**

### 4a. Add `questions` field to `state.py`

Add a `questions` field to `AppState`. Overwrite `state.py` with:

```python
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
```

### 4b. Add new functions to `schema_builder.py`

**Keep all existing functions** (`_extract_schema`, `start_conversation`, `continue_conversation`). **Add** the following new functions at the end of the file:

```python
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
```

### 4c. Add new routes to `app.py`

Add the following import and routes. **Keep all existing routes intact.** Add the new import at the top and the new routes before the `if __name__` block.

**Add to the import line** (modify the existing `from schema_builder import` line):

Change:
```python
from schema_builder import start_conversation, continue_conversation
```
To:
```python
from schema_builder import start_conversation, continue_conversation, generate_questions, build_schema_from_answers
```

**Add these two new routes** (insert before the `if __name__ == "__main__":` line):

```python
@app.route("/api/schema/questions", methods=["POST"])
def schema_questions():
    """Generate yes/no questions based on the file index."""
    if not state.index:
        return jsonify({"error": "Index files first"}), 400
    questions = generate_questions(state.index)
    state.questions = questions
    state.qa_pairs = []
    return jsonify({"questions": questions})


@app.route("/api/schema/answer", methods=["POST"])
def schema_answer():
    """Accept an answer to a schema question. Returns schema after the last answer."""
    data = request.json
    question_index = data.get("question_index", -1)
    answer = data.get("answer", "")

    # Special case: question_index == -1 means "build schema now"
    if question_index == -1:
        schema = build_schema_from_answers(state.index, state.qa_pairs)
        state.schema = schema
        return jsonify({"schema": schema})

    # Record the answer
    if 0 <= question_index < len(state.questions):
        state.qa_pairs.append({
            "question": state.questions[question_index],
            "answer": answer,
        })

    # If this was the last question, build the schema
    if question_index >= len(state.questions) - 1:
        schema = build_schema_from_answers(state.index, state.qa_pairs)
        state.schema = schema
        return jsonify({"schema": schema})

    # More questions remain
    return jsonify({"schema": None, "next_question": question_index + 1})
```

---

## Integration Notes

1. **No conflicts between agents** — each agent writes to different files. Agent 4 touches `schema_builder.py`, `app.py`, and `state.py`. Agents 1-3 each touch exactly one file in `static/`.

2. **API contract between Agent 3 (JS) and Agent 4 (Backend):**
   - `POST /api/schema/questions` — returns `{"questions": ["...", "..."]}`
   - `POST /api/schema/answer` — body `{"question_index": N, "answer": "yes"|"no"}`, returns `{"schema": null, "next_question": N+1}` or `{"schema": {...}}` on last question
   - All existing routes (`/api/index`, `/api/organize`, `/api/execute/single`, `/api/query`) remain unchanged

3. **Backward compatibility** — Old `start_conversation`/`continue_conversation` functions and `/api/schema/start`/`/api/schema/chat` routes remain in place for potential fallback.

4. **Testing after merge:** Run `python app.py`, navigate to `http://localhost:8080`, enter a folder path. Verify the flow: drop zone → scanning animation → yes/no questions → grouped plan review → query with file tree.
