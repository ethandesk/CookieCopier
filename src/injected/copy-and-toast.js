const TOAST_DISPLAY_MS = 1500;
const TOAST_FADE_MS = 500;

const TOAST_COLORS = {
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#f44336',
};

function copyAndShowToast(message, type, text) {
  function fallbackCopy(value) {
    const textArea = document.createElement('textarea');
    textArea.value = value;
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      document.execCommand('copy');
    } catch (err) {
      console.error('无法复制', err);
    }
    document.body.removeChild(textArea);
  }

  if (text) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  const toast = document.createElement('div');
  toast.textContent = message;

  Object.assign(toast.style, {
    position: 'fixed',
    top: '20px',
    left: '50%',
    transform: 'translateX(-50%)',
    backgroundColor: TOAST_COLORS[type] || TOAST_COLORS.success,
    color: 'white',
    padding: '10px 20px',
    borderRadius: '5px',
    boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
    zIndex: '999999',
    fontSize: '14px',
    fontFamily: 'sans-serif',
    opacity: '0',
    transition: 'opacity 0.5s ease',
  });

  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    toast.style.opacity = '1';
  });

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => {
      if (document.body.contains(toast)) {
        document.body.removeChild(toast);
      }
    }, TOAST_FADE_MS);
  }, TOAST_DISPLAY_MS);
}
