const STORAGE_KEYS = {
  enabled: 'enabled',
  intervalMinutes: 'intervalMinutes',
  lastStatus: 'lastStatus',
  lastError: 'lastError',
  lastKeepaliveAt: 'lastKeepaliveAt',
};

const extractBtn = document.getElementById('extractCookie');
const tabHintEl = document.getElementById('tabHint');
const extractFeedbackEl = document.getElementById('extractFeedback');
const enabledEl = document.getElementById('enabled');
const intervalEl = document.getElementById('interval');
const lastTimeEl = document.getElementById('lastTime');
const lastResultEl = document.getElementById('lastResult');
const errorLineEl = document.getElementById('errorLine');
const runNowBtn = document.getElementById('runNow');

function formatTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function statusLabel(status) {
  switch (status) {
    case 'success':
      return { text: '成功', className: 'status-success' };
    case 'failed':
      return { text: '失败', className: 'status-failed' };
    case 'skipped':
      return { text: '已跳过', className: 'status-skipped' };
    default:
      return { text: status || '—', className: '' };
  }
}

function renderStatus(data) {
  lastTimeEl.textContent = formatTime(data[STORAGE_KEYS.lastKeepaliveAt]);

  const { text, className } = statusLabel(data[STORAGE_KEYS.lastStatus]);
  lastResultEl.textContent = text;
  lastResultEl.className = className;

  const err = data[STORAGE_KEYS.lastError];
  if (err) {
    errorLineEl.textContent = err;
    errorLineEl.hidden = false;
  } else {
    errorLineEl.hidden = true;
    errorLineEl.textContent = '';
  }
}

function showExtractFeedback(text, type) {
  extractFeedbackEl.textContent = text;
  extractFeedbackEl.className = `extract-feedback ${type}`;
  extractFeedbackEl.hidden = false;
}

function hideExtractFeedback() {
  extractFeedbackEl.hidden = true;
  extractFeedbackEl.textContent = '';
  extractFeedbackEl.className = 'extract-feedback';
}

async function loadTabHint() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url) {
    tabHintEl.textContent = '当前标签页不可用';
    return;
  }
  try {
    const { hostname } = new URL(tab.url);
    tabHintEl.textContent = `当前页：${hostname}`;
  } catch {
    tabHintEl.textContent = '当前页：受限页面';
  }
}

async function loadSettings() {
  const data = await chrome.storage.local.get({
    [STORAGE_KEYS.enabled]: true,
    [STORAGE_KEYS.intervalMinutes]: 8,
  });
  enabledEl.checked = data[STORAGE_KEYS.enabled];
  intervalEl.value = String(data[STORAGE_KEYS.intervalMinutes]);
  renderStatus(data);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      document.body.removeChild(textArea);
    }
  }
}

extractBtn.addEventListener('click', () => {
  hideExtractFeedback();
  extractBtn.disabled = true;
  extractBtn.textContent = '提取中…';
  chrome.runtime.sendMessage({ type: 'extractCookie' }, async (result) => {
    if (chrome.runtime.lastError) {
      showExtractFeedback('提取失败，请刷新后重试', 'error');
    } else if (result?.ok) {
      if (await copyText(result.text)) {
        chrome.runtime.sendMessage({ type: 'showCopyToast' });
        showExtractFeedback(`已复制 ${result.count} 条 Cookie`, 'success');
      } else {
        showExtractFeedback('复制失败，请检查浏览器剪贴板权限', 'error');
      }
    } else if (result?.error === 'restricted') {
      showExtractFeedback('当前页面不支持提取', 'warning');
    } else if (result?.error === 'empty') {
      showExtractFeedback('当前页面没有可提取的 Cookie', 'warning');
    } else {
      showExtractFeedback('提取失败，请刷新后重试', 'error');
    }

    extractBtn.disabled = false;
    extractBtn.textContent = '提取当前标签页 Cookie';
  });
});

enabledEl.addEventListener('change', () => {
  chrome.runtime.sendMessage(
    { type: 'setEnabled', enabled: enabledEl.checked },
    () => loadSettings()
  );
});

intervalEl.addEventListener('change', () => {
  chrome.runtime.sendMessage(
    { type: 'setInterval', intervalMinutes: Number(intervalEl.value) },
    () => loadSettings()
  );
});

runNowBtn.addEventListener('click', () => {
  runNowBtn.disabled = true;
  runNowBtn.textContent = '执行中…';
  chrome.runtime.sendMessage({ type: 'runNow' }, () => {
    setTimeout(() => {
      runNowBtn.disabled = false;
      runNowBtn.textContent = '立即保活';
      loadSettings();
    }, 500);
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local') {
    chrome.storage.local.get(null).then(renderStatus);
  }
});

loadTabHint();
loadSettings();
