const ALARM_NAME = 'keepalive';
const INTERVAL_MINUTES = 8;
const LEGACY_SETTING_KEYS = ['enabled', 'intervalMinutes'];
const STORAGE_KEYS = {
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
  const loggedIn = await isLoggedIn();
  if (!loggedIn) {
    await saveStatus('skipped', '未登录数据银行，请先打开网页登录');
    return;
  }

  await refreshProjectContext();
}

async function scheduleAlarm() {
  await chrome.alarms.clear(ALARM_NAME);
  await chrome.alarms.create(ALARM_NAME, {
    periodInMinutes: INTERVAL_MINUTES,
  });
}

async function scheduleKeepalive({ runImmediately = false } = {}) {
  await scheduleAlarm();
  if (runImmediately) {
    await runKeepaliveCycle();
  }
}

export function handleKeepaliveMessage(message, sendResponse) {
  if (message?.type === 'runNow') {
    runKeepaliveCycle().then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
}

export function initKeepalive() {
  chrome.runtime.onInstalled.addListener(() => {
    chrome.storage.local.remove(LEGACY_SETTING_KEYS).then(() => {
      scheduleKeepalive({ runImmediately: true });
    });
  });

  chrome.runtime.onStartup.addListener(() => {
    scheduleKeepalive({ runImmediately: false });
  });

  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM_NAME) {
      runKeepaliveCycle();
    }
  });
}
