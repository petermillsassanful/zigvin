import { apiGet, apiPost } from './api.js';
import { trackAnalyticsEvent } from './analytics.js';

const readArray = (key) => {
  try {
    const value = JSON.parse(getStorageItem(key, '[]'));
    return Array.isArray(value) ? value : [];
  } catch { return []; }
};
const write = (key, value) => setStorageItem(key, JSON.stringify(value));
const dispatch = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));
const reportStorageFailure = (operation, key) => dispatch('storage:error', { operation, key });
export const getStorageItem = (key, fallback = null) => {
  try { return localStorage.getItem(key) ?? fallback; }
  catch { reportStorageFailure('read', key); return fallback; }
};
export const setStorageItem = (key, value) => {
  try { localStorage.setItem(key, value); return true; }
  catch { reportStorageFailure('write', key); return false; }
};
export const removeStorageItem = (key) => {
  try { localStorage.removeItem(key); return true; }
  catch { reportStorageFailure('remove', key); return false; }
};
export const clearStoredData = () => {
  try { localStorage.clear(); return true; }
  catch { reportStorageFailure('clear', '*'); return false; }
};
const sameVariant = (left, right) => String(left ?? '') === String(right ?? '');

let cachedUser = null;
try {
  const rawUser = localStorage.getItem('zigvin_user');
  if (rawUser) {
    const parsed = JSON.parse(rawUser);
    if (parsed && typeof parsed === 'object' && parsed.email) {
      cachedUser = parsed;
    }
  }
} catch {
  cachedUser = null;
}

let refreshPromise = null;

const ZigvinStore = (() => {
  const getCart = () => readArray('zigvin_cart');
  const saveCart = (cart) => { const safe = Array.isArray(cart) ? cart : []; write('zigvin_cart', safe); dispatch('cart:updated', safe); };
  const addToCart = (product, quantity = 1, variant = '') => {
    if (!product?.id) return getCart();
    const cart = getCart();
    const item = cart.find((entry) => entry.id === product.id && sameVariant(entry.variant, variant));
    if (item) item.quantity += Math.max(1, Number(quantity) || 1);
    else cart.push({ ...product, quantity: Math.max(1, Number(quantity) || 1), variant });
    saveCart(cart);
    trackAnalyticsEvent('add_to_cart', { productId: product.id, meta: { qty, variant: variant || '' } });
    return cart;
  };
  const removeFromCart = (id, variant = '') => saveCart(getCart().filter((item) => !(item.id === id && sameVariant(item.variant, variant))));
  const updateQuantity = (id, variant = '', quantity = 1) => {
    const next = Number(quantity);
    const cart = getCart().flatMap((item) => item.id === id && sameVariant(item.variant, variant)
      ? (next > 0 ? [{ ...item, quantity: Math.floor(next) }] : []) : [item]);
    saveCart(cart);
    trackAnalyticsEvent('add_to_cart', { productId: product.id, meta: { qty, variant: variant || '' } });
    return cart;
  };
  const clearCart = () => saveCart([]);
  const getCartCount = () => getCart().reduce((count, item) => count + (Number(item.quantity) || 0), 0);
  const getCartTotal = () => getCart().reduce((total, item) => total + (Number(item.price) || 0) * (Number(item.quantity) || 0), 0);
  const getCartSubtotal = getCartTotal;

  const getWishlist = () => readArray('zigvin_wishlist');
  const saveWishlist = (wishlist) => { write('zigvin_wishlist', wishlist); dispatch('wishlist:updated', wishlist); };
  const getWishlistItemId = (item) => (typeof item === 'string' ? item : item?.id);
  const addToWishlist = (product) => {
    if (!product?.id || isInWishlist(product.id)) return getWishlist();
    const list = [...getWishlist(), { ...product, savedAt: new Date().toISOString() }]; saveWishlist(list); return list;
  };
  const removeFromWishlist = (id) => { const list = getWishlist().filter((item) => getWishlistItemId(item) !== id); saveWishlist(list); return list; };
  const isInWishlist = (id) => getWishlist().some((item) => getWishlistItemId(item) === id);
  const toggleWishlist = (product) => isInWishlist(product?.id) ? removeFromWishlist(product.id) : addToWishlist(product);
  const clearWishlist = () => saveWishlist([]);
  const getWishlistCount = () => getWishlist().length;

  const getUser = () => cachedUser;
  const setUser = (userData) => {
    if (!userData) {
      clearUser();
      return;
    }
    const safeUser = {
      id: userData.id,
      firstName: userData.firstName || '',
      lastName: userData.lastName || '',
      email: userData.email || '',
      phone: userData.phone || '',
      newsletterOptIn: Boolean(userData.newsletterOptIn),
      createdAt: userData.createdAt || ''
    };
    cachedUser = safeUser;
    write('zigvin_user', safeUser);
  };
  const clearUser = () => {
    cachedUser = null;
    removeStorageItem('zigvin_user');
  };
  const isLoggedIn = () => Boolean(cachedUser);

  const refreshUser = async () => {
    if (refreshPromise) return refreshPromise;
    refreshPromise = (async () => {
      try {
        const data = await apiGet('/api/auth/me');
        const nextUser = data?.user || null;
        const hadUser = Boolean(cachedUser);
        const prevEmail = cachedUser?.email || null;
        if (nextUser) {
          setUser(nextUser);
          if (!hadUser || prevEmail !== nextUser.email) {
            dispatch('user:login', cachedUser);
          }
        } else if (hadUser) {
          clearUser();
          dispatch('user:logout');
        }
        return cachedUser;
      } catch {
        return cachedUser;
      } finally {
        refreshPromise = null;
      }
    })();
    return refreshPromise;
  };

  const logout = async () => {
    try {
      await apiPost('/api/auth/logout', {});
    } catch {
      // Clear local session cache even if the server cannot be reached
    }
    clearUser();
    dispatch('user:logout');
  };

  const addRecentSearch = (term) => {
    const normalized = String(term ?? '').trim();
    if (!normalized) return getRecentSearches();
    const searches = [normalized, ...getRecentSearches().filter((entry) => entry.toLowerCase() !== normalized.toLowerCase())].slice(0, 6);
    write('zigvin_recent_searches', searches); dispatch('searches:updated', searches); return searches;
  };
  const getRecentSearches = () => readArray('zigvin_recent_searches').filter((entry) => typeof entry === 'string');

  return {
    getCart, saveCart, addToCart, removeFromCart, updateQuantity, clearCart, getCartCount, getCartTotal, getCartSubtotal,
    getWishlist, addToWishlist, removeFromWishlist, toggleWishlist, clearWishlist, isInWishlist, getWishlistCount,
    getUser, setUser, clearUser, isLoggedIn, refreshUser, logout, addRecentSearch, getRecentSearches
  };
})();

if (typeof window !== 'undefined') {
  window.ZigvinStore = ZigvinStore;
  // Refresh the cached session against GET /api/auth/me on every page load
  ZigvinStore.refreshUser();
}

export default ZigvinStore;
export const {
  getCart, saveCart, addToCart, removeFromCart, updateQuantity, clearCart, getCartCount, getCartTotal, getCartSubtotal,
  getWishlist, addToWishlist, removeFromWishlist, toggleWishlist, clearWishlist, isInWishlist, getWishlistCount,
  getUser, setUser, clearUser, isLoggedIn, refreshUser, logout, addRecentSearch, getRecentSearches
} = ZigvinStore;
