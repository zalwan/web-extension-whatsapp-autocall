/* WhatsApp Web Auto-Redial content script */
(function () {
  "use strict";

  const END_CALL_SELECTORS = [
    '[data-icon="end-call"]',
    '[data-testid*="end-call"]',
    'button[aria-label*="End"]',
    'button[aria-label*="Hang up"]',
    'button[aria-label*="Akhiri"]',
    'button[aria-label*="Tutup"]'
  ];

  const VOICE_CALL_SELECTORS = [
    '[data-icon="audio-call"]',
    '[data-icon="voice-call"]',
    'button[aria-label*="Voice call"]',
    'button[aria-label*="Panggilan suara"]',
    'span[data-icon="audio-call"]'
  ];

  const VIDEO_CALL_SELECTORS = [
    '[data-icon="video-call"]',
    'button[aria-label*="Video call"]',
    'button[aria-label*="Panggilan video"]',
    'span[data-icon="video-call"]'
  ];

  let state = "IDLE"; // IDLE | CALLING | CONNECTED | COOLDOWN
  let settings = { enabled: true, delayMs: 5000, maxRetries: 0 };
  let retryCount = 0;
  let lastCallType = "voice"; // voice | video
  let lastCallButton = null;
  let manualStop = false;
  let redialTimer = null;
  let lastModalSeenAt = 0;
  let observer = null;

  function qsa(selectors) {
    for (const sel of selectors) {
      try {
        const nodes = document.querySelectorAll(sel);
        if (nodes && nodes.length) return Array.from(nodes);
      } catch (e) {}
    }
    return [];
  }

  function toClickable(el) {
    if (!el) return null;
    if (el.tagName === "BUTTON" || el.getAttribute("role") === "button") return el;
    const btn = el.closest ? el.closest('button, [role="button"]') : null;
    return btn || el;
  }

  function isVisible(el) {
    if (!el) return false;
    try {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    } catch (e) {
      return !!el.offsetParent;
    }
  }

  function qFirst(selectors) {
    const arr = qsa(selectors);
    return arr.length ? arr[0] : null;
  }

  function qClickable(selectors) {
    return toClickable(qFirst(selectors));
  }

  function findByKeyword(root, keywords) {
    const nodes = Array.from((root || document).querySelectorAll('button, [role="button"]'));
    for (const btn of nodes) {
      const hay = ((btn.getAttribute("aria-label") || "") + " " + (btn.getAttribute("title") || "") + " " + (btn.innerHTML || "")).toLowerCase();
      if (keywords.some((k) => hay.includes(k))) return btn;
    }
    // also spans with data-icon
    const spans = Array.from((root || document).querySelectorAll("span[data-icon], i[data-icon]"));
    for (const sp of spans) {
      const icon = (sp.getAttribute("data-icon") || "").toLowerCase();
      if (keywords.some((k) => icon.includes(k))) {
        const btn = sp.closest('button, [role="button"]');
        if (btn) return btn;
      }
    }
    return null;
  }

  function findEndCallButton() {
    const direct = qClickable(END_CALL_SELECTORS);
    if (direct) return direct;
    return findByKeyword(document, ["end-call", "end call", "hang up", "hangup", "akhiri", "tutup panggilan"]);
  }

  function hasCallModal() {
    return !!findEndCallButton();
  }

  function isConnected() {
    const modal = findEndCallButton();
    if (!modal) return false;
    // scope search to modal's container
    let root = modal.parentElement;
    for (let i = 0; i < 6 && root; i++) {
      root = root.parentElement;
    }
    root = root || document.body;
    const text = (root.innerText || "") + " " + (modal.innerText || "");
    return /\b\d{1,2}:\d{2}\b/.test(text);
  }

  function loadSettings() {
    try {
      chrome.storage.local.get(["enabled", "delayMs", "maxRetries"], (res) => {
        if (chrome.runtime.lastError) return;
        settings.enabled = res.enabled !== false;
        settings.delayMs = typeof res.delayMs === "number" ? res.delayMs : 5000;
        settings.maxRetries = typeof res.maxRetries === "number" ? res.maxRetries : 0;
      });
    } catch (e) {}
  }

  function notifyPopup() {
    try {
      chrome.runtime.sendMessage({ type: "STATUS", state, retryCount, lastCallType });
    } catch (e) {}
  }

  function clearRedial() {
    if (redialTimer) {
      clearTimeout(redialTimer);
      redialTimer = null;
    }
  }

  function scheduleRedial() {
    clearRedial();
    if (!settings.enabled) return;
    if (manualStop) return;
    if (settings.maxRetries > 0 && retryCount >= settings.maxRetries) {
      console.log("[WA-AutoRedial] max retries reached, stopping");
      state = "IDLE";
      retryCount = 0;
      notifyPopup();
      return;
    }
    const delay = Math.max(1000, settings.delayMs || 5000);
    console.log(`[WA-AutoRedial] redial in ${delay}ms (retry #${retryCount + 1})`);
    redialTimer = setTimeout(() => {
      doRedial();
    }, delay);
    state = "COOLDOWN";
    notifyPopup();
  }

  function doRedial() {
    if (!settings.enabled) { state = "IDLE"; return; }
    let btn = null;
    if (lastCallButton && document.contains(lastCallButton)) {
      btn = lastCallButton;
    }
    if (!btn) {
      const selectors = lastCallType === "video" ? VIDEO_CALL_SELECTORS : VOICE_CALL_SELECTORS;
      btn = qClickable(selectors);
    }
    if (!btn) {
      const keys = lastCallType === "video"
        ? ["video-call", "video call", "panggilan video"]
        : ["audio-call", "voice call", "voice-call", "audio call", "panggilan suara", "panggilan audio"];
      btn = findByKeyword(document, keys);
    }
    if (btn) {
      try { btn.click(); } catch (e) { console.warn(e); }
      retryCount += 1;
      state = "CALLING";
      lastModalSeenAt = Date.now();
      console.log("[WA-AutoRedial] redialed", lastCallType, "retry", retryCount);
    } else {
      console.warn("[WA-AutoRedial] call button not found, aborting");
      try {
        const icons = Array.from(new Set(Array.from(document.querySelectorAll("[data-icon]")).map((n) => n.getAttribute("data-icon"))));
        alert("WA-AutoRedial: call button not found. data-icons: " + icons.join(", "));
      } catch (e) {}
      state = "IDLE";
    }
    notifyPopup();
  }

  function handleModalChange() {
    const modal = hasCallModal();
    const endedByButton = (!modal) && state === "CALLING" && lastCallButton && document.contains(lastCallButton) && isVisible(lastCallButton);

    if (modal) {
      // in call
      if (!manualStop && (state === "IDLE" || state === "COOLDOWN")) {
        const wasCooldown = state === "COOLDOWN";
        state = "CALLING";
        lastModalSeenAt = Date.now();
        if (!wasCooldown) retryCount = 0;
        notifyPopup();
      }
      if (isConnected()) {
        if (state !== "CONNECTED") {
          state = "CONNECTED";
          retryCount = 0;
          console.log("[WA-AutoRedial] connected");
          notifyPopup();
        }
      }
    } else if (endedByButton) {
      console.log("[WA-AutoRedial] call ended (button visible) -> no answer");
      scheduleRedial();
    } else if (state === "CALLING") {
      // modal gone -> no answer
      console.log("[WA-AutoRedial] call ended without connect -> no answer");
      scheduleRedial();
    } else if (state === "CONNECTED") {
      state = "IDLE";
      retryCount = 0;
      console.log("[WA-AutoRedial] call finished");
      notifyPopup();
    }
  }

  // track which call type user clicked
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!t) return;
    const btn = t.closest ? t.closest('button, [role="button"]') : null;
    const node = btn || t;
    const hay = ((node.getAttribute && node.getAttribute("aria-label")) || "") + " " + (node.innerHTML || "") + " " + (node.outerHTML || "");
    if (/call|audio|video|phone|panggil/i.test(hay)) {
      lastCallButton = node;
      manualStop = false;
    }
    // voice
    for (const sel of VOICE_CALL_SELECTORS) {
      try { if (node.matches && node.matches(sel)) { lastCallType = "voice"; } } catch (e) {}
      try { if (node.querySelector && node.querySelector(sel)) { lastCallType = "voice"; } } catch (e) {}
    }
    for (const sel of VIDEO_CALL_SELECTORS) {
      try { if (node.matches && node.matches(sel)) { lastCallType = "video"; } } catch (e) {}
      try { if (node.querySelector && node.querySelector(sel)) { lastCallType = "video"; } } catch (e) {}
    }
    // also aria-label contains
    const label = (node.getAttribute && node.getAttribute("aria-label")) || "";
    const html = (node.innerHTML || "") + " " + (node.outerHTML || "");
    if (/video/i.test(label) || /video/i.test(html)) lastCallType = "video";
    if (/voice|audio/i.test(label) || /audio/i.test(html)) lastCallType = "voice";
  }, true);

  // observe
  function startObserver() {
    if (observer) return;
    observer = new MutationObserver(() => {
      handleModalChange();
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    // initial
    handleModalChange();
  }

  // settings changes
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes.enabled) {
        settings.enabled = changes.enabled.newValue !== false;
        if (settings.enabled) manualStop = false;
      }
      if (changes.delayMs) settings.delayMs = changes.delayMs.newValue;
      if (changes.maxRetries) settings.maxRetries = changes.maxRetries.newValue;
      if (!settings.enabled) {
        clearRedial();
        state = "IDLE";
        notifyPopup();
      }
    });
  } catch (e) {}

  // messages from popup
  try {
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (msg && msg.type === "GET_STATUS") {
        sendResponse({ state, retryCount, lastCallType, enabled: settings.enabled });
        return true;
      }
      if (msg && msg.type === "STOP") {
        clearRedial();
        state = "IDLE";
        retryCount = 0;
        manualStop = true;
        notifyPopup();
        sendResponse({ ok: true });
        return true;
      }
      if (msg && msg.type === "RESET_COUNTER") {
        retryCount = 0;
        notifyPopup();
        sendResponse({ ok: true });
        return true;
      }
      if (msg && msg.type === "REDIAL_NOW") {
        doRedial();
        sendResponse({ ok: true });
        return true;
      }
    });
  } catch (e) {}

  // init
  loadSettings();
  setTimeout(() => {
    loadSettings();
    startObserver();
    // debug: list available data-icon values to help tune selectors
    try {
      const icons = new Set();
      document.querySelectorAll("[data-icon]").forEach((n) => icons.add(n.getAttribute("data-icon")));
      console.log("[WA-AutoRedial] available data-icons:", Array.from(icons));
    } catch (e) {}
  }, 1500);

  console.log("[WA-AutoRedial] content script loaded");
})();
