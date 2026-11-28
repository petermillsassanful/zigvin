import { runPageInit } from '../core/page-safety.js';
import { getProductById, getRelatedProducts } from '../data/products.js';
import ZigvinStore from '../core/store.js';
import { formatPrice, getStarRating, getQueryParam } from '../core/utils.js';
import { showToast } from '../components/toast.js';
import { renderProductCard, initProductActions, initProductImageFallbacks } from '../components/product-card.js';

const $ = (selector) => document.querySelector(selector);
let product; let quantity = 1; let chosen = {}; let currentPrice = 0;
const swatches = { black:'#171717','midnight-black':'#171717','triple-black':'#171717','platinum-silver':'#c8c8c8',silver:'#c8c8c8',white:'#f3f3f3',blue:'#6487bd',pink:'#e6a3b4',midnight:'#20232d',starlight:'#e8dfca','space-gray':'#666','sky-blue':'#71a7cf','rose-gold':'#c58a75',graphite:'#525252',cream:'#eee3cc',green:'#66846e',red:'#bb2738',teal:'#4b9b97',squad:'#5b625d',charcoal:'#393939','carbon-gray':'#555','slate-gray':'#737373','shadow-gray':'#777','lunar-white':'#eee','blue-mist':'#a9c5cf','white-smoke':'#eee','robot-white':'#eee','black-titanium':'#393836','white-titanium':'#f2f1ed','natural-titanium':'#9f9a94','desert-titanium':'#c4a58c','ultramarine':'#4e6e9c','yellow':'#f3e18a','purple':'#d1cdde','product-red':'#e11c2a','sierra-blue':'#9bb5ce',gold:'#e4cead'};
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
function setImage(index) {
  const image = product.images[index];
  $('#product-main-image').innerHTML = `<img src="${escape(image)}" alt="${escape(product.name)} — view ${index+1}" class="product-main-image" data-main-product-image loading="lazy">`;
  const img=$('[data-main-product-image]'); img.addEventListener('error',()=>{const node=document.createElement('div');node.className='product-image-fallback';node.textContent=product.name;node.setAttribute('role','img');node.setAttribute('aria-label',`${product.name} product image`);img.replaceWith(node);},{once:true});
  document.querySelectorAll('[data-image-index]').forEach((button)=>button.classList.toggle('is-active',Number(button.dataset.imageIndex)===index));
}
function updatePrice() {
  currentPrice=product.price+Object.values(chosen).reduce((sum,v)=>sum+Number(v.priceModifier||0),0);
  const priceEl = $('[data-product-price]');
  if (priceEl) {
    priceEl.textContent=formatPrice(currentPrice);
    priceEl.dataset.priceGhs = currentPrice;
  }
  const origEl = $('[data-original-price]');
  if (origEl && product.originalPrice) {
    origEl.textContent=formatPrice(product.originalPrice);
    origEl.dataset.priceGhs = product.originalPrice;
  }
  const discEl = $('[data-discount]');
  if (discEl && product.discount) {
    discEl.textContent = `Save ${formatPrice(product.originalPrice - product.price)} (${product.discount}% off)`;
  }
}
function renderVariants() {
  const grouped=product.variants.reduce((groups,variant)=>({...groups,[variant.type]:[...(groups[variant.type]||[]),variant]}),{});
  $('#product-variants').innerHTML=Object.entries(grouped).map(([type,variants])=>`<fieldset class="variant-group"><legend>${escape(type)}: <span data-variant-label="${escape(type)}">${escape(variants.find(v=>v.available)?.label||variants[0].label)}</span></legend><div class="variant-options">${variants.map((v,i)=>`<button type="button" class="variant-option ${type==='color'?'variant-color':''}" data-variant-type="${escape(type)}" data-variant-id="${escape(v.id)}" aria-pressed="${i===variants.findIndex(x=>x.available)?'true':'false'}" ${v.available?'':'disabled'} title="${escape(v.label)}" ${type==='color'?`style="--swatch:${swatches[v.id]||'#777'}"`:''}>${type==='color'?'<span class="sr-only">':''}${type==='color'?'':escape(v.label)}${type==='color'?'</span>':''}</button>`).join('')}</div></fieldset>`).join('');
  document.querySelectorAll('[data-variant-id]').forEach((button)=>button.addEventListener('click',()=>{const type=button.dataset.variantType;const variant=product.variants.find(v=>v.id===button.dataset.variantId);if(!variant?.available)return;chosen[type]=variant;document.querySelectorAll(`[data-variant-type="${CSS.escape(type)}"]`).forEach((item)=>item.setAttribute('aria-pressed',String(item===button)));$(`[data-variant-label="${CSS.escape(type)}"]`).textContent=variant.label;updatePrice();}));
  for(const [type,variants] of Object.entries(grouped)){const selected=variants.find(v=>v.available);if(selected)chosen[type]=selected;}
  updatePrice();
}
function initImageLightbox(images) {
  if (!images || !images.length) return;
  let currentIndex = 0;

  const overlay = document.getElementById('image-lightbox');
  const img = document.getElementById('lightbox-img');
  const counter = document.getElementById('lightbox-counter');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');

  if (!overlay || !img) return;

  function openLightbox(index) {
    currentIndex = index;
    img.src = images[currentIndex];
    img.alt = `Product image ${currentIndex + 1}`;
    if (counter) counter.textContent = `${currentIndex + 1} / ${images.length}`;
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
    
    // Hide arrows if only one image
    if (images.length <= 1) {
      if (prevBtn) prevBtn.style.display = 'none';
      if (nextBtn) nextBtn.style.display = 'none';
      if (counter) counter.style.display = 'none';
    } else {
      if (prevBtn) prevBtn.style.display = '';
      if (nextBtn) nextBtn.style.display = '';
      if (counter) counter.style.display = '';
    }
  }

  function closeLightbox() {
    overlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  function showNext() {
    currentIndex = (currentIndex + 1) % images.length;
    img.style.animation = 'none';
    img.offsetHeight; // force reflow
    img.style.animation = '';
    img.src = images[currentIndex];
    if (counter) counter.textContent = `${currentIndex + 1} / ${images.length}`;
  }

  function showPrev() {
    currentIndex = (currentIndex - 1 + images.length) % images.length;
    img.style.animation = 'none';
    img.offsetHeight;
    img.style.animation = '';
    img.src = images[currentIndex];
    if (counter) counter.textContent = `${currentIndex + 1} / ${images.length}`;
  }

  // Click main image to open
  const mainImg = document.querySelector('.product-main-image');
  if (mainImg) {
    mainImg.addEventListener('click', () => {
      const currentSrc = mainImg.src;
      const index = images.findIndex(i => 
        currentSrc.includes(i.split('/').pop())
      );
      openLightbox(index >= 0 ? index : 0);
    });
  }
  const mainContainer = document.getElementById('product-main-image');
  if (mainContainer) {
    mainContainer.style.cursor = 'zoom-in';
    mainContainer.addEventListener('click', () => {
      const activeImg = mainContainer.querySelector('img') || document.querySelector('.product-main-image');
      if (activeImg) {
        const currentSrc = activeImg.src;
        const index = images.findIndex(i => 
          currentSrc.includes(i.split('/').pop())
        );
        openLightbox(index >= 0 ? index : 0);
      }
    });
  }

  // Also open from thumbnails
  document.querySelectorAll('.product-thumbnail, .product-gallery-thumb')
    .forEach((thumb, i) => {
      thumb.style.cursor = 'pointer';
      thumb.addEventListener('click', () => openLightbox(i));
    });

  // Controls
  closeBtn?.addEventListener('click', closeLightbox);
  nextBtn?.addEventListener('click', showNext);
  prevBtn?.addEventListener('click', showPrev);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeLightbox();
  });

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (!overlay.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') showNext();
    if (e.key === 'ArrowLeft') showPrev();
  });

  // Touch/swipe support for mobile
  let touchStartX = 0;
  overlay.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });
  overlay.addEventListener('touchend', (e) => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      diff > 0 ? showNext() : showPrev();
    }
  }, { passive: true });
}

function initTabs() {
  $('.product-review-link').addEventListener('click',(event)=>{event.preventDefault();document.querySelector('[data-tab="reviews"]').click();$('#reviews').scrollIntoView({behavior:'smooth'});});
  document.querySelectorAll('[data-tab]').forEach((button)=>button.addEventListener('click',()=>{document.querySelectorAll('[data-tab]').forEach((tab)=>tab.setAttribute('aria-selected',String(tab===button)));document.querySelectorAll('[data-panel]').forEach((panel)=>panel.hidden=panel.dataset.panel!==button.dataset.tab);}));
}
function init() {
  product=getProductById(getQueryParam('id'));
  if(!product){
    const loading=$('#product-loading');
    if(loading){loading.hidden=false;loading.innerHTML='<div class="product-not-found"><h1>Product not found</h1><p>We couldn’t find that item in the ZIGVIN collection.</p><a class="btn btn-primary" href="shop.html">Go back to shop</a><p class="text-muted">Returning to the shop in a moment…</p></div>';}
    window.setTimeout(()=>location.replace('shop.html'),3000);return;
  }
  $('#product-loading').hidden=true; $('#product-detail').hidden=false; $('#product-tabs').hidden=false;
  $('[data-product-crumb]').textContent=product.name; document.title=`${product.name} | ZIGVIN`;
  const description=`${product.name} — ${product.shortDescription} | ZIGVIN Electronics Ghana`;
  document.querySelector('meta[name="description"]')?.setAttribute('content',description);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content',document.title);
  document.querySelector('meta[property="og:description"]')?.setAttribute('content',description);
  document.querySelector('meta[name="twitter:title"]')?.setAttribute('content',document.title);
  document.querySelector('meta[name="twitter:description"]')?.setAttribute('content',description);
  document.querySelector('link[rel="canonical"]')?.setAttribute('href',`product.html?id=${encodeURIComponent(product.id)}`);
  $('[data-product-brand]').textContent=product.brand; $('[data-product-brand]').href=`shop.html?brand=${encodeURIComponent(product.brand)}`;
  $('[data-product-name]').textContent=product.name; $('[data-product-rating]').innerHTML=getStarRating(product.rating)+`<strong>${product.rating.toFixed(1)}</strong>`; $('[data-product-review-count]').textContent=`(${product.reviewCount.toLocaleString()} reviews)`;
  const stock=$('[data-stock-status]'); stock.classList.add(product.stock>10?'in-stock':product.stock?'low-stock':'out-stock');stock.textContent=product.stock>10?'In Stock':product.stock?`Only ${product.stock} left`:'Out of Stock';
  $('[data-original-price]').hidden=product.discount===0; $('[data-original-price]').textContent=formatPrice(product.originalPrice); $('[data-discount]').textContent=product.discount?`Save ${formatPrice(product.originalPrice-product.price)} (${product.discount}% off)`:'';
  $('[data-short-description]').textContent=product.shortDescription; $('[data-shipping]').textContent=`Free shipping over GH₵ 500 · ${product.shipping.estimatedDays}`; $('[data-warranty]').textContent=product.warranty;
  $('#product-thumbnails').innerHTML=product.images.map((src,i)=>`<button class="product-gallery-thumb product-thumbnail ${i===0?'is-active':''}" type="button" data-image-index="${i}" aria-label="Show product image ${i+1}"><img src="${escape(src)}" alt="" loading="lazy"></button>`).join('');
  document.querySelectorAll('[data-image-index]').forEach((button)=>{ button.addEventListener('click',()=>setImage(Number(button.dataset.imageIndex))); button.querySelector('img')?.addEventListener('error',()=>{const stub=document.createElement('span');stub.textContent=String(Number(button.dataset.imageIndex)+1).padStart(2,'0');stub.setAttribute('aria-hidden','true');button.replaceChildren(stub);},{once:true}); }); setImage(0);
  initImageLightbox(product.images);
  renderVariants();
  const qty=$('#product-quantity'); qty.max=String(product.stock); const setQty=(value)=>{quantity=Math.max(1,Math.min(product.stock||1,Math.floor(Number(value)||1)));qty.value=String(quantity);$('[data-quantity-minus]').disabled=quantity<=1;$('[data-quantity-plus]').disabled=quantity>=(product.stock||1);};
  qty.addEventListener('change',()=>setQty(qty.value)); $('[data-quantity-minus]').addEventListener('click',()=>setQty(quantity-1)); $('[data-quantity-plus]').addEventListener('click',()=>setQty(quantity+1));setQty(1);
  const selectedVariant=()=>Object.values(chosen).map(v=>v.label).join(' / ');
  const add=()=>ZigvinStore.addToCart({...product,price:currentPrice},quantity,selectedVariant());
  $('[data-product-add]').addEventListener('click',(event)=>{add();const button=event.currentTarget;button.textContent='Added to cart';button.classList.add('btn-added');showToast('Added to cart','success');window.setTimeout(()=>{button.textContent='Add to Cart';button.classList.remove('btn-added');},2000);});
  $('[data-product-buy]').addEventListener('click',()=>{add();location.href='cart.html';});
  const wish=$('[data-product-wishlist]');const updateWish=()=>{const saved=ZigvinStore.isInWishlist(product.id);wish.classList.toggle('is-saved',saved);wish.innerHTML=`<svg viewBox="0 0 24 24" width="18" height="18" style="width:18px!important;height:18px!important;min-width:18px!important;max-width:18px!important;display:inline-block!important;vertical-align:middle!important;" aria-hidden="true"><path d="M20.8 8.8c0 5.4-8.8 11-8.8 11s-8.8-5.6-8.8-11a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z"/></svg><span>${saved?'Saved to Wishlist':'Add to Wishlist'}</span>`;};updateWish();wish.addEventListener('click',()=>{ZigvinStore.toggleWishlist(product);wish.classList.remove('heart-pop');void wish.offsetWidth;wish.classList.add('heart-pop');updateWish();showToast(ZigvinStore.isInWishlist(product.id)?'Saved to your wishlist.':'Removed from your wishlist.','success');});
  $('[data-panel="description"]').textContent=product.description;
  $('[data-panel="specifications"]').innerHTML=`<table class="spec-table"><tbody>${Object.entries(product.specs).map(([key,value])=>`<tr><th>${escape(key)}</th><td>${escape(value)}</td></tr>`).join('')}</tbody></table>`;
  // --- Reviews: load from localStorage, fallback to empty state ---
  const reviewKey=`zigvin_reviews_${product.id}`;
  const storedReviews=JSON.parse(localStorage.getItem(reviewKey)||'[]');
  function getStarRatingN(n){return Array.from({length:5},(_,i)=>`<svg viewBox="0 0 24 24" aria-hidden="true" class="star-icon${i<Math.round(n)?' star-filled':''}"><path d="M12 2l3.1 6.3L22 9.3l-5 4.9 1.2 6.8L12 17.8l-6.2 3.2L7 14.2 2 9.3l6.9-1z"/></svg>`).join('');}
  function calcBreakdown(reviews){const counts=[0,0,0,0,0];reviews.forEach(r=>{if(r.rating>=1&&r.rating<=5)counts[5-r.rating]++;});const total=reviews.length||1;return [[5,Math.round(counts[0]/total*100)],[4,Math.round(counts[1]/total*100)],[3,Math.round(counts[2]/total*100)],[2,Math.round(counts[3]/total*100)],[1,Math.round(counts[4]/total*100)]];}
  function renderReviews(){
    const reviews=JSON.parse(localStorage.getItem(reviewKey)||'[]');
    const avg=reviews.length?reviews.reduce((s,r)=>s+r.rating,0)/reviews.length:product.rating;
    const count=reviews.length||product.reviewCount||0;
    const breakdown=reviews.length?calcBreakdown(reviews):[[5,78],[4,15],[3,5],[2,1],[1,1]];
    $('[data-review-summary]').innerHTML=`<strong>${avg.toFixed(1)}</strong>${getStarRating(avg)}<span>Based on ${count.toLocaleString()} review${count!==1?'s':''}</span><div class="rating-breakdown">${breakdown.map(([star,pct])=>`<div>${star} <span><i style="width:${pct}%"></i></span> ${pct}%</div>`).join('')}</div>`;
    if(reviews.length===0){
      $('[data-sample-reviews]').innerHTML=`<div class="reviews-empty"><p>No reviews yet — be the first to share your thoughts!</p></div>`;
    } else {
      $('[data-sample-reviews]').innerHTML=reviews.slice(0,10).map(r=>{const initials=(r.name||'?').split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);return `<article class="review-card"><b>${escape(initials)}</b><div><strong>${escape(r.name)}</strong><span class="review-date">${escape(r.date||'')}</span>${getStarRatingN(r.rating)}<p>${escape(r.body)}</p></div></article>`;}).join('');
    }
  }
  renderReviews();
  // Write-a-review form
  const reviewForm=$('#write-review-form');
  if(reviewForm){
    let pendingRating=0;
    reviewForm.querySelectorAll('[data-star]').forEach(btn=>{btn.addEventListener('click',()=>{pendingRating=Number(btn.dataset.star);reviewForm.querySelectorAll('[data-star]').forEach((s,i)=>s.classList.toggle('active',i<pendingRating));});});
    reviewForm.addEventListener('submit',event=>{event.preventDefault();const name=reviewForm.querySelector('#review-name')?.value.trim();const body=reviewForm.querySelector('#review-body')?.value.trim();if(!pendingRating||!body){showToast('Please add a rating and your review text.','error');return;}const reviews=JSON.parse(localStorage.getItem(reviewKey)||'[]');reviews.unshift({name:name||'Anonymous',rating:pendingRating,body,date:new Date().toLocaleDateString('en-GB',{year:'numeric',month:'short',day:'numeric'})});localStorage.setItem(reviewKey,JSON.stringify(reviews));reviewForm.reset();pendingRating=0;reviewForm.querySelectorAll('[data-star]').forEach(s=>s.classList.remove('active'));renderReviews();showToast('Review submitted — thank you!','success');});
  }
  const canonical=location.href; $('[data-share-twitter]').href=`https://twitter.com/intent/tweet?url=${encodeURIComponent(canonical)}&text=${encodeURIComponent(product.name)}`; $('[data-share-facebook]').href=`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(canonical)}`; $('[data-copy-link]').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(canonical);showToast('Link copied!','success');}catch{showToast('Copy is unavailable in this browser.','error');}});
  const related=$('#related-products-grid');related.innerHTML=getRelatedProducts(product.id,4).map((item)=>renderProductCard(item)).join('');initProductActions(related);initProductImageFallbacks(related);initTabs();
  window.addEventListener('currency:changed', () => { if (product) updatePrice(); });
}
runPageInit('product', init);

// ── Mobile sticky "Add to Cart" bar ──────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  if (window.innerWidth > 760) return;
  const actionsEl = document.querySelector('.product-actions');
  const infoEl = document.querySelector('.product-info');
  if (!actionsEl || !infoEl) return;

  // Create sticky bar
  const bar = document.createElement('div');
  bar.className = 'product-sticky-bar';
  bar.innerHTML = `
    <button class="btn btn-primary" id="sticky-add-cart">Add to Cart</button>
  `;
  document.body.appendChild(bar);

  // Wire sticky button to the main Add to Cart button
  const stickyBtn = bar.querySelector('#sticky-add-cart');
  const mainCartBtn = document.querySelector('[data-action="add-to-cart"]') || document.querySelector('.btn-add-cart');
  if (stickyBtn && mainCartBtn) {
    stickyBtn.addEventListener('click', () => mainCartBtn.click());
  }

  // Show bar only after scrolling past the add-to-cart button
  const observer = new IntersectionObserver(
    ([entry]) => { bar.style.display = entry.isIntersecting ? 'none' : ''; },
    { rootMargin: '0px 0px -80px 0px' }
  );
  if (mainCartBtn) observer.observe(mainCartBtn);
});
