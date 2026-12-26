// Background service worker
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(["enabled", "delayMs", "maxRetries"], (res) => {
    const defaults = {};
    if (res.enabled === undefined) defaults.enabled = false;
    if (res.delayMs === undefined) defaults.delayMs = 5000;
    if (res.maxRetries === undefined) defaults.maxRetries = 0;
    if (Object.keys(defaults).length) chrome.storage.local.set(defaults);
  });
});

// Relay messages from popup to active tab content script
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && (msg.type === "GET_STATUS" || msg.type === "STOP" || msg.type === "RESET_COUNTER" || msg.type === "REDIAL_NOW")) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || !tabs.length) { sendResponse({ error: "no tab" }); return; }
      chrome.tabs.sendMessage(tabs[0].id, msg, (resp) => {
        if (chrome.runtime.lastError) {
          sendResponse({ error: chrome.runtime.lastError.message });
        } else {
          sendResponse(resp);
        }
      });
    });
    return true;
  }
});
