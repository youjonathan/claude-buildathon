// State
let currentMode = "hands_on";
let currentThreshold = 75;
let planItems = [];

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
  try {
    const res = await fetch("/api/schema/start", { method: "POST" });
    const data = await res.json();
    appendChatMessage("assistant", data.message);
  } catch (err) {
    appendChatMessage("assistant", "Error starting conversation: " + err.message);
  }
}

async function sendChat() {
  const input = document.getElementById("chat-input");
  const message = input.value.trim();
  if (!message) return;

  appendChatMessage("user", message);
  input.value = "";

  try {
    const res = await fetch("/api/schema/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    const data = await res.json();

    appendChatMessage("assistant", data.message);

    if (data.schema) {
      appendChatMessage("assistant", "Schema built! Generating organization plan...");
      setTimeout(() => loadPlan(), 1200);
    }
  } catch (err) {
    appendChatMessage("assistant", "Error: " + err.message);
  }
}

function appendChatMessage(role, text) {
  const container = document.getElementById("chat-messages");
  const div = document.createElement("div");
  div.className = "chat-msg " + role;
  div.textContent = text;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

// Step 3: Organization plan
async function loadPlan() {
  showStep("step-plan");

  try {
    const res = await fetch("/api/organize", { method: "POST" });
    const data = await res.json();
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

  try {
    const res = await fetch("/api/execute/single", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ index }),
    });
    const data = await res.json();

    item.classList.add("approved");
    const right = item.querySelector(".plan-right");
    right.innerHTML = `<span class="confidence-badge ${right.querySelector(".confidence-badge").className.split(" ").pop()}">${planItems[index].confidence || 0}%</span><span class="plan-status">Done</span>`;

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

      // Clear and re-render only needs_review items
      const list = document.getElementById("plan-list");
      list.innerHTML = "";
      data.needs_review.forEach((item, i) => {
        const div = document.createElement("div");
        div.className = "plan-item";
        div.dataset.index = item.index !== undefined ? item.index : i;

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
  const approved = document.querySelectorAll(".plan-item.approved").length;
  const rejected = document.querySelectorAll(".plan-item.rejected").length;
  const total = document.querySelectorAll(".plan-item").length;

  summary.innerHTML = `
    <strong>Organization complete!</strong><br>
    ${approved} file(s) moved &middot; ${rejected} skipped &middot; ${total} total items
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

    const aDiv = document.createElement("div");
    aDiv.className = "query-answer";
    aDiv.textContent = data.answer || JSON.stringify(data);
    container.appendChild(aDiv);

    if (data.actions && data.actions.length > 0) {
      const actDiv = document.createElement("div");
      actDiv.className = "query-answer";
      actDiv.textContent = `Actions taken: ${data.actions.length} operation(s)`;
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

// Utility
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}
