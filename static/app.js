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
let approvedCount = 0;
let skippedCount = 0;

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

  if (!folderPath) {
    const hint = document.getElementById("scan-hint");
    hint.style.display = "block";
    hint.textContent = "Paste a folder path above first";
    hint.style.color = "#dc2626";
    hint.style.fontSize = "0.85rem";
    hint.style.marginBottom = "0.5rem";
    pathInput.focus();
    return;
  }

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
  const questionButtons = document.querySelector(".question-buttons");
  const counter = document.getElementById("question-counter");
  const header = document.querySelector("#screen-questions .glow-header");
  questionText.innerHTML = '<div class="loading-indicator"><div class="loading-spinner"></div><span>Analyzing your files...</span></div>';
  questionButtons.style.display = "none";
  counter.style.display = "none";
  header.style.display = "none";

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

    // Show header, buttons, and counter now that questions are loaded
    header.style.display = "block";
    questionButtons.style.display = "flex";
    counter.style.display = "block";

    if (questions.length === 0) {
      questionText.textContent = "No questions needed — building schema...";
      questionButtons.style.display = "none";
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
  approvedCount = 0;
  skippedCount = 0;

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

  approvedCount += successCount;
  advanceGroup();
}

function skipGroup() {
  const group = planGroups[currentGroupIndex];
  if (group) skippedCount += group.items.length;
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
