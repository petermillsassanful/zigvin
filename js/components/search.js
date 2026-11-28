import { addRecentSearch, getRecentSearches, removeStorageItem, setStorageItem } from '../core/store.js';
import { searchProducts } from '../data/products.js';
import { formatPrice } from '../core/utils.js';

const trending=['Sony headphones','MacBook Pro M4','PS5','Samsung Galaxy Watch','JBL speakers'];
const escapeHTML=(text)=>String(text??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const escapePattern=(text)=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function emphasized(name,query){const safe=escapeHTML(name);if(!query)return safe;const pattern=new RegExp(`(${escapePattern(query)})`,'ig');return safe.replace(pattern,'<mark>$1</mark>');}
export const initSearch=()=>{
 const form=document.querySelector('[data-search-form]');const input=form?.querySelector('[name="q"]');const dropdown=document.querySelector('#search-suggestions');if(!form||!input||!dropdown)return;
 dropdown.classList.add('search-dropdown');input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls','search-suggestions');input.setAttribute('aria-expanded','false');input.setAttribute('autocomplete','off');
 let timer;let activeIndex=-1;
 const close=()=>{dropdown.classList.remove('is-open');dropdown.replaceChildren();input.setAttribute('aria-expanded','false');activeIndex=-1;};
 const open=()=>{dropdown.classList.add('is-open');input.setAttribute('aria-expanded','true');};
 const navigateSearch=(term)=>{const query=term.trim();if(!query)return;addRecentSearch(query);location.href=`shop.html?q=${encodeURIComponent(query)}`;};
 const renderEmpty=()=>{
  const recent=getRecentSearches();dropdown.replaceChildren();
  if(recent.length){const section=document.createElement('section');section.className='search-dropdown-section';section.innerHTML='<div class="search-dropdown-heading"><h2>Recent Searches</h2><button type="button" data-clear-recent>Clear all</button></div><ul class="search-recent-list"></ul>';const list=section.querySelector('ul');recent.forEach(term=>{const row=document.createElement('li');row.innerHTML=`<a href="shop.html?q=${encodeURIComponent(term)}" class="search-recent-term"><span aria-hidden="true">◷</span>${escapeHTML(term)}</a><button type="button" class="search-remove-recent" data-remove-recent="${escapeHTML(term)}" aria-label="Remove ${escapeHTML(term)} from recent searches">×</button>`;list.append(row);});dropdown.append(section);}
  const section=document.createElement('section');section.className='search-dropdown-section';section.innerHTML='<div class="search-dropdown-heading"><h2>Trending Searches</h2></div><ul class="search-trending-list"></ul>';const list=section.querySelector('ul');trending.forEach(term=>{const row=document.createElement('li');row.innerHTML=`<button type="button" class="search-trending" data-trending="${escapeHTML(term)}"><span aria-hidden="true">↗</span>${escapeHTML(term)}</button>`;list.append(row);});dropdown.append(section);
  section.addEventListener('click',event=>{const button=event.target.closest('[data-trending]');if(button)navigateSearch(button.dataset.trending);});
  dropdown.querySelector('[data-clear-recent]')?.addEventListener('click',()=>{try{removeStorageItem('zigvin_recent_searches');}catch{}renderEmpty();});
  dropdown.querySelectorAll('[data-remove-recent]').forEach(button=>button.addEventListener('click',()=>{const terms=getRecentSearches().filter(term=>term!==button.dataset.removeRecent);try{setStorageItem('zigvin_recent_searches',JSON.stringify(terms));}catch{}renderEmpty();}));
  open();
 };
 const renderResults=()=>{
  const query=input.value.trim();dropdown.replaceChildren();activeIndex=-1;
  if(!query){renderEmpty();return;}
  const results=searchProducts(query).slice(0,5);
  if(!results.length){dropdown.innerHTML=`<div class="search-no-results"><p>No results for “${escapeHTML(query)}”</p><span>Try: headphones, laptops, gaming</span></div>`;}
  else{const section=document.createElement('section');section.className='search-dropdown-section';section.innerHTML='<div class="search-dropdown-heading"><h2>Products</h2></div><ul class="search-results-list"></ul>';const list=section.querySelector('ul');results.forEach(product=>{const row=document.createElement('li');row.innerHTML=`<a class="search-result-item" href="product.html?id=${encodeURIComponent(product.id)}" data-search-result><span class="search-result-image"><img src="${escapeHTML(product.thumbnail)}" alt="${escapeHTML(product.name)}" loading="lazy"></span><span class="search-result-copy"><strong>${emphasized(product.name,query)}</strong><small>${escapeHTML(product.categoryLabel)} · ${escapeHTML(product.brand)}</small></span><span class="search-result-price" data-price-ghs="${product.price}">${formatPrice(product.price)}${product.discount?`<small>−${product.discount}%</small>`:''}</span></a>`;list.append(row);});dropdown.append(section);dropdown.querySelectorAll('.search-result-image img').forEach(image=>image.addEventListener('error',()=>{image.hidden=true;image.parentElement.classList.add('is-empty');},{once:true}));}
  const more=document.createElement('a');more.className='search-see-all';more.href=`shop.html?q=${encodeURIComponent(query)}`;more.textContent=`See all results for “${query}”`;dropdown.append(more);open();
 };
 const debounce=fn=>{clearTimeout(timer);timer=setTimeout(fn,300);};
 input.addEventListener('focus',()=>{if(input.value.trim())renderResults();else renderEmpty();});input.addEventListener('click',()=>{if(!dropdown.classList.contains('is-open'))input.value.trim()?renderResults():renderEmpty();});input.addEventListener('input',()=>debounce(renderResults));
 form.addEventListener('submit',event=>{event.preventDefault();navigateSearch(input.value);});
 dropdown.addEventListener('click',event=>{const result=event.target.closest('[data-search-result]');if(result){addRecentSearch(input.value.trim());return;}const recent=event.target.closest('.search-recent-term');if(recent){event.preventDefault();navigateSearch(recent.textContent.trim());}});
 input.addEventListener('keydown',event=>{
  const items=[...dropdown.querySelectorAll('a[href],button:not([data-remove-recent]):not([data-clear-recent])')];
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){if(!dropdown.classList.contains('is-open'))return;event.preventDefault();activeIndex=(activeIndex+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;items.forEach((item,index)=>item.classList.toggle('is-active',index===activeIndex));items[activeIndex]?.focus();}
  if(event.key==='Escape'){close();input.blur();}
 });
 dropdown.addEventListener('keydown',event=>{if(event.key==='Escape'){close();input.focus();}if(event.key==='ArrowDown'||event.key==='ArrowUp'){const items=[...dropdown.querySelectorAll('a[href],button:not([data-remove-recent]):not([data-clear-recent])')];const current=items.indexOf(document.activeElement);const next=(current+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;if(items.length){event.preventDefault();items[next].focus();items.forEach((item,index)=>item.classList.toggle('is-active',index===next));}}});
 document.addEventListener('click',event=>{if(!form.contains(event.target)&&!dropdown.contains(event.target))close();});
};
export default initSearch;
