const STORAGE_KEYS = {
  lastStatus: 'lastStatus',
  lastError: 'lastError',
  lastKeepaliveAt: 'lastKeepaliveAt',
};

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

async function loadStatus() {
  const data = await chrome.storage.local.get(null);
  renderStatus(data);
}

runNowBtn.addEventListener('click', () => {
  runNowBtn.disabled = true;
  runNowBtn.textContent = '执行中…';
  chrome.runtime.sendMessage({ type: 'runNow' }, () => {
    setTimeout(() => {
      runNowBtn.disabled = false;
      runNowBtn.textContent = '立即保活';
      loadStatus();
    }, 500);
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local') {
    chrome.storage.local.get(null).then(renderStatus);
  }
});

loadStatus();
