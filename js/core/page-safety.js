/** Run page setup after markup is ready and keep setup errors visible and recoverable. */
const pageDependencies = {
  home: ['ZigvinProducts', 'ZigvinStore', 'formatPrice'],
  shop: ['ZigvinProducts', 'ZigvinStore', 'formatPrice'],
  product: ['ZigvinProducts', 'ZigvinStore', 'formatPrice'],
  cart: ['ZigvinStore', 'formatPrice'],
  checkout: ['ZigvinStore', 'formatPrice'],
  account: ['ZigvinProducts', 'ZigvinStore', 'formatPrice'],
  auth: ['ZigvinStore'],
  wishlist: ['ZigvinProducts', 'ZigvinStore', 'formatPrice'],
  'order-success': ['ZigvinProducts', 'ZigvinStore', 'formatPrice']
};

export function runPageInit(pageName, initialize, retries = 2) {
  const run = () => {
    try {
      const missing = (pageDependencies[pageName] || []).filter((name) => typeof window[name] === 'undefined');
      if (missing.length) {
        if (retries > 0) {
          window.setTimeout(() => runPageInit(pageName, initialize, retries - 1), 50);
          return;
        }
        throw new Error(`Missing dependencies: ${missing.join(', ')}`);
      }
      initialize();
    } catch (error) {
      console.error(`ZIGVIN ${pageName} page error:`, error);
      const main = document.querySelector('#main-content');
      if (!main) return;
      main.classList.add('page-load-error');
      main.innerHTML = `
        <section class="container" role="alert" aria-live="assertive">
          <h1>We couldn’t load this page</h1>
          <p>Please refresh to try again, or return to the ZIGVIN home page.</p>
          <a class="btn btn-primary" href="index.html">Back to home</a>
        </section>`;
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run, { once: true });
  } else {
    run();
  }
}
