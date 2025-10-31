// service-worker.js

chrome.runtime.onInstalled.addListener(() => {
  console.log("Easy Mail Extension Installed");
});

chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId });
});


chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  if (!tab.url || info.status !== "complete") return;

  // Enables the side panel on mail.google.com
  if (tab.url.includes('mail.google.com')) {
    await chrome.sidePanel.setOptions({
      tabId,
      path: 'src/side-panel/side-panel.html',
      enabled: true
    });
  } else {
    // Disables the side panel on all other sites
    await chrome.sidePanel.setOptions({
      tabId,
      enabled: false
    });
  }
});
