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

async function copyAndShowPageToast(tabId, message, type, text = '') {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['injected/copy-and-toast.js'],
  });
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: (msg, toastType, cookieText) => {
      return globalThis.copyAndShowToast(msg, toastType, cookieText);
    },
    args: [message, type, text],
  });
  return result;
}

async function extractCookiesFromTab(tab) {
  if (isRestrictedUrl(tab.url)) {
    return { ok: false, error: 'restricted' };
  }

  try {
    const { text, count } = await getCookieString(tab.url);

    if (count === 0) {
      await copyAndShowPageToast(
        tab.id,
        '当前页面没有可提取的 Cookie',
        'warning'
      );
      return { ok: false, error: 'empty' };
    }

    const copied = await copyAndShowPageToast(
      tab.id,
      '提取并复制 Cookie 成功',
      'success',
      text
    );
    return copied ? { ok: true, count } : { ok: false, error: 'copy_failed' };
  } catch (err) {
    console.error('Cookie提取失败:', err);
    try {
      await copyAndShowPageToast(tab.id, '提取失败，请刷新后重试', 'error');
    } catch {
      showBadge(tab.id, '!', '#f44336');
    }
    return { ok: false, error: 'failed' };
  }
}

initKeepalive();

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || isRestrictedUrl(tab.url)) {
    if (tab.id) {
      showBadge(tab.id, '!', '#f44336');
    }
    return;
  }

  await extractCookiesFromTab(tab);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  return handleKeepaliveMessage(message, sendResponse);
});
