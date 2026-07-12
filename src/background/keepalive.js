const ALARM_NAME = 'keepalive';
const DEFAULT_INTERVAL = 8;
const STORAGE_KEYS = {
  enabled: 'enabled',
  intervalMinutes: 'intervalMinutes',
  lastStatus: 'lastStatus',
  lastError: 'lastError',
  lastKeepaliveAt: 'lastKeepaliveAt',
  lastLoginCheck: 'lastLoginCheck',
};

const HOME_URL = 'https://databank.tmall.com/';
const SMARTAPI = 'https://databank.tmall.com/api/smartapi';

const FETCH_OPTS = {
  credentials: 'include',
  cache: 'no-store',
};

function apiHeaders() {
  return {
    accept: '*/*',
    'x-requested-with': 'XMLHttpRequest',
  };
}

async function getSettings() {
  const data = await chrome.storage.local.get({
    [STORAGE_KEYS.enabled]: true,
    [STORAGE_KEYS.intervalMinutes]: DEFAULT_INTERVAL,
  });
  return {
    enabled: data[STORAGE_KEYS.enabled],
    intervalMinutes: data[STORAGE_KEYS.intervalMinutes],
  };
}

async function saveStatus(status, errorMessage = '') {
  await chrome.storage.local.set({
    [STORAGE_KEYS.lastStatus]: status,
    [STORAGE_KEYS.lastError]: errorMessage,
    [STORAGE_KEYS.lastKeepaliveAt]: Date.now(),
  });
}

async function isLoggedIn() {
  try {
    const url = `${SMARTAPI}?path=${encodeURIComponent('/api/v1/account/info')}`;
    const resp = await fetch(url, {
      ...FETCH_OPTS,
      headers: apiHeaders(),
    });
    if (!resp.ok) {
      await chrome.storage.local.set({
        [STORAGE_KEYS.lastLoginCheck]: 'not_logged_in',
      });
      return false;
    }
    const data = await resp.json();
    const ok = data.success === true || data.data != null;
    await chrome.storage.local.set({
      [STORAGE_KEYS.lastLoginCheck]: ok ? 'logged_in' : 'not_logged_in',
    });
    return ok;
  } catch (e) {
    await chrome.storage.local.set({
      [STORAGE_KEYS.lastLoginCheck]: 'error',
    });
    return false;
  }
}

async function refreshProjectContext() {
  try {
    const homeResp = await fetch(HOME_URL, FETCH_OPTS);
    if (!homeResp.ok) {
      await saveStatus('failed', `首页 HTTP ${homeResp.status}`);
      return false;
    }

    const projectUrl = `${SMARTAPI}?path=${encodeURIComponent('/api/v1/user/getSaasProjectInSameDepartment')}`;
    const resp = await fetch(projectUrl, {
      ...FETCH_OPTS,
      headers: apiHeaders(),
    });
    if (!resp.ok) {
      await saveStatus('failed', `项目接口 HTTP ${resp.status}`);
      return false;
    }

    const data = await resp.json();
    if (data.data != null || data.errCode === 0) {
      await saveStatus('success', '');
      return true;
    }

    const errMsg = data.errMsg || data.message || '未知错误';
    await saveStatus('failed', errMsg);
    return false;
  } catch (e) {
    await saveStatus('failed', String(e.message || e));
    return false;
  }
}

async function runKeepaliveCycle() {
  const { enabled } = await getSettings();
  if (!enabled) {
    return;
  }

  const loggedIn = await isLoggedIn();
  if (!loggedIn) {
    await saveStatus('skipped', '未登录数据银行，请先打开网页登录');
    return;
  }

  await refreshProjectContext();
}

async function scheduleAlarm(intervalMinutes) {
  await chrome.alarms.clear(ALARM_NAME);
  const minutes = Math.max(1, Number(intervalMinutes) || DEFAULT_INTERVAL);
  await chrome.alarms.create(ALARM_NAME, { periodInMinutes: minutes });
}

async function applySettingsAndMaybeRun({ runImmediately = false } = {}) {
  const { enabled, intervalMinutes } = await getSettings();
  if (!enabled) {
    await chrome.alarms.clear(ALARM_NAME);
    return;
  }
  await scheduleAlarm(intervalMinutes);
  if (runImmediately) {
    await runKeepaliveCycle();
  }
}

export function handleKeepaliveMessage(message, sendResponse) {
  if (message?.type === 'getStatus') {
    chrome.storage.local.get(null).then((data) => sendResponse(data));
    return true;
  }
  if (message?.type === 'setEnabled') {
    chrome.storage.local
      .set({ [STORAGE_KEYS.enabled]: !!message.enabled })
      .then(() => {
        applySettingsAndMaybeRun({ runImmediately: message.enabled });
        sendResponse({ ok: true });
      });
    return true;
  }
  if (message?.type === 'setInterval') {
    const minutes = Math.max(
      1,
      Number(message.intervalMinutes) || DEFAULT_INTERVAL
    );
    chrome.storage.local
      .set({ [STORAGE_KEYS.intervalMinutes]: minutes })
      .then(() => {
        applySettingsAndMaybeRun({ runImmediately: false });
        sendResponse({ ok: true });
      });
    return true;
  }
  if (message?.type === 'runNow') {
    runKeepaliveCycle().then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
}

export function initKeepalive() {
  chrome.runtime.onInstalled.addListener(() => {
    applySettingsAndMaybeRun({ runImmediately: true });
  });

  chrome.runtime.onStartup.addListener(() => {
    applySettingsAndMaybeRun({ runImmediately: false });
  });

  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM_NAME) {
      runKeepaliveCycle();
    }
  });
}
