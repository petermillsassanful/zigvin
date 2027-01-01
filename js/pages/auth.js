import { runPageInit } from '../core/page-safety.js';
import ZigvinStore, { getStorageItem, removeStorageItem, setStorageItem } from '../core/store.js';
import { apiPost } from '../core/api.js';
import { showToast } from '../components/toast.js';
import { initCookieConsent } from '../components/cookie-consent.js';

const $ = (selector) => document.querySelector(selector);

function addError(input, message) {
  if (!input) return;
  input.setAttribute('aria-invalid', 'true');
  let error = input.parentElement.querySelector('.form-error');
  if (!error) {
    error = document.createElement('p');
    error.className = 'form-error';
    input.parentElement.append(error);
  }
  error.textContent = message;
}

function clearError(input) {
  input?.removeAttribute('aria-invalid');
  input?.parentElement.querySelector('.form-error')?.remove();
}

function shake(form) {
  const card = form.closest('.auth-form-wrap');
  card?.classList.remove('is-shaking');
  void card?.offsetWidth;
  card?.classList.add('is-shaking');
  window.setTimeout(() => card?.classList.remove('is-shaking'), 420);
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function setCurrentUser(user) {
  ZigvinStore.setUser(user);
  window.dispatchEvent(new CustomEvent('user:login', { detail: ZigvinStore.getUser() }));
}

function destination() {
  const requested = new URLSearchParams(location.search).get('redirect');
  return requested && /^[a-z0-9-]+\.html(?:#[a-z0-9_-]+)?$/i.test(requested) ? requested : 'account.html';
}

function initLogin() {
  const form = $('#login-form');
  if (!form) return;

  const email = $('#login-email');
  const password = $('#login-password');
  const feedback = $('#login-feedback');
  const submitBtn = form.querySelector('button[type="submit"]');
  const savedEmail = getStorageItem('zigvin_remember_email');

  if (savedEmail) {
    email.value = savedEmail;
    $('#remember-me').checked = true;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(email);
    clearError(password);
    if (feedback) feedback.textContent = '';

    const address = email.value.trim().toLowerCase();
    let invalid = false;
    if (!validEmail(address)) {
      addError(email, 'Enter a valid email address.');
      invalid = true;
    }
    if (!password.value) {
      addError(password, 'Enter your password.');
      invalid = true;
    }
    if (invalid) {
      shake(form);
      return;
    }

    const originalLabel = submitBtn?.textContent;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';
    }

    try {
      const data = await apiPost('/api/auth/login', {
        email: address,
        password: password.value
      });

      if ($('#remember-me').checked) setStorageItem('zigvin_remember_email', address);
      else removeStorageItem('zigvin_remember_email');

      setCurrentUser(data.user);
      location.href = destination();
    } catch (err) {
      const msg = err.isNetworkError
        ? 'We cannot reach the server right now. Please try again in a minute.'
        : (err.message || 'That email or password is incorrect.');
      if (feedback) feedback.textContent = msg;
      shake(form);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
    }
  });

  [email, password].forEach((input) => input.addEventListener('input', () => {
    clearError(input);
    if (feedback) feedback.textContent = '';
  }));

  document.querySelectorAll('[data-social-login]').forEach((button) => {
    button.addEventListener('click', () => showToast('Social login is not available yet.', 'info'));
  });
}

function passwordStrength(password) {
  if (password.length < 8) return { label: password ? 'Too short' : 'Enter a password', level: password ? 1 : 0, color: 'weak' };
  if (password.length >= 10 && /\d/.test(password) && /[^a-zA-Z0-9]/.test(password)) return { label: 'Strong', level: 4, color: 'strong' };
  if (/\d/.test(password)) return { label: 'Good', level: 3, color: 'good' };
  return { label: 'Fair', level: 2, color: 'fair' };
}

function initRegister() {
  const form = $('#register-form');
  if (!form) return;

  const first = $('#register-first');
  const last = $('#register-last');
  const email = $('#register-email');
  const password = $('#register-password');
  const confirm = $('#register-confirm');
  const feedback = $('#register-feedback');
  const submitBtn = form.querySelector('button[type="submit"]');

  const updateStrength = () => {
    const result = passwordStrength(password.value);
    const fill = $('#strength-fill');
    fill.style.width = `${result.level * 25}%`;
    fill.dataset.level = result.color;
    const label = $('#strength-label span');
    label.textContent = result.label;
    label.dataset.level = result.color;
  };

  const updateMatch = () => {
    const message = $('#match-feedback');
    if (!confirm.value) {
      message.textContent = '';
      message.dataset.state = '';
      return;
    }
    const matches = confirm.value === password.value;
    message.textContent = matches ? 'Passwords match' : 'Passwords do not match';
    message.dataset.state = matches ? 'valid' : 'invalid';
  };

  password.addEventListener('input', () => { updateStrength(); updateMatch(); clearError(password); });
  confirm.addEventListener('input', () => { updateMatch(); clearError(confirm); });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    [first, last, email, password, confirm].forEach(clearError);
    if (feedback) feedback.textContent = '';

    const address = email.value.trim().toLowerCase();
    let invalid = false;
    [[first, 'Enter your first name.'], [last, 'Enter your last name.']].forEach(([input, message]) => {
      if (!input.value.trim()) {
        addError(input, message);
        invalid = true;
      }
    });
    if (!validEmail(address)) {
      addError(email, 'Enter a valid email address.');
      invalid = true;
    }
    if (password.value.length < 8) {
      addError(password, 'Password must be at least 8 characters.');
      invalid = true;
    }
    if (confirm.value !== password.value) {
      addError(confirm, 'Your passwords do not match.');
      invalid = true;
    }
    if (!$('#accept-terms').checked) {
      addError($('#accept-terms'), 'Please agree to the terms to continue.');
      invalid = true;
    }
    if (invalid) {
      shake(form);
      return;
    }

    const originalLabel = submitBtn?.textContent;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating account...';
    }

    try {
      const data = await apiPost('/api/auth/register', {
        firstName: first.value.trim(),
        lastName: last.value.trim(),
        email: address,
        password: password.value,
        newsletterOptIn: Boolean($('#newsletter-optin')?.checked)
      });

      setCurrentUser(data.user);
      showToast('Account created.', 'success');
      window.setTimeout(() => { location.href = destination(); }, 600);
    } catch (err) {
      const msg = err.isNetworkError
        ? 'We cannot reach the server right now. Please try again in a minute.'
        : (err.message || 'Unable to create your account.');
      if (err.status === 409) {
        addError(email, msg);
      } else if (feedback) {
        feedback.textContent = msg;
      } else {
        showToast(msg, 'error');
      }
      shake(form);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
    }
  });

  updateStrength();
}

function initPasswordToggles() {
  document.querySelectorAll('[data-password-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = $(`#${CSS.escape(button.dataset.passwordToggle)}`);
      if (!input) return;
      const reveal = input.type === 'password';
      input.type = reveal ? 'text' : 'password';
      button.setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
      button.classList.toggle('is-visible', reveal);
    });
  });
}

function initForgotPassword() {
  const link = $('#forgot-password-link');
  const panel = $('#forgot-panel');
  const form = $('#forgot-form');
  const emailInput = $('#forgot-email');
  const cancelBtn = $('#forgot-cancel');
  const feedback = $('#forgot-feedback');
  if (!link || !panel || !form) return;

  if (window.location.hash === '#forgot') {
    panel.hidden = false;
  }

  link.addEventListener('click', (event) => {
    event.preventDefault();
    panel.hidden = !panel.hidden;
    if (!panel.hidden) {
      if (feedback) {
        feedback.textContent = '';
        feedback.style.color = '';
      }
      emailInput?.focus();
    }
  });

  cancelBtn?.addEventListener('click', () => {
    panel.hidden = true;
    form.reset();
    if (emailInput) clearError(emailInput);
    if (feedback) {
      feedback.textContent = '';
      feedback.style.color = '';
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!emailInput) return;

    clearError(emailInput);
    if (feedback) {
      feedback.textContent = '';
      feedback.style.color = '';
    }

    const email = emailInput.value.trim().toLowerCase();
    if (!validEmail(email)) {
      addError(emailInput, 'Enter a valid email address.');
      shake(form);
      return;
    }

    const btn = form.querySelector('button[type="submit"]');
    const origText = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Sending...';
    }

    try {
      const data = await apiPost('/api/auth/forgot-password', { email });
      if (feedback) {
        feedback.style.color = 'var(--color-success)';
        feedback.textContent = data?.message || 'If an account exists for that email, we have sent a reset link.';
      }
    } catch (err) {
      if (feedback) {
        feedback.style.color = '';
        feedback.textContent = err.isNetworkError
          ? 'We cannot reach the server right now. Please try again in a minute.'
          : (err.message || 'Could not process your request. Please try again.');
      }
      shake(form);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = origText;
      }
    }
  });
}

function initResetPassword() {
  const form = $('#reset-password-form');
  if (!form) return;

  const passwordInput = $('#reset-password');
  const confirmInput = $('#reset-confirm');
  const feedback = $('#reset-feedback');
  const successBox = $('#reset-success');

  const params = new URLSearchParams(window.location.search);
  const token = (params.get('token') || '').trim();

  if (!token) {
    form.hidden = true;
    if (feedback) {
      feedback.innerHTML = 'This link has expired or has already been used. Request a new one. <a href="login.html#forgot">Reset password</a>';
    }
    return;
  }

  const updateStrength = () => {
    const result = passwordStrength(passwordInput?.value || '');
    const fill = $('#strength-fill');
    const label = $('#strength-label span');
    if (fill) {
      fill.style.width = `${result.level * 25}%`;
      fill.dataset.level = result.color;
    }
    if (label) {
      label.textContent = result.label;
      label.dataset.level = result.color;
    }
  };

  const updateMatch = () => {
    const message = $('#match-feedback');
    if (!message || !passwordInput || !confirmInput) return;
    if (!confirmInput.value) {
      message.textContent = '';
      message.dataset.state = '';
      return;
    }
    const matches = confirmInput.value === passwordInput.value;
    message.textContent = matches ? 'Passwords match' : 'Passwords do not match';
    message.dataset.state = matches ? 'valid' : 'invalid';
  };

  passwordInput?.addEventListener('input', () => {
    updateStrength();
    updateMatch();
    clearError(passwordInput);
  });

  confirmInput?.addEventListener('input', () => {
    updateMatch();
    clearError(confirmInput);
  });

  updateStrength();

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!passwordInput || !confirmInput) return;

    clearError(passwordInput);
    clearError(confirmInput);
    if (feedback) feedback.textContent = '';

    const newPassword = passwordInput.value;
    const confirmPassword = confirmInput.value;
    let invalid = false;

    if (newPassword.length < 8) {
      addError(passwordInput, 'Password must be at least 8 characters.');
      invalid = true;
    }
    if (confirmPassword !== newPassword) {
      addError(confirmInput, 'Your passwords do not match.');
      invalid = true;
    }
    if (invalid) {
      shake(form);
      return;
    }

    const btn = form.querySelector('button[type="submit"]');
    const origText = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Updating...';
    }

    try {
      await apiPost('/api/auth/reset-password', { token, newPassword });
      form.hidden = true;
      if (feedback) feedback.textContent = '';
      if (successBox) successBox.hidden = false;
    } catch (err) {
      if (feedback) {
        if (err.isNetworkError) {
          feedback.textContent = 'We cannot reach the server right now. Please try again in a minute.';
        } else {
          feedback.innerHTML = `${err.message || 'This link has expired or has already been used. Request a new one.'} <a href="login.html#forgot">Request a new reset link</a>`;
        }
      }
      shake(form);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = origText;
      }
    }
  });
}

function init() {
  // Remove legacy client-side password/user storage if present
  removeStorageItem('zigvin_users');
  removeStorageItem('zigvin_pw_migrated');

  initLogin();
  initRegister();
  initPasswordToggles();
  initForgotPassword();
  initResetPassword();
  initCookieConsent();
}

runPageInit('auth', init);
