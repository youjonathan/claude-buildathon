// State
let currentMode = "hands_on";
let currentThreshold = 75;
let planItems = [];
let autoExecutedCount = 0;

// Step navigation
function showStep(stepId) {
  document.querySelectorAll(".step").forEach((s) => s.classList.remove("active"));
  const el = document.getElementById(stepId);
  if (el) el.classList.add("active");
}

// Mode toggle
function setMode(mode) {
  currentMode = mode;
  document.getElementById("btn-hands-on").classList.toggle("active", mode === "hands_on");
  document.getElementById("btn-hands-off").classList.toggle("active", mode === "hands_off");
  document.getElementById("threshold-control").style.display = mode === "hands_off" ? "flex" : "none";

  fetch("/api/mode", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: currentMode, threshold: currentThreshold }),
  });
}

function updateThreshold(val) {
  currentThreshold = parseInt(val);
  document.getElementById("threshold-value").textContent = val;

  fetch("/api/mode", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: currentMode, threshold: currentThreshold }),
  });
}

// Step 1: Scan folder
async function scanFolder() {
  const pathInput = document.getElementById("folder-path");
  const btn = document.getElementById("btn-scan");
  const resultDiv = document.getElementById("scan-result");
  const folderPath = pathInput.value.trim();

  if (!folderPath) return;

  btn.disabled = true;
  btn.textContent = "Scanning...";

  try {
    const res = await fetch("/api/index", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folder_path: folderPath }),
    });
    const data = await res.json();

    if (!res.ok || data.error) {
      resultDiv.style.display = "block";
      resultDiv.style.background = "#fef2f2";
      resultDiv.style.color = "#991b1b";
      resultDiv.textContent = data.error || "Unknown error";
      return;
    }

    resultDiv.style.display = "block";
    resultDiv.textContent = `Found ${data.file_count} files. Moving to conversation...`;

    setTimeout(() => {
      showStep("step-chat");
      startConversation();
    }, 1000);
  } catch (err) {
    resultDiv.style.display = "block";
    resultDiv.style.background = "#fef2f2";
    resultDiv.style.color = "#991b1b";
    resultDiv.textContent = "Error scanning folder: " + err.message;
  } finally {
    btn.disabled = false;
    btn.textContent = "Scan";
  }
}

// Step 2: Chat conversation
async function startConversation() {
  showLoading("chat-messages", "Analyzing your files...");
  try {
    const res = await fetch("/api/schema/start", { method: "POST" });
    const data = await res.json();
    hideLoading("chat-messages");
    if (!res.ok || data.error) {
      appendChatMessage("assistant", data.error || "Error starting conversation");
      return;
    }
    appendChatMessage("assistant", data.message);
  } catch (err) {
    hideLoading("chat-messages");
    appendChatMessage("assistant", "Error starting conversation: " + err.message);
  }
}

async function sendChat() {
  const input = document.getElementById("chat-input");
  const message = input.value.trim();
  if (!message) return;

  appendChatMessage("user", message);
  input.value = "";
  showLoading("chat-messages", "Thinking...");

  try {
    const res = await fetch("/api/schema/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    const data = await res.json();

    if (!res.ok || data.error) {
      appendChatMessage("assistant", data.error || "Error in chat");
      return;
    }

    hideLoading("chat-messages");
    appendChatMessage("assistant", data.message);

    if (data.schema) {
      appendChatMessage("assistant", "Schema built! Generating organization plan...");
      setTimeout(() => loadPlan(), 1200);
    }
  } catch (err) {
    hideLoading("chat-messages");
    appendChatMessage("assistant", "Error: " + err.message);
  }
}

function renderMarkdown(text) {
  // Bold: **text**
  let html = escapeHtml(text);
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  // Italic: *text*
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
  // Newlines
  html = html.replace(/\n/g, "<br>");
  return html;
}

function appendChatMessage(role, text) {
  const container = document.getElementById("chat-messages");
  const div = document.createElement("div");
  div.className = "chat-msg " + role;
  div.innerHTML = renderMarkdown(text);
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

// Step 3: Organization plan
async function loadPlan() {
  showStep("step-plan");
  autoExecutedCount = 0;
  showLoading("plan-list", "Generating organization plan for your files...");

  try {
    const res = await fetch("/api/organize", { method: "POST" });
    const data = await res.json();
    if (!res.ok || data.error) {
      document.getElementById("plan-list").innerHTML =
        `<p style="color:#991b1b;">${escapeHtml(data.error || "Error loading plan")}</p>`;
      return;
    }
    planItems = data.plan;
    renderPlan(planItems);
  } catch (err) {
    document.getElementById("plan-list").innerHTML =
      '<p style="color:#991b1b;">Error loading plan: ' + err.message + "</p>";
  }
}

function renderPlan(items) {
  const list = document.getElementById("plan-list");
  list.innerHTML = "";

  items.forEach((item, index) => {
    const div = document.createElement("div");
    div.className = "plan-item";
    div.dataset.index = index;

    const confidence = item.confidence || 0;
    let confClass = "confidence-low";
    if (confidence >= 80) confClass = "confidence-high";
    else if (confidence >= 60) confClass = "confidence-mid";

    div.innerHTML = `
      <div class="plan-left">
        <div class="plan-path">
          <strong>${escapeHtml(item.source || item.src || "")}</strong>
          <span class="arrow">&rarr;</span>
          <strong>${escapeHtml(item.destination || item.dest || "")}</strong>
        </div>
        <div class="plan-reasoning">${escapeHtml(item.reasoning || "")}</div>
      </div>
      <div class="plan-right">
        <span class="confidence-badge ${confClass}">${confidence}%</span>
        <button class="btn-approve" onclick="approveItem(${index})">Approve</button>
        <button class="btn-reject" onclick="rejectItem(${index})">Reject</button>
      </div>
    `;

    list.appendChild(div);
  });
}

async function approveItem(index) {
  const item = document.querySelector(`.plan-item[data-index="${index}"]`);
  if (!item || item.classList.contains("approved") || item.classList.contains("rejected")) return;

  const action = planItems[index];
  if (!action) {
    alert("Action not found");
    return;
  }

  try {
    const res = await fetch("/api/execute/single", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: { source: action.source, destination: action.destination } }),
    });
    const data = await res.json();

    if (!res.ok || data.error) {
      alert(data.error || "Error executing action");
      return;
    }

    item.classList.add("approved");
    const badge = item.querySelector(".confidence-badge");
    const right = item.querySelector(".plan-right");
    right.innerHTML = `<span class="${badge.className}">${badge.textContent}</span><span class="plan-status">Done</span>`;

    checkAllResolved();
  } catch (err) {
    alert("Error executing action: " + err.message);
  }
}

function rejectItem(index) {
  const item = document.querySelector(`.plan-item[data-index="${index}"]`);
  if (!item || item.classList.contains("approved") || item.classList.contains("rejected")) return;

  item.classList.add("rejected");
  const right = item.querySelector(".plan-right");
  const badge = right.querySelector(".confidence-badge");
  const badgeClass = badge.className;
  const badgeText = badge.textContent;
  right.innerHTML = `<span class="${badgeClass}">${badgeText}</span><span class="plan-status">Skipped</span>`;

  checkAllResolved();
}

function checkAllResolved() {
  const items = document.querySelectorAll(".plan-item");
  const allDone = Array.from(items).every(
    (i) => i.classList.contains("approved") || i.classList.contains("rejected")
  );
  if (allDone) {
    setTimeout(() => showResults(), 800);
  }
}

async function executePlan() {
  if (currentMode === "hands_on") {
    alert("In Hands-On mode, use the Approve/Reject buttons for each item.");
    return;
  }

  const btn = document.getElementById("btn-organize");
  btn.disabled = true;
  btn.textContent = "Organizing...";

  try {
    const res = await fetch("/api/execute/auto", { method: "POST" });
    const data = await res.json();

    // Track auto-executed count for results summary
    autoExecutedCount = (data.auto_executed || []).filter(a => a.status === "completed").length;

    // Mark auto-executed items
    if (data.auto_executed) {
      data.auto_executed.forEach((item) => {
        const el = document.querySelector(`.plan-item[data-index="${item.index}"]`);
        if (el) {
          el.classList.add("approved");
          const right = el.querySelector(".plan-right");
          const badge = right.querySelector(".confidence-badge");
          const badgeClass = badge.className;
          const badgeText = badge.textContent;
          right.innerHTML = `<span class="${badgeClass}">${badgeText}</span><span class="plan-status">Done</span>`;
        }
      });
    }

    // If there are items needing review, re-render with just those
    if (data.needs_review && data.needs_review.length > 0) {
      btn.textContent = "Review remaining items";
      btn.disabled = false;

      // Replace planItems with needs_review so approveItem can access them by index
      planItems = data.needs_review;

      // Clear and re-render only needs_review items
      const list = document.getElementById("plan-list");
      list.innerHTML = "";
      data.needs_review.forEach((item, i) => {
        const div = document.createElement("div");
        div.className = "plan-item";
        div.dataset.index = i;

        const confidence = item.confidence || 0;
        let confClass = "confidence-low";
        if (confidence >= 80) confClass = "confidence-high";
        else if (confidence >= 60) confClass = "confidence-mid";

        div.innerHTML = `
          <div class="plan-left">
            <div class="plan-path">
              <strong>${escapeHtml(item.source || item.src || "")}</strong>
              <span class="arrow">&rarr;</span>
              <strong>${escapeHtml(item.destination || item.dest || "")}</strong>
            </div>
            <div class="plan-reasoning">${escapeHtml(item.reasoning || "")}</div>
          </div>
          <div class="plan-right">
            <span class="confidence-badge ${confClass}">${confidence}%</span>
            <button class="btn-approve" onclick="approveItem(${div.dataset.index})">Approve</button>
            <button class="btn-reject" onclick="rejectItem(${div.dataset.index})">Reject</button>
          </div>
        `;
        list.appendChild(div);
      });
    } else {
      showResults();
    }
  } catch (err) {
    alert("Error executing plan: " + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Organize!";
  }
}

// Step 4: Results + Query
function showResults() {
  showStep("step-results");

  const summary = document.getElementById("results-summary");
  const manualApproved = document.querySelectorAll(".plan-item.approved").length;
  const rejected = document.querySelectorAll(".plan-item.rejected").length;
  const totalMoved = autoExecutedCount + manualApproved;
  const total = autoExecutedCount + manualApproved + rejected;

  summary.innerHTML = `
    <strong>Organization complete!</strong><br>
    ${totalMoved} file(s) moved &middot; ${rejected} skipped &middot; ${total} total items
  `;
}

async function sendQuery() {
  const input = document.getElementById("query-input");
  const question = input.value.trim();
  if (!question) return;

  const container = document.getElementById("query-messages");

  const qDiv = document.createElement("div");
  qDiv.className = "query-question";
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

    if (!res.ok || data.error) {
      const eDiv = document.createElement("div");
      eDiv.className = "query-answer";
      eDiv.textContent = data.error || "Error processing query";
      container.appendChild(eDiv);
      return;
    }

    const aDiv = document.createElement("div");
    aDiv.className = "query-answer";
    aDiv.textContent = data.answer || JSON.stringify(data);
    container.appendChild(aDiv);

    if (data.actions && data.actions.length > 0) {
      const actDiv = document.createElement("div");
      actDiv.className = "query-answer";
      actDiv.innerHTML = `<strong>Suggested actions (${data.actions.length}):</strong> ` +
        `<button onclick="executeAllQueryActions(this)" style="margin-bottom:0.5rem;">Execute All</button><br>` +
        data.actions.map((a, i) =>
          `${escapeHtml(a.source)} &rarr; ${escapeHtml(a.destination)} ` +
          `<button onclick="executeQueryAction(${i})">Execute</button>`
        ).join("<br>");
      actDiv.dataset.actions = JSON.stringify(data.actions);
      container.appendChild(actDiv);
    }

    container.scrollTop = container.scrollHeight;
  } catch (err) {
    const eDiv = document.createElement("div");
    eDiv.className = "query-answer";
    eDiv.textContent = "Error: " + err.message;
    container.appendChild(eDiv);
  }
}

// Execute a single action from a query result
async function executeQueryAction(index) {
  // Find the action data from the DOM element that triggered this
  const containers = document.querySelectorAll("[data-actions]");
  const lastContainer = containers[containers.length - 1];
  if (!lastContainer) return;

  const actions = JSON.parse(lastContainer.dataset.actions);
  const action = actions[index];
  if (!action) return;

  try {
    // Add the action to the plan temporarily so execute/single can use it
    const res = await fetch("/api/execute/single", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();

    const container = document.getElementById("query-messages");
    const div = document.createElement("div");
    div.className = "query-answer";
    div.textContent = data.error
      ? `Error: ${data.error}`
      : `Moved: ${action.source} → ${action.destination}`;
    container.appendChild(div);
  } catch (err) {
    alert("Error executing action: " + err.message);
  }
}

// Execute all actions from a query result
async function executeAllQueryActions(btn) {
  const actDiv = btn.closest("[data-actions]");
  if (!actDiv) return;

  const actions = JSON.parse(actDiv.dataset.actions);
  btn.disabled = true;
  btn.textContent = "Executing...";

  const container = document.getElementById("query-messages");
  let success = 0;
  let errors = 0;

  for (const action of actions) {
    try {
      const res = await fetch("/api/execute/single", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: { source: action.source, destination: action.destination } }),
      });
      const data = await res.json();
      if (data.error) {
        errors++;
      } else {
        success++;
      }
    } catch {
      errors++;
    }
  }

  const div = document.createElement("div");
  div.className = "query-answer";
  div.textContent = `Done! ${success} file(s) moved` + (errors > 0 ? `, ${errors} error(s)` : "");
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;

  btn.textContent = "Done";
}

// Loading indicators
function showLoading(containerId, message) {
  const container = document.getElementById(containerId);
  const loader = document.createElement("div");
  loader.className = "loading-indicator";
  loader.innerHTML = `<div class="loading-spinner"></div><span>${message}</span>`;
  container.appendChild(loader);
  container.scrollTop = container.scrollHeight;
}

function hideLoading(containerId) {
  const container = document.getElementById(containerId);
  const loader = container.querySelector(".loading-indicator");
  if (loader) loader.remove();
}

// Utility
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
