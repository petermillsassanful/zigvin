function isNotificationEnabled(type) {
  try {
    const prefs = JSON.parse(
      localStorage.getItem('zigvin_preferences') || '{}'
    );
    
    const typeMap = {
      'order': 'orderUpdates',
      'deals': 'weeklyDeals', 
      'stock': 'backInStock',
      'security': 'securityAlerts',
      'arrivals': 'newArrivals'
    };
    
    const prefKey = typeMap[type];
    if (!prefKey) return true; // Always show if no mapping
    
    // Default ON for orders and security
    const defaultOn = ['orderUpdates', 'securityAlerts'];
    return prefs[prefKey] !== undefined
      ? prefs[prefKey]
      : defaultOn.includes(prefKey);
  } catch {
    return true;
  }
}

const icons = {
  success: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>',
  error: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m18 6-12 12M6 6l12 12"/></svg>',
  warning: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v5m0 3h.01"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>'
};

export const showToast = (message, type = 'info', notifTypeOrDuration = 4000, explicitNotifType = null) => {
  let duration = 4000;
  let notifType = explicitNotifType;
  if (typeof notifTypeOrDuration === 'string') {
    notifType = notifTypeOrDuration;
  } else if (typeof notifTypeOrDuration === 'number') {
    duration = notifTypeOrDuration;
  }

  if (notifType && !isNotificationEnabled(notifType)) {
    return null;
  }

  const container = document.getElementById('toast-container');
  if (!container) return null;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  const icon = document.createElement('span'); icon.className = 'toast-icon'; icon.innerHTML = icons[type] ?? icons.info;
  const text = document.createElement('p'); text.className = 'toast-message'; text.textContent = String(message);
  const close = document.createElement('button'); close.className = 'toast-close'; close.type = 'button'; close.setAttribute('aria-label', 'Dismiss notification'); close.textContent = '×';
  const dismiss = () => { toast.classList.add('is-leaving'); toast.addEventListener('animationend', () => toast.remove(), { once: true }); setTimeout(() => toast.remove(), 300); };
  close.addEventListener('click', dismiss); toast.append(icon, text, close); container.append(toast);
  if (duration > 0) setTimeout(dismiss, duration);
  return toast;
};

if (typeof window !== 'undefined') {
  window.isNotificationEnabled = isNotificationEnabled;
  window.ZigvinToast = {
    show: (msg, style = 'info', notifType = null) => showToast(msg, style, notifType)
  };
  window.addEventListener('storage:error', () => showToast('Storage is unavailable. Some features may not be saved.', 'error'));
}

export { isNotificationEnabled };
export default showToast;
