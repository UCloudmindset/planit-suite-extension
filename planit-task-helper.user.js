// ==UserScript==
// @name         WebSouls PlanIt Suite
// @namespace    https://github.com/UCloudmindset/planit-task-bot
// @version      1.1.2
// @description  PlanIt Task Automation, Task Template Injector & Project Directory Workload Suite
// @author       Umar Gujjar
// @match        https://planit.pk/*
// @match        https://*.planit.pk/*
// @run-at       document-end
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @grant        GM_setClipboard
// @updateURL    https://raw.githubusercontent.com/UCloudmindset/planit-suite-extension/main/planit-task-helper.user.js
// @downloadURL  https://raw.githubusercontent.com/UCloudmindset/planit-suite-extension/main/planit-task-helper.user.js
// ==/UserScript==

(function () {
  "use strict";

  const TASKS_ROOM_ID = "6af5a0d4a728187df0773c55";
  const TASK_TEMPLATE = "Task: \nProject: \nAssign: \nTime: \nDescription: ";

  // Track active channel state - latched to "tasks" by default
  let currentChannel = "tasks";
  let toolbarElement = null;

  // 1. Inject PlanIt Executive Theme Styles
  const CSS_STYLES = `
    .planit-task-toolbar-wrap {
      display: flex !important;
      align-items: center !important;
      width: 100% !important;
      max-width: 100% !important;
      margin: 4px 0 6px 0 !important;
      padding: 0 !important;
      z-index: 99 !important;
      box-sizing: border-box !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
    }

    .planit-toolbar {
      display: inline-flex !important;
      flex-direction: row !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      gap: 5px !important;
      background: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
      border-radius: 6px !important;
      padding: 2px 6px !important;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04) !important;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
      box-sizing: border-box !important;
      white-space: nowrap !important;
      width: auto !important;
      max-width: 100% !important;
      height: 30px !important;
    }

    .planit-divider {
      width: 1px !important;
      height: 16px !important;
      background: #e2e8f0 !important;
      margin: 0 1px !important;
      flex-shrink: 0 !important;
    }

    .planit-select {
      display: inline-block !important;
      width: auto !important;
      max-width: 120px !important;
      min-width: 75px !important;
      background-color: #ffffff !important;
      color: #334155 !important;
      border: 1px solid #e2e8f0 !important;
      border-radius: 5px !important;
      padding: 2px 18px 2px 6px !important;
      font-size: 11px !important;
      font-weight: 500 !important;
      height: 24px !important;
      line-height: 20px !important;
      cursor: pointer !important;
      outline: none !important;
      transition: all 0.15s ease !important;
      font-family: inherit !important;
      white-space: nowrap !important;
      text-overflow: ellipsis !important;
      overflow: hidden !important;
      flex-shrink: 0 !important;
      box-sizing: border-box !important;
      background-image: url('data:image/svg+xml;charset=US-ASCII,<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="%2364748b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>') !important;
      background-repeat: no-repeat !important;
      background-position: right 4px center !important;
      -webkit-appearance: none !important;
      appearance: none !important;
    }

    .planit-select:hover {
      border-color: #cbd5e1 !important;
      background-color: #f8fafc !important;
    }

    .planit-select:focus {
      border-color: #00b874 !important;
      box-shadow: 0 0 0 2px rgba(0, 184, 116, 0.18) !important;
      background-color: #ffffff !important;
    }

    .planit-btn {
      display: inline-flex !important;
      align-items: center !important;
      gap: 4px !important;
      border-radius: 5px !important;
      padding: 2px 8px !important;
      font-size: 11px !important;
      font-weight: 600 !important;
      height: 24px !important;
      line-height: 20px !important;
      cursor: pointer !important;
      transition: all 0.15s ease !important;
      user-select: none !important;
      white-space: nowrap !important;
      outline: none !important;
      box-sizing: border-box !important;
      flex-shrink: 0 !important;
    }

    .planit-btn:active {
      transform: scale(0.98) !important;
    }

    .planit-btn-task {
      background: #00b874 !important;
      color: #ffffff !important;
      border: 1px solid #00b874 !important;
      box-shadow: 0 1px 2px rgba(0, 184, 116, 0.2) !important;
    }

    .planit-btn-task:hover {
      background: #00a366 !important;
      border-color: #00a366 !important;
    }

    .planit-btn-task .planit-kbd {
      background: rgba(255, 255, 255, 0.25) !important;
      color: #ffffff !important;
      padding: 0 3px !important;
      border-radius: 3px !important;
      font-size: 9px !important;
      font-weight: 600 !important;
      margin-left: 2px !important;
    }

    .planit-btn-filter {
      background: #f0fdf4 !important;
      color: #008f5a !important;
      border: 1px solid #00b874 !important;
    }

    .planit-btn-filter:hover {
      background: #00b874 !important;
      color: #ffffff !important;
      box-shadow: 0 2px 4px rgba(0, 184, 116, 0.25) !important;
    }

    .planit-svg {
      display: inline-block !important;
      vertical-align: middle !important;
      flex-shrink: 0 !important;
    }

    .planit-author-badge {
      font-size: 10px !important;
      color: #64748b !important;
      padding: 0 5px !important;
      display: inline-flex !important;
      align-items: center !important;
      gap: 2px !important;
      user-select: none !important;
      border-left: 1px solid #e2e8f0 !important;
      margin-left: 2px !important;
      white-space: nowrap !important;
      flex-shrink: 0 !important;
    }

    .planit-author-badge strong {
      color: #00b874 !important;
      font-weight: 600 !important;
    }

    .planit-floating-toolbar {
      position: fixed !important;
      bottom: 82px !important;
      right: 24px !important;
      z-index: 999999 !important;
    }

    .planit-task-toast {
      position: fixed;
      bottom: 95px;
      left: 50%;
      transform: translateX(-50%) translateY(20px);
      background: #ffffff;
      color: #0f172a;
      padding: 7px 14px;
      border-radius: 6px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 11.5px;
      font-weight: 500;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12);
      display: flex;
      align-items: center;
      gap: 7px;
      opacity: 0;
      pointer-events: none;
      transition: all 0.2s ease;
      z-index: 1000000;
      border: 1px solid #e2e8f0;
      border-left: 4px solid #00b874;
    }

    .planit-task-toast.show {
      transform: translateX(-50%) translateY(0);
      opacity: 1;
      pointer-events: auto;
    }
  `;

  const styleEl = document.createElement("style");
  styleEl.type = "text/css";
  styleEl.textContent = CSS_STYLES;
  (document.head || document.documentElement).appendChild(styleEl);

  // 2. Inline SVG icons
  const ICONS = {
    task: `<svg class="planit-svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect><line x1="12" y1="11" x2="12" y2="17"></line><line x1="9" y1="14" x2="15" y2="14"></line></svg>`,
    filter: `<svg class="planit-svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line></svg>`,
    check: `<svg class="planit-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#00b874" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`
  };

  // Toast feedback helper
  let toastEl = null;
  function showToast(message) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "planit-task-toast";
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = `${ICONS.check} <span>${message}</span>`;
    toastEl.classList.add("show");
    setTimeout(() => {
      toastEl.classList.remove("show");
    }, 2200);
  }

  // 3. Role detection: Defaults to Team Lead (Umar Gujjar) unless member
  function detectIsTeamLead() {
    try {
      const explicitRole = localStorage.getItem("planit_role");
      if (explicitRole === "member") return false;
      if (explicitRole === "lead") return true;

      const allLs = JSON.stringify(localStorage).toLowerCase();
      if (allLs.includes("wahab@") || allLs.includes("huma@") || allLs.includes("shareef@")) {
        return false;
      }
    } catch (e) {}
    return true;
  }

  // 4. Locate the PlanIt chat typing input box
  function findChatInput() {
    const active = document.activeElement;
    if (
      active &&
      (active.tagName === "TEXTAREA" ||
        active.isContentEditable ||
        (active.tagName === "INPUT" && active.type === "text"))
    ) {
      const rect = active.getBoundingClientRect();
      if (rect.width > 50 && rect.height > 15) {
        return active;
      }
    }

    const selectors = [
      'div[contenteditable="true"]',
      'textarea[placeholder*="Type anything" i]',
      'div[placeholder*="Type anything" i]',
      'textarea',
      '.chat-input textarea, .chat-input div[contenteditable="true"]',
      '.message-input, .message-input textarea',
      '[class*="composer"] textarea, [class*="composer"] div[contenteditable="true"]',
      '[class*="chatInput"] textarea, [class*="chatInput"] div[contenteditable="true"]',
      'input[type="text"][placeholder*="type" i]',
      'input[type="text"][placeholder*="message" i]',
      'input[type="text"]'
    ];

    for (const sel of selectors) {
      const els = document.querySelectorAll(sel);
      for (const el of els) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 60 && rect.height > 18 && window.getComputedStyle(el).display !== "none") {
          return el;
        }
      }
    }
    return null;
  }

  // Set cursor position inside contenteditable element
  function setCursorContentEditable(el, charIndex) {
    try {
      el.focus();
      const sel = window.getSelection();
      const range = document.createRange();

      function findNodeAndOffset(node, targetOffset) {
        if (node.nodeType === Node.TEXT_NODE) {
          if (node.length >= targetOffset) {
            return { node, offset: targetOffset };
          }
          return { node, offset: node.length };
        }
        for (let child of node.childNodes) {
          const res = findNodeAndOffset(child, targetOffset);
          if (res) return res;
        }
        return { node, offset: 0 };
      }

      const point = findNodeAndOffset(el, charIndex);
      if (point && point.node) {
        range.setStart(point.node, point.offset);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } catch (e) {
      el.focus();
    }
  }

  // Insert standard 4-field Task Template into chat input
  function insertTaskTemplate() {
    const inputEl = findChatInput();
    if (!inputEl) {
      if (typeof GM_setClipboard !== "undefined") {
        GM_setClipboard(TASK_TEMPLATE);
      } else {
        navigator.clipboard.writeText(TASK_TEMPLATE);
      }
      showToast("Task Template copied to clipboard!");
      return;
    }

    inputEl.focus();

    if (inputEl.tagName === "TEXTAREA" || inputEl.tagName === "INPUT") {
      inputEl.value = TASK_TEMPLATE;
      inputEl.dispatchEvent(new Event("input", { bubbles: true }));
      inputEl.dispatchEvent(new Event("change", { bubbles: true }));
      try {
        inputEl.setSelectionRange(6, 6);
      } catch (e) {}
    } else if (inputEl.isContentEditable) {
      inputEl.innerText = TASK_TEMPLATE;
      inputEl.dispatchEvent(new Event("input", { bubbles: true }));
      setCursorContentEditable(inputEl, 6);
    }

    showToast("Task Template inserted!");
  }

  // Send a bot command into chat
  function sendBotCommand(commandText, label) {
    const inputEl = findChatInput();
    if (!inputEl) {
      navigator.clipboard.writeText(commandText).then(() => {
        showToast(`Copied ${commandText} to clipboard!`);
      });
      return;
    }

    inputEl.focus();

    if (inputEl.tagName === "TEXTAREA" || inputEl.tagName === "INPUT") {
      inputEl.value = commandText;
      inputEl.dispatchEvent(new Event("input", { bubbles: true }));
      inputEl.dispatchEvent(new Event("change", { bubbles: true }));
    } else if (inputEl.isContentEditable) {
      inputEl.innerText = commandText;
      inputEl.dispatchEvent(new Event("input", { bubbles: true }));
    }

    setTimeout(() => {
      let sent = false;
      const form = inputEl.closest("form");
      if (form) {
        const btn = form.querySelector('button[type="submit"], .send-btn, button:has(svg), .btn-send');
        if (btn) {
          btn.click();
          sent = true;
        }
      }

      if (!sent && inputEl.parentElement) {
        const p = inputEl.parentElement.parentElement || inputEl.parentElement;
        const btn = p.querySelector('button[type="submit"], button.send, .send-button, [class*="send"]');
        if (btn) {
          btn.click();
          sent = true;
        }
      }

      if (!sent) {
        const enterEvt = new KeyboardEvent("keydown", {
          bubbles: true,
          cancelable: true,
          key: "Enter",
          code: "Enter",
          keyCode: 13,
          which: 13
        });
        inputEl.dispatchEvent(enterEvt);
      }

      showToast(`Showing Projects: ${label}...`);
    }, 80);
  }

  // 5. Build the single-line compact toolbar element
  function buildToolbarElement() {
    const isTeamLead = detectIsTeamLead();

    const wrap = document.createElement("div");
    wrap.id = "planit-task-toolbar";
    wrap.className = "planit-task-toolbar-wrap";
    wrap.dataset.role = isTeamLead ? "lead" : "member";

    const toolbar = document.createElement("div");
    toolbar.className = "planit-toolbar";

    // A. + Task Button (Alt+T)
    const btnTask = document.createElement("button");
    btnTask.type = "button";
    btnTask.className = "planit-btn planit-btn-task";
    btnTask.title = "Auto-fill Task Template (Alt+T)";
    btnTask.innerHTML = `${ICONS.task} <span>+ Task</span> <span class="planit-kbd">Alt+T</span>`;
    btnTask.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      insertTaskTemplate();
    });
    toolbar.appendChild(btnTask);

    // Divider
    const div1 = document.createElement("div");
    div1.className = "planit-divider";
    toolbar.appendChild(div1);

    // B. User Selector (Team Lead: Umar Gujjar)
    let userSelect = null;
    if (isTeamLead) {
      userSelect = document.createElement("select");
      userSelect.id = "planit-filter-user";
      userSelect.className = "planit-select";
      userSelect.title = "Select Team Member";
      userSelect.innerHTML = `
        <option value="all">All Team</option>
        <option value="wahab">Abdul Wahab</option>
        <option value="huma">Huma Irshad</option>
        <option value="shareef">M. Shareef</option>
        <option value="umar">M. Umar</option>
      `;
      toolbar.appendChild(userSelect);
    }

    // C. Category Selector (WD, WM, SD, PD, All)
    const catSelect = document.createElement("select");
    catSelect.id = "planit-filter-cat";
    catSelect.className = "planit-select";
    catSelect.title = "Project Category";
    catSelect.innerHTML = `
      <option value="all">${isTeamLead ? "All Types" : "My Projects"}</option>
      <option value="wd">WD (WordPress)</option>
      <option value="wm">WM (Maintenance)</option>
      <option value="sd">SD (Shopify)</option>
      <option value="pd">PD (Plugin)</option>
    `;
    toolbar.appendChild(catSelect);

    // D. Status Selector (In-Progress, Pending, Complete, All)
    const statusSelect = document.createElement("select");
    statusSelect.id = "planit-filter-status";
    statusSelect.className = "planit-select";
    statusSelect.title = "Project Status";
    statusSelect.innerHTML = `
      <option value="inprogress">In-Progress</option>
      <option value="pending">Pending</option>
      <option value="complete">Complete</option>
      <option value="all">All Statuses</option>
    `;
    toolbar.appendChild(statusSelect);

    // E. View / Filter Button
    const btnFilter = document.createElement("button");
    btnFilter.type = "button";
    btnFilter.id = "planit-filter-btn";
    btnFilter.className = "planit-btn planit-btn-filter";
    btnFilter.title = isTeamLead ? "View Projects" : "View My Projects";
    btnFilter.innerHTML = `${ICONS.filter} <span>${isTeamLead ? "View Projects" : "My Projects"}</span>`;
    btnFilter.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const uVal = isTeamLead ? (userSelect ? userSelect.value : "all") : "me";
      const cVal = catSelect ? catSelect.value : "all";
      const sVal = statusSelect ? statusSelect.value : "inprogress";
      const cmd = `/projects user=${uVal} type=${cVal} status=${sVal}`;
      const label = isTeamLead ? `${uVal.toUpperCase()} | ${cVal.toUpperCase()} (${sVal})` : `My ${cVal.toUpperCase()} (${sVal})`;
      sendBotCommand(cmd, label);
    });
    toolbar.appendChild(btnFilter);

    // Divider
    const div2 = document.createElement("div");
    div2.className = "planit-divider";
    toolbar.appendChild(div2);

    // F. Author attribution
    const authorBadge = document.createElement("span");
    authorBadge.className = "planit-author-badge";
    authorBadge.title = "WebSouls PlanIt Suite • Built by Umar Gujjar";
    authorBadge.innerHTML = `by <strong>Umar Gujjar</strong>`;
    toolbar.appendChild(authorBadge);

    wrap.appendChild(toolbar);
    toolbarElement = wrap;
    return wrap;
  }

  // 6. Ensure Toolbar is attached and visible in chat
  function syncToolbar() {
    try {
      const inputEl = findChatInput();
      if (!inputEl || !inputEl.parentElement) return;

      const shouldShow = (currentChannel === "tasks" || window.__planit_force_show === true);
      let wrap = document.getElementById("planit-task-toolbar");
      const isLead = detectIsTeamLead();
      const expectedRole = isLead ? "lead" : "member";

      // If wrap exists but role changed, remove stale toolbar to rebuild with updated dropdowns
      if (wrap && wrap.dataset.role !== expectedRole) {
        wrap.remove();
        wrap = null;
      }

      // Check if wrap is already properly connected in DOM
      if (wrap && document.body && document.body.contains(wrap)) {
        wrap.style.display = shouldShow ? "flex" : "none";
        return;
      }

      if (!shouldShow) return;

      if (!wrap) {
        wrap = buildToolbarElement();
      }

      // Find the composer container safely
      const composer =
        inputEl.closest("form") ||
        inputEl.closest("[class*='composer'], [class*='chat-input'], [class*='chatInput'], [class*='input-wrapper'], [class*='chatFooter'], [class*='chat-box'], [class*='footer']") ||
        inputEl.parentElement;

      if (composer) {
        if (inputEl.parentNode === composer) {
          composer.insertBefore(wrap, inputEl);
        } else {
          composer.insertBefore(wrap, composer.firstChild);
        }
      } else if (inputEl.parentElement) {
        inputEl.parentElement.insertBefore(wrap, inputEl);
      }

      wrap.style.display = "flex";
    } catch (e) {
      // Safely ignore transient SPA re-render DOM detachments
    }
  }

  // 7. Global Real-time Click Listener: ONLY switch away from tasks when clicking another room
  document.addEventListener(
    "click",
    function (e) {
      try {
        if (!e.target || typeof e.target.closest !== "function") return;
        const item = e.target.closest("li, a, div[role='button'], div[class*='item'], div[class*='channel'], div[class*='room'], div[class*='user'], div[class*='chat']");
        if (!item) return;

        const text = (item.textContent || "").trim().toLowerCase();

        // Clicked 'tasks' channel
        if (
          text === "tasks" ||
          text === "#tasks" ||
          text.startsWith("t tasks") ||
          text.startsWith("t\ntasks") ||
          text === "t  tasks" ||
          (text.includes("tasks") && !text.includes("project") && text.length < 25)
        ) {
          currentChannel = "tasks";
          syncToolbar();
          return;
        }

        // Clicked an Inbox DM user
        const isInboxUser =
          item.closest("[class*='inbox'], [class*='direct']") ||
          [
            "abdul wahab",
            "huma irshad",
            "muhammad shareef",
            "junaid manzoor",
            "maryam sarwar",
            "gulraiz",
            "nida mumtaz",
            "najam ali",
            "afzal saleem",
            "awais zulfiqar",
            "muhammad salman"
          ].some(name => text.includes(name));

        // Clicked another channel
        const isOtherChannel =
          text.includes("websouls wins") ||
          text.includes("websites login") ||
          text.includes("wd -") ||
          text.includes("wm -") ||
          text.includes("sd -") ||
          text.includes("pd -") ||
          text.includes("swd -");

        if (isInboxUser || isOtherChannel) {
          currentChannel = "other";
          const wrap = document.getElementById("planit-task-toolbar");
          if (wrap && !window.__planit_force_show) {
            wrap.style.display = "none";
          }
        }
      } catch (err) {}
    },
    true
  );

  // 8. Keyboard shortcut listener: Alt + T
  document.addEventListener("keydown", function (e) {
    if (e.altKey && (e.key === "t" || e.key === "T" || e.code === "KeyT")) {
      if (currentChannel === "tasks" || window.__planit_force_show) {
        e.preventDefault();
        insertTaskTemplate();
      }
      return;
    }

    if (e.key === " " || e.key === "Enter") {
      const active = document.activeElement;
      if (active && (active.tagName === "TEXTAREA" || active.isContentEditable || active.tagName === "INPUT")) {
        const val = (active.value || active.innerText || "").trim().toLowerCase();
        if (val === "/task" || val === "!task" || val === "/t" || val === "#task") {
          e.preventDefault();
          insertTaskTemplate();
        }
      }
    }
  });

  // 9. Tampermonkey Menu Commands (Instant switch without popup)
  if (typeof GM_registerMenuCommand !== "undefined") {
    GM_registerMenuCommand("⚡ Insert Task Template (Alt+T)", insertTaskTemplate);
    GM_registerMenuCommand("👑 Switch to Team Lead Mode", function () {
      localStorage.setItem("planit_role", "lead");
      const oldWrap = document.getElementById("planit-task-toolbar");
      if (oldWrap) oldWrap.remove();
      syncToolbar();
      showToast("Switched to Team Lead Mode");
    });
    GM_registerMenuCommand("👤 Switch to Team Member Mode", function () {
      localStorage.setItem("planit_role", "member");
      const oldWrap = document.getElementById("planit-task-toolbar");
      if (oldWrap) oldWrap.remove();
      syncToolbar();
      showToast("Switched to Team Member Mode");
    });
    GM_registerMenuCommand("🔄 Toggle Toolbar", function () {
      window.__planit_force_show = !window.__planit_force_show;
      if (window.__planit_force_show) currentChannel = "tasks";
      syncToolbar();
      showToast(window.__planit_force_show ? "Toolbar forced ON" : "Toolbar auto-mode");
    });
  }

  // 10. Debounced DOM observer for permanence
  let syncTimeout = null;
  function debouncedSync() {
    if (syncTimeout) return;
    syncTimeout = setTimeout(() => {
      syncTimeout = null;
      syncToolbar();
    }, 120);
  }

  const observer = new MutationObserver(() => {
    debouncedSync();
  });

  observer.observe(document.body, { childList: true, subtree: true });

  setInterval(syncToolbar, 1000);
  setTimeout(syncToolbar, 300);
})();
