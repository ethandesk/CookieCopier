import { getCookieString } from './cookie-reader.js';
import { handleKeepaliveMessage, initKeepalive } from './keepalive.js';

const BADGE_CLEAR_MS = 2000;

const RESTRICTED_PREFIXES = [
  'chrome://',
  'edge://',
  'chrome-extension://',
  'devtools://',
];

function isRestrictedUrl(url) {
  if (!url) {
    return true;
  }
  return RESTRICTED_PREFIXES.some((prefix) => url.startsWith(prefix));
}

function showBadge(tabId, text, color) {
  chrome.action.setBadgeText({ text, tabId });
  chrome.action.setBadgeBackgroundColor({ color, tabId });
  setTimeout(() => {
    chrome.action.setBadgeText({ text: '', tabId });
  }, BADGE_CLEAR_MS);
}

async function showPageToast(tabId, message, type) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['injected/copy-and-toast.js'],
  });
  await chrome.scripting.executeScript({
    target: { tabId },
    func: (msg, toastType) => {
      showToast(msg, toastType);
    },
    args: [message, type],
  });
}

async function extractCookiesFromTab(tab) {
  if (isRestrictedUrl(tab.url)) {
    return { ok: false, error: 'restricted' };
  }

  try {
    const { text, count } = await getCookieString(tab.url);

    if (count === 0) {
      await showPageToast(tab.id, '当前页面没有可提取的 Cookie', 'warning');
      return { ok: false, error: 'empty' };
    }

    return { ok: true, count, text };
  } catch (err) {
    console.error('Cookie提取失败:', err);
    try {
      await showPageToast(tab.id, '提取失败，请刷新后重试', 'error');
    } catch {
      showBadge(tab.id, '!', '#f44336');
    }
    return { ok: false, error: 'failed' };
  }
}

initKeepalive();

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'extractCookie') {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      const tab = tabs[0];
      if (!tab?.id) {
        sendResponse({ ok: false, error: 'no_tab' });
        return;
      }
      const result = await extractCookiesFromTab(tab);
      sendResponse(result);
    });
    return true;
  }

  if (message?.type === 'showCopyToast') {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      const tab = tabs[0];
      if (!tab?.id || isRestrictedUrl(tab.url)) {
        sendResponse({ ok: false });
        return;
      }
      try {
        await showPageToast(tab.id, '提取并复制 Cookie 成功', 'success');
        sendResponse({ ok: true });
      } catch {
        sendResponse({ ok: false });
      }
    });
    return true;
  }

  return handleKeepaliveMessage(message, sendResponse);
});
