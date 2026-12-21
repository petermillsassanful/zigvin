import { runPageInit } from '../core/page-safety.js';
import products, { getAllBrands, getAllCategories, searchProducts } from '../data/products.js';
import ZigvinStore from '../core/store.js';
import { formatPrice, renderSkeletonCards } from '../core/utils.js';
import { renderProductCard, initProductActions, initProductImageFallbacks } from '../components/product-card.js';

const params = new URLSearchParams(location.search);
const pageSize = 12;
const state = { category: params.get('category') || 'all', minPrice: params.has('minPrice') ? Number(params.get('minPrice')) : null, maxPrice: params.has('maxPrice') ? Number(params.get('maxPrice')) : null, brands: params.get('brand') ? params.get('brand').split(',') : [], minRating: Number(params.get('minRating')) || 0, inStock: params.get('inStock') === 'true', onSale: params.get('sale') === 'true', isNew: params.get('new') === 'true', sort: params.get('sort') || 'featured', query: params.get('q') || '', page: Math.max(1, Number(params.get('page')) || 1), brandsExpanded: false };
const categoryLabels = { all: 'All', headphones: 'Headphones', earphones: 'Earphones', smartwatches: 'Smartwatches', laptops: 'Laptops', gaming: 'Gaming & VR', speakers: 'Speakers', iphones: 'iPhones', smartphones: 'Smartphones', cameras: 'Cameras', tvs: 'TVs & Projectors', monitors: 'Monitors', tablets: 'Tablets' };
const categoryDescriptions = {
  all: 'Browse headphones, wearables, computers, gaming, home audio, smartphones, tablets, cameras, TVs and monitors.',
  headphones: 'Explore studio monitors, noise-cancelling and wireless over-ear headphones.',
  earphones: 'Shop true wireless earbuds, in-ear monitors and sports earphones.',
  smartwatches: 'Track fitness, health metrics and notifications with top smartwatches.',
  laptops: 'High-performance laptops for creators, professionals and students.',
  gaming: 'Consoles, controllers and accessories for competitive gaming.',
  speakers: 'Bluetooth portable speakers, soundbars and home audio systems.',
  iphones: 'Original Apple iPhones with Super Retina displays, A-series chips and pro cameras.',
  smartphones: 'Latest Android smartphones with long battery life, AMOLED displays and 5G connectivity.',
  cameras: 'Mirrorless digital cameras and lens kits for photography and 4K/8K video.',
  tvs: '4K OLED and QLED smart TVs and laser projectors for cinema-grade home entertainment.',
  monitors: 'High-refresh-rate IPS and OLED gaming and creator monitors.',
  tablets: 'Large-screen AMOLED tablets with stylus support for work and creativity.'
};
const byId = (id) => document.getElementById(id);
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

function titleForState() {
  if (state.query) return `Results for “${state.query}”`;
  if (state.category !== 'all') return categoryLabels[state.category] || 'Shop Electronics';
  if (state.isNew) return 'New Arrivals';
  if (state.onSale) return 'Today’s Deals';
  if (state.brands.length === 1) return `${state.brands[0]} Products`;
  return 'Shop All Electronics';
}

function descForState() {
  if (state.query) return `Showing product search matches for “${state.query}”.`;
  if (state.category !== 'all') return categoryDescriptions[state.category] || 'Browse our selection of premium electronics.';
  if (state.isNew) return 'Discover the latest releases and newly added electronics at ZIGVIN.';
  if (state.onSale) return 'Grab limited-time discounts and special deals across all categories.';
  if (state.brands.length === 1) return `Explore authentic ${state.brands[0]} electronics with full manufacturer warranty.`;
  return categoryDescriptions.all;
}

function updateActiveCategoryLinks() {
  const currentCategory = state.category;
  document.querySelectorAll('.category-link').forEach((link) => {
    let url;
    try { url = new URL(link.href, location.origin); } catch { return; }
    const linkParams = url.searchParams;
    const isAllLink = url.pathname.split('/').pop() === 'shop.html' && !linkParams.has('category') && !linkParams.has('new') && !linkParams.has('sale');
    let isActive = false;
    if (currentCategory && currentCategory !== 'all') {
      isActive = linkParams.get('category') === currentCategory;
    } else if (state.isNew) {
      isActive = linkParams.get('new') === 'true';
    } else if (state.onSale) {
      isActive = linkParams.get('sale') === 'true';
    } else {
      isActive = isAllLink;
    }
    if (isActive) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function setInitialControls() {
  byId('category-options').innerHTML = ['all', ...getAllCategories()].map((category) => `<label class="check-row"><input type="radio" name="category" value="${category}" ${state.category === category ? 'checked' : ''}> ${categoryLabels[category]}</label>`).join('');
  byId('brand-options').innerHTML = getAllBrands().map((brand, index) => `<label class="check-row brand-option ${index > 5 ? 'is-extra' : ''}" ${index > 5 ? 'hidden' : ''}><input type="checkbox" value="${escape(brand)}" ${state.brands.includes(brand) ? 'checked' : ''}> ${escape(brand)}</label>`).join('');
  byId('sort-select').value = state.sort;
  byId('price-min').value = state.minPrice ?? '';
  byId('price-max').value = state.maxPrice ?? '';
  byId('range-min').value = state.minPrice ?? 0;
  byId('range-max').value = state.maxPrice ?? 40000;
  byId('in-stock').checked = state.inStock; byId('on-sale').checked = state.onSale; byId('is-new').checked = state.isNew;
  document.querySelectorAll('[data-rating]').forEach((button) => button.classList.toggle('is-selected', Number(button.dataset.rating) === state.minRating));
  byId('brands-more').addEventListener('click', () => { state.brandsExpanded = !state.brandsExpanded; document.querySelectorAll('.brand-option.is-extra').forEach((item) => item.hidden = !state.brandsExpanded); byId('brands-more').textContent = state.brandsExpanded ? 'Show less −' : 'Show more +'; });
  document.querySelectorAll('[data-price]').forEach((button) => button.addEventListener('click', () => { [state.minPrice, state.maxPrice] = button.dataset.price.split(',').map(Number); byId('price-min').value = state.minPrice; byId('price-max').value = state.maxPrice; render(); }));
  document.querySelectorAll('[data-rating]').forEach((button) => button.addEventListener('click', () => { state.minRating = Number(button.dataset.rating); document.querySelectorAll('[data-rating]').forEach((item) => item.classList.toggle('is-selected', item === button)); render(); }));
  ['price-min', 'price-max'].forEach((id) => byId(id).addEventListener('input', () => { byId(id === 'price-min' ? 'range-min' : 'range-max').value = byId(id).value || (id === 'price-min' ? 0 : 40000); }));
  ['range-min', 'range-max'].forEach((id) => byId(id).addEventListener('input', () => { byId(id === 'range-min' ? 'price-min' : 'price-max').value = byId(id).value; }));
  byId('shop-filter-form').addEventListener('submit', (event) => { event.preventDefault(); readForm(); state.page = 1; render(); });
  byId('sort-select').addEventListener('change', (event) => { state.sort = event.target.value; state.page = 1; render(); });
  byId('reset-filters').addEventListener('click', () => { location.href = 'shop.html'; });
  byId('clear-empty').addEventListener('click', () => { location.href = 'shop.html'; });
}
function readForm() {
  state.category = document.querySelector('[name="category"]:checked')?.value || 'all';
  state.minPrice = byId('price-min').value === '' ? null : Number(byId('price-min').value);
  state.maxPrice = byId('price-max').value === '' ? null : Number(byId('price-max').value);
  state.brands = [...byId('brand-options').querySelectorAll('input:checked')].map((input) => input.value);
  state.inStock = byId('in-stock').checked; state.onSale = byId('on-sale').checked; state.isNew = byId('is-new').checked;
}
function filteredProducts() {
  let result = products.filter((product) => (!state.category || state.category === 'all' || product.category === state.category)
    && (state.minPrice === null || product.price >= state.minPrice) && (state.maxPrice === null || product.price <= state.maxPrice)
    && (!state.brands.length || state.brands.includes(product.brand)) && (!state.minRating || product.rating >= state.minRating)
    && (!state.inStock || product.stock > 0) && (!state.onSale || product.discount > 0) && (!state.isNew || product.isNew));
  if (state.query) { const matches = new Set(searchProducts(state.query).map((product) => product.id)); result = result.filter((product) => matches.has(product.id)); }
  const sorters = { featured: (a,b) => Number(b.isFeatured)-Number(a.isFeatured), newest: (a,b) => Date.parse(b.dateAdded)-Date.parse(a.dateAdded), 'price-asc': (a,b) => a.price-b.price, 'price-desc': (a,b) => b.price-a.price, rating: (a,b) => b.rating-a.rating, popular: (a,b) => b.reviewCount-a.reviewCount, discount: (a,b) => b.discount-a.discount };
  return result.sort(sorters[state.sort] || sorters.featured);
}
function updateUrl() {
  const next = new URLSearchParams();
  if (state.category !== 'all') next.set('category', state.category);
  if (state.minPrice !== null) next.set('minPrice', state.minPrice);
  if (state.maxPrice !== null) next.set('maxPrice', state.maxPrice);
  if (state.brands.length) next.set('brand', state.brands.join(','));
  if (state.minRating) next.set('minRating', state.minRating);
  if (state.inStock) next.set('inStock', 'true'); if (state.onSale) next.set('sale', 'true'); if (state.isNew) next.set('new', 'true');
  if (state.query) next.set('q', state.query); if (state.sort !== 'featured') next.set('sort', state.sort); if (state.page > 1) next.set('page', state.page);
  history.replaceState({}, '', `${location.pathname}${next.size ? `?${next}` : ''}`);
}
function renderFilters() {
  const filters = [];
  if (state.category !== 'all') filters.push(['category', categoryLabels[state.category], () => { state.category='all'; }]);
  if (state.minPrice !== null || state.maxPrice !== null) filters.push(['price', `${state.minPrice === null ? 'GH₵ 0.00' : formatPrice(state.minPrice)} – ${state.maxPrice === null ? 'Any price' : formatPrice(state.maxPrice)}`, () => { state.minPrice=null; state.maxPrice=null; }]);
  state.brands.forEach((brand) => filters.push([`brand:${brand}`, brand, () => state.brands=state.brands.filter((item)=>item!==brand)]));
  if (state.minRating) filters.push(['rating', `${state.minRating} & up`, () => state.minRating=0]);
  if (state.inStock) filters.push(['stock', 'In stock', () => state.inStock=false]); if (state.onSale) filters.push(['sale', 'On sale', () => state.onSale=false]); if (state.isNew) filters.push(['new', 'New arrivals', () => state.isNew=false]);
  const box=byId('active-filters'); box.hidden=!filters.length;
  box.innerHTML=filters.map(([key,label])=>`<button class="filter-pill" type="button" data-remove="${escape(key)}">${escape(label)} <span aria-hidden="true">×</span><span class="sr-only">Remove ${escape(label)} filter</span></button>`).join('')+(filters.length?'<button class="clear-filters" type="button" data-clear-all>Clear all</button>':'');
  box.querySelectorAll('[data-remove]').forEach((button)=>button.addEventListener('click',()=>{ const key=button.dataset.remove; if(key.startsWith('brand:')) state.brands=state.brands.filter((brand)=>`brand:${brand}`!==key); else if(key==='price'){state.minPrice=null;state.maxPrice=null;} else if(key==='category')state.category='all'; else if(key==='rating')state.minRating=0; else if(key==='stock')state.inStock=false; else if(key==='sale')state.onSale=false; else if(key==='new')state.isNew=false; render(); }));
  box.querySelector('[data-clear-all]')?.addEventListener('click',()=>location.href='shop.html');
}
function clearAllFilters() {
  location.href = 'shop.html';
}
window.clearAllFilters = clearAllFilters;

function initCardEvents(container) {
  initProductActions(container);
  initProductImageFallbacks(container);
}

function renderProducts(products) {
  const grid = document.getElementById('product-grid');
  if (!grid) return;

  // Show skeletons while rendering
  renderSkeletonCards('product-grid', 6);
  
  setTimeout(() => {
    if (products.length === 0) {
      grid.innerHTML = `
        <div class="shop-empty-state">
          <svg width="64" height="64" viewBox="0 0 24 24" 
            fill="none" stroke="#DDDDDD" stroke-width="1.5">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65">
            </line>
          </svg>
          <h3>No products found</h3>
          <p>Try adjusting your filters or search term.</p>
          <button class="btn btn-primary" 
            onclick="clearAllFilters()">
            Clear Filters
          </button>
        </div>
      `;
      return;
    }

    grid.style.opacity = '0';
    grid.style.transition = 'opacity 0.25s ease';
    
    setTimeout(() => {
      grid.innerHTML = products
        .map(p => renderProductCard(p))
        .join('');
      grid.style.opacity = '1';
      initCardEvents(grid);
    }, 250);
  }, 350);
}

function renderPagination(totalPages) {
  const nav=byId('pagination'); if(totalPages<=1){nav.replaceChildren();return;}
  let nums=Array.from({length:totalPages},(_,i)=>i+1).filter((n)=>n===1||n===totalPages||Math.abs(n-state.page)<=1);
  const bits=[]; if(state.page>1)bits.push(`<button class="page-btn arrow" data-page="${state.page-1}">← Prev</button>`);
  let previous=0; nums.forEach((n)=>{if(n-previous>1)bits.push('<span class="page-ellipsis">…</span>');bits.push(`<button class="page-btn ${n===state.page?'active':''}" data-page="${n}" ${n===state.page?'aria-current="page"':''}>${n}</button>`);previous=n;});
  if(state.page<totalPages)bits.push(`<button class="page-btn arrow" data-page="${state.page+1}">Next →</button>`); nav.innerHTML=bits.join(''); nav.querySelectorAll('[data-page]').forEach((button)=>button.addEventListener('click',()=>{state.page=Number(button.dataset.page);render();window.scrollTo({top:0,behavior:'smooth'});}));
}
function render() {
  const categoryControl=document.querySelector(`[name="category"][value="${CSS.escape(state.category)}"]`); if(categoryControl) categoryControl.checked=true;
  byId('brand-options').querySelectorAll('input[type=checkbox]').forEach((input)=>input.checked=state.brands.includes(input.value));
  byId('price-min').value=state.minPrice ?? ''; byId('price-max').value=state.maxPrice ?? '';
  byId('range-min').value=state.minPrice ?? 0; byId('range-max').value=state.maxPrice ?? 40000;
  byId('in-stock').checked=state.inStock; byId('on-sale').checked=state.onSale; byId('is-new').checked=state.isNew;
  document.querySelectorAll('[data-rating]').forEach((button)=>button.classList.toggle('is-selected',Number(button.dataset.rating)===state.minRating));
  const results=filteredProducts(); const totalPages=Math.max(1,Math.ceil(results.length/pageSize)); state.page=Math.min(state.page,totalPages);
  const start=(state.page-1)*pageSize; const visible=results.slice(start,start+pageSize);
  const pageTitle = titleForState();
  const titleEl = byId('shop-title') || document.querySelector('.shop-heading'); if (titleEl) titleEl.textContent = pageTitle;
  const heading = document.querySelector('.shop-heading'); if (heading) heading.textContent = pageTitle;
  const introEl = byId('shop-intro'); if (introEl) introEl.textContent = descForState();
  document.title = `${pageTitle} | ZIGVIN`;
  updateActiveCategoryLinks();
  const metaDescription = state.query
    ? `Search ZIGVIN’s product range for ${state.query}.`
    : `Shop ${pageTitle.toLowerCase()} at ZIGVIN. Free shipping on eligible orders.`;
  document.querySelector('meta[name="description"]')?.setAttribute('content', metaDescription);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', document.title);
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', metaDescription);
  document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', document.title);
  document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', metaDescription);
  byId('results-count').textContent=results.length?`Showing ${start+1}–${Math.min(start+pageSize,results.length)} of ${results.length} products`:'Showing 0 products';
  const grid=byId('product-grid');
  byId('shop-empty').hidden = true;
  grid.hidden = false;
  renderProducts(visible);
  renderPagination(totalPages); renderFilters(); updateUrl();
}
function showShopError(error) {
  console.error('ZIGVIN shop page error:', error);
  const main = byId('main-content');
  if (!main) return;
  main.innerHTML = '<section class="container shop-load-error" role="alert"><h1>Shop is temporarily unavailable</h1><p>Refresh to try again, or continue from the ZIGVIN home page.</p><a class="btn btn-primary" href="index.html">Back to home</a></section>';
}
function setupCategoryNavInterception() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const href = link.getAttribute('href');
    if (!href) return;

    let url;
    try {
      url = new URL(link.href, location.origin);
    } catch {
      return;
    }
    const targetFile = url.pathname.split('/').pop() || 'index.html';
    if (targetFile !== 'shop.html') return;

    const isCategoryNav = link.classList.contains('category-link') || Boolean(link.closest('#category-scroll')) || Boolean(link.closest('.mobile-drawer-links'));
    if (!isCategoryNav) return;

    event.preventDefault();

    const linkParams = url.searchParams;
    state.category = linkParams.get('category') || 'all';
    state.isNew = linkParams.get('new') === 'true';
    state.onSale = linkParams.get('sale') === 'true';
    state.query = linkParams.get('q') || '';
    state.brands = linkParams.get('brand') ? linkParams.get('brand').split(',') : [];
    state.minPrice = linkParams.has('minPrice') ? Number(linkParams.get('minPrice')) : null;
    state.maxPrice = linkParams.has('maxPrice') ? Number(linkParams.get('maxPrice')) : null;
    state.minRating = Number(linkParams.get('minRating')) || 0;
    state.sort = linkParams.get('sort') || 'featured';
    state.page = 1;

    history.pushState({}, '', url.href);

    const catRadio = document.querySelector(`[name="category"][value="${CSS.escape(state.category)}"]`);
    if (catRadio) catRadio.checked = true;
    byId('brand-options')?.querySelectorAll('input[type=checkbox]').forEach((input) => { input.checked = false; });
    const pMin = byId('price-min'); if (pMin) pMin.value = '';
    const pMax = byId('price-max'); if (pMax) pMax.value = '';
    const rMin = byId('range-min'); if (rMin) rMin.value = 0;
    const rMax = byId('range-max'); if (rMax) rMax.value = 40000;
    const inStock = byId('in-stock'); if (inStock) inStock.checked = false;
    const onSale = byId('on-sale'); if (onSale) onSale.checked = state.onSale;
    const isNew = byId('is-new'); if (isNew) isNew.checked = state.isNew;
    document.querySelectorAll('[data-rating]').forEach((b) => b.classList.remove('is-selected'));

    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  window.addEventListener('popstate', () => {
    const p = new URLSearchParams(location.search);
    state.category = p.get('category') || 'all';
    state.isNew = p.get('new') === 'true';
    state.onSale = p.get('sale') === 'true';
    state.query = p.get('q') || '';
    state.brands = p.get('brand') ? p.get('brand').split(',') : [];
    state.minPrice = p.has('minPrice') ? Number(p.get('minPrice')) : null;
    state.maxPrice = p.has('maxPrice') ? Number(p.get('maxPrice')) : null;
    state.minRating = Number(p.get('minRating')) || 0;
    state.sort = p.get('sort') || 'featured';
    state.page = Math.max(1, Number(p.get('page')) || 1);

    const catRadio = document.querySelector(`[name="category"][value="${CSS.escape(state.category)}"]`);
    if (catRadio) catRadio.checked = true;
    render();
  });
}
function init() {
  const grid = byId('product-grid');
  if (!grid || !byId('active-filters') || !byId('sort-select') || !byId('results-count') || !byId('pagination')) {
    throw new Error('Shop page markup is missing a required product listing element.');
  }

  // Instantly set title, intro, and active nav link before any timer
  const initialTitle = titleForState();
  const titleEl = byId('shop-title'); if (titleEl) titleEl.textContent = initialTitle;
  const introEl = byId('shop-intro'); if (introEl) introEl.textContent = descForState();
  document.title = `${initialTitle} | ZIGVIN`;
  updateActiveCategoryLinks();

  setInitialControls();
  setupCategoryNavInterception();
  window.addEventListener('currency:changed', () => { try { render(); } catch (_) {} });

  grid.innerHTML = Array.from({ length: 8 }, () => '<div class="skeleton-card" aria-hidden="true"><div class="skeleton-media"></div><div class="skeleton-line"></div><div class="skeleton-line short"></div><div class="skeleton-line price"></div></div>').join('');
  grid.setAttribute('aria-busy', 'true');
  window.setTimeout(() => {
    try {
      render();
      grid.removeAttribute('aria-busy');
      grid.classList.add('is-ready');
    } catch (error) {
      showShopError(error);
    }
  }, 300);
}
runPageInit('shop', init);

// ── Mobile filter toggle ──────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const toggleBtn = document.getElementById('shop-filter-toggle');
  const sidebar = document.getElementById('shop-sidebar');
  if (!toggleBtn || !sidebar) return;
  // Only activate on mobile
  const isMobile = () => window.innerWidth <= 700;
  toggleBtn.addEventListener('click', () => {
    if (!isMobile()) return;
    const open = sidebar.classList.toggle('is-open');
    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.textContent = '';
    toggleBtn.innerHTML = open
      ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" stroke-linecap="round" stroke-width="2"/></svg> Close Filters`
      : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" stroke-linecap="round" stroke-width="2"/></svg> Filters`;
  });
  // Close sidebar when a filter form is submitted on mobile
  const filterForm = document.getElementById('shop-filter-form');
  filterForm?.addEventListener('submit', () => {
    if (isMobile()) { sidebar.classList.remove('is-open'); toggleBtn.setAttribute('aria-expanded', 'false'); }
  });
  // Hide toggle on desktop
  const updateVisibility = () => {
    toggleBtn.style.display = isMobile() ? '' : 'none';
  };
  updateVisibility();
  window.addEventListener('resize', updateVisibility);
});
