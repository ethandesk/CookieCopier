import { getCookieString } from './cookie-reader.js';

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

async function showPageToast(tabId, message, type, text) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['injected/copy-and-toast.js'],
  });
  await chrome.scripting.executeScript({
    target: { tabId },
    func: (msg, toastType, copyText) => {
      copyAndShowToast(msg, toastType, copyText);
    },
    args: [message, type, text ?? ''],
  });
}

chrome.action.onClicked.addListener(async (tab) => {
  if (isRestrictedUrl(tab.url)) {
    showBadge(tab.id, '!', '#f44336');
    return;
  }

  try {
    const { text, count } = await getCookieString(tab.url);

    if (count === 0) {
      await showPageToast(tab.id, '当前页面没有可提取的 Cookie', 'warning', '');
      return;
    }

    await showPageToast(tab.id, '提取并复制Cookie成功', 'success', text);
  } catch (err) {
    console.error('Cookie提取失败:', err);
    try {
      await showPageToast(tab.id, '提取失败，请刷新后重试', 'error', '');
    } catch {
      showBadge(tab.id, '!', '#f44336');
    }
  }
});
