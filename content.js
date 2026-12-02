// WebSouls Task Automation Suite - Built by Umar Gujjar
// Content Script for PlanIt (https://planit.pk/)
(function () {
  "use strict";

  const TASKS_ROOM_ID = "6af5a0d4a728187df0773c55";
  const TASK_TEMPLATE = "Task: \nProject: \nAssign: \nTime: \nDescription: ";

  // Track active channel state - latched to "tasks" by default
  let currentChannel = "tasks";
  let toolbarElement = null;

  // Inline SVG icons (clean, sharp, zero emojis)
  const ICONS = {
    task: `<svg class="planit-svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect><line x1="12" y1="11" x2="12" y2="17"></line><line x1="9" y1="14" x2="15" y2="14"></line></svg>`,
    filter: `<svg class="planit-svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line></svg>`,
    check: `<svg class="planit-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#00b874" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`
  };

  // Toast feedback helper
  let toastEl = null;
  function showToast(message) {
    try {
      if (!document.body) return;
      if (!toastEl) {
        toastEl = document.createElement("div");
        toastEl.className = "planit-task-toast";
        document.body.appendChild(toastEl);
      }
      toastEl.innerHTML = `${ICONS.check} <span>${message}</span>`;
      toastEl.classList.add("show");
      setTimeout(() => {
        if (toastEl) toastEl.classList.remove("show");
      }, 2200);
    } catch (e) {}
  }

  // 1. Role detection: Defaults to Team Lead (Umar Gujjar) unless explicitly member
  function detectIsTeamLead() {
    try {
      // Check explicit setting saved via popup or localStorage
      const savedRole = localStorage.getItem("planit_role");
      if (savedRole === "member") return false;
      if (savedRole === "lead") return true;

      // Auto-detect member if email in storage is Wahab, Huma, Shareef
      const allLs = JSON.stringify(localStorage).toLowerCase();
      if (allLs.includes("wahab@") || allLs.includes("huma@") || allLs.includes("shareef@")) {
        return false;
      }
    } catch (e) {}

    // Default to Team Lead (Umar Gujjar mode)
    return true;
  }

  // 2. Locate the PlanIt chat typing input box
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

  // Insert standard 5-field Task Template into chat input
  function insertTaskTemplate() {
    try {
      const inputEl = findChatInput();
      if (!inputEl) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(TASK_TEMPLATE).then(() => {
            showToast("Task Template copied to clipboard!");
          }).catch(() => {});
        }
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
    } catch (e) {}
  }

  // Send a bot command into chat
  function sendBotCommand(commandText, label) {
    try {
      const inputEl = findChatInput();
      if (!inputEl) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(commandText).then(() => {
            showToast(`Copied ${commandText} to clipboard!`);
          }).catch(() => {});
        }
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
        try {
          let sent = false;
          const form = inputEl.closest("form");
          if (form) {
            const btn = form.querySelector('button[type="submit"], .send-btn, .btn-send');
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
        } catch (e) {}
      }, 80);
    } catch (e) {}
  }

  // 3. Build the single-line compact toolbar element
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

  // 4. Ensure Toolbar is attached and visible in chat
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

  // 5. Global Real-time Click Listener: ONLY switch away from tasks when clicking another room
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

  // 6. Keyboard shortcut listener: Alt + T
  document.addEventListener("keydown", function (e) {
    try {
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
    } catch (err) {}
  });

  // 7. Message listener from popup (force-toggle & setRole)
  try {
    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
        try {
          if (msg.action === "toggleToolbar") {
            window.__planit_force_show = !window.__planit_force_show;
            if (window.__planit_force_show) {
              currentChannel = "tasks";
            }
            syncToolbar();
            showToast(window.__planit_force_show ? "Toolbar forced ON" : "Toolbar auto-mode");
            sendResponse({ success: true, forceShow: window.__planit_force_show });
          } else if (msg.action === "setRole") {
            try {
              localStorage.setItem("planit_role", msg.role);
            } catch (e) {}
            const oldWrap = document.getElementById("planit-task-toolbar");
            if (oldWrap) oldWrap.remove();
            syncToolbar();
            showToast(`Role switched to ${msg.role === "lead" ? "Team Lead" : "Team Member"}`);
            sendResponse({ success: true });
          }
        } catch (err) {}
      });
    }
  } catch (err) {}

  // 8. Debounced DOM observer to guarantee toolbar permanence without flickering
  let syncTimeout = null;
  function debouncedSync() {
    if (syncTimeout) return;
    syncTimeout = setTimeout(() => {
      syncTimeout = null;
      syncToolbar();
    }, 120);
  }

  try {
    if (document.body) {
      const observer = new MutationObserver(() => {
        debouncedSync();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  } catch (err) {}

  setInterval(syncToolbar, 1000);
  setTimeout(syncToolbar, 300);
})();
