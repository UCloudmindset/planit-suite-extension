// PlanIt Task Helper - Popup Logic
document.addEventListener("DOMContentLoaded", function () {
  // 1. Role Mode Switcher (Team Lead vs Team Member)
  const roleSelect = document.getElementById("roleSelect");
  if (roleSelect) {
    const savedRole = localStorage.getItem("planit_role") || "lead";
    roleSelect.value = savedRole;
    roleSelect.addEventListener("change", function () {
      const newRole = roleSelect.value;
      localStorage.setItem("planit_role", newRole);
      if (typeof chrome !== "undefined" && chrome.tabs && chrome.tabs.query) {
        chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
          if (tabs[0] && tabs[0].id) {
            chrome.tabs.sendMessage(tabs[0].id, { action: "setRole", role: newRole });
          }
        });
      }
    });
  }

  // 2. Copy Task Template
  const copyBtn = document.getElementById("copyBtn");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      const template = "Task: \nProject: \nAssign: \nTime: \nDescription: ";
      navigator.clipboard.writeText(template).then(() => {
        const originalHtml = copyBtn.innerHTML;
        copyBtn.innerHTML = `
          <svg class="svg-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          Copied to Clipboard!
        `;
        copyBtn.style.background = "#008f5a";
        setTimeout(() => {
          copyBtn.innerHTML = originalHtml;
          copyBtn.style.background = "#00b874";
        }, 1800);
      });
    });
  }

  // 3. Force Show / Toggle Toolbar in Active Tab
  const toggleBtn = document.getElementById("toggleBtn");
  if (toggleBtn) {
    toggleBtn.addEventListener("click", function () {
      if (typeof chrome !== "undefined" && chrome.tabs && chrome.tabs.query) {
        chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
          if (tabs[0] && tabs[0].id) {
            chrome.tabs.sendMessage(tabs[0].id, { action: "toggleToolbar" }, function (res) {
              const originalHtml = toggleBtn.innerHTML;
              toggleBtn.innerHTML = `
                <svg class="svg-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#00b874" stroke-width="2.5">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                Toolbar Toggled!
              `;
              setTimeout(() => {
                toggleBtn.innerHTML = originalHtml;
              }, 1500);
            });
          }
        });
      }
    });
  }
});
