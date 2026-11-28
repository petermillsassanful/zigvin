import { runPageInit } from '../core/page-safety.js';
import ZigvinStore, { getCart, getStorageItem, removeStorageItem, setStorageItem } from '../core/store.js';
import { formatPrice, getUserCurrency } from '../core/utils.js';
import { showToast } from '../components/toast.js';

const $=(selector)=>document.querySelector(selector);
const promoCode=(getStorageItem('zigvin_promo_code')||'').toUpperCase();
const promoRate={ZIGVIN10:.10,SAVE20:.20};
const deliveryPrices={standard:75,express:225,'next-day':375};
let activeStep=1;let paymentMethod='card';let selectedDelivery='standard';let address={};
const currentSubtotal=()=>getCart().reduce((sum,item)=>sum+Number(item.price||0)*Number(item.quantity||0),0);
const originalDiscount=()=>getCart().reduce((sum,item)=>sum+Math.max(0,(Number(item.originalPrice||item.price)-Number(item.price))*Number(item.quantity||0)),0);
const shippingCost=()=>{const subtotal=currentSubtotal();if(selectedDelivery==='standard')return subtotal>=500||promoCode==='FREESHIP'?0:75;return deliveryPrices[selectedDelivery];};
const totals=()=>{const subtotal=currentSubtotal();const promo=promoRate[promoCode]?subtotal*promoRate[promoCode]:0;const tax=Math.max(0,subtotal-promo)*.1;const shipping=shippingCost();return{subtotal:subtotal+originalDiscount(),discount:originalDiscount(),promo,shipping,tax,total:Math.max(0,subtotal-promo)+tax+shipping};};
const esc=(value)=>String(value??'').replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function updateSummary(){const t=totals();$('#checkout-summary-items').innerHTML=getCart().map(item=>`<div class="checkout-summary-item"><span>${esc(item.name)} <small>× ${Number(item.quantity)}</small></span><strong>${formatPrice(Number(item.price)*Number(item.quantity))}</strong></div>`).join('');$('#checkout-subtotal').textContent=formatPrice(t.subtotal);$('#checkout-discount-row').hidden=t.discount<=0;$('#checkout-discount').textContent=`−${formatPrice(t.discount)}`;$('#checkout-promo-row').hidden=t.promo<=0;$('#checkout-promo').textContent=`−${formatPrice(t.promo)}`;$('#checkout-shipping').textContent=t.shipping?formatPrice(t.shipping):'Free';$('#checkout-tax').textContent=formatPrice(t.tax);$('#checkout-total').textContent=formatPrice(t.total);$('#review-totals').innerHTML=`<div><span>Subtotal</span><strong>${formatPrice(t.subtotal)}</strong></div>${t.discount?`<div><span>Discount</span><strong>−${formatPrice(t.discount)}</strong></div>`:''}${t.promo?`<div><span>Promo discount</span><strong>−${formatPrice(t.promo)}</strong></div>`:''}<div><span>Shipping</span><strong>${t.shipping?formatPrice(t.shipping):'Free'}</strong></div><div><span>Estimated tax</span><strong>${formatPrice(t.tax)}</strong></div><div class="review-total"><span>Total</span><strong>${formatPrice(t.total)}</strong></div>`;
// GHS payment notice
const activeCurrency = getUserCurrency ? getUserCurrency() : 'GHS';
const noticeEl = $('#currency-payment-notice');
if (noticeEl) {
  if (activeCurrency !== 'GHS') {
    noticeEl.hidden = false;
    noticeEl.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path d="M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zm0 9h1v5h-1zm0-3h1v2h-1z"/></svg> Orders are charged in <strong>Ghana Cedis (GH₵)</strong>. The price shown is an estimate. <strong>Actual charge: GH₵ ${t.total.toLocaleString('en-GH', {minimumFractionDigits:2, maximumFractionDigits:2})}</strong>`;
  } else {
    noticeEl.hidden = true;
  }
}
}
function showStep(step){activeStep=step;document.querySelectorAll('[data-step-panel]').forEach(panel=>panel.hidden=Number(panel.dataset.stepPanel)!==step);document.querySelectorAll('[data-step-indicator]').forEach((item)=>{const n=Number(item.dataset.stepIndicator);item.classList.toggle('is-active',n===step);item.classList.toggle('is-done',n<step);item.querySelector('.step-number').innerHTML=n<step?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>':String(n);});document.querySelectorAll('.step-line').forEach((line,index)=>line.classList.toggle('is-done',index+1<step));$('#checkout-error').hidden=true;if(step===4)renderReview();window.scrollTo({top:document.querySelector('.checkout-steps').getBoundingClientRect().top+window.scrollY-120,behavior:'smooth'});}
function markError(input,message){input.setAttribute('aria-invalid','true');let error=input.parentElement.querySelector('.form-error');if(!error){error=document.createElement('p');error.className='form-error';input.parentElement.append(error);}error.textContent=message;}
function clearError(input){input.removeAttribute('aria-invalid');input.parentElement.querySelector('.form-error')?.remove();}
function validateAddress(){const fields=['first-name','last-name','email','phone','street','city','region','postal','country'].map(id=>$('#'+id));let firstError=null;fields.forEach((input)=>{clearError(input);let message='';if(!input.value.trim())message='This field is required.';else if(input.id==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim()))message='Enter a valid email address.';else if(input.id==='phone'&&input.value.replace(/\D/g,'').length<10)message='Enter a phone number with at least 10 digits.';if(message){markError(input,message);firstError ||= input;}});if(firstError){firstError.scrollIntoView({behavior:'smooth',block:'center'});firstError.focus();return false;}address=Object.fromEntries(new FormData($('#checkout-form')).entries());const saved={firstName:$('#first-name').value.trim(),lastName:$('#last-name').value.trim(),email:$('#email').value.trim(),phone:$('#phone').value.trim(),street:$('#street').value.trim(),apartment:$('#apartment').value.trim(),city:$('#city').value.trim(),region:$('#region').value.trim(),postal:$('#postal').value.trim(),country:$('#country').value};if($('#save-address').checked){setStorageItem('zigvin_saved_address',JSON.stringify(saved));
  // Also add/update in the unified addresses list
  try {
    const addresses = JSON.parse(getStorageItem('zigvin_addresses') || '[]');
    const hasDefault = addresses.some(a => a.isDefault);
    const newEntry = {
      id: `addr-checkout-${Date.now()}`,
      fullName: `${saved.firstName} ${saved.lastName}`.trim(),
      phone: saved.phone, street: saved.street, apartment: saved.apartment,
      city: saved.city, region: saved.region, postal: saved.postal, country: saved.country,
      isDefault: !hasDefault
    };
    const existingIdx = addresses.findIndex(a => a.street === saved.street && a.city === saved.city);
    if (existingIdx >= 0) addresses[existingIdx] = {...addresses[existingIdx], ...newEntry, id: addresses[existingIdx].id};
    else addresses.push(newEntry);
    setStorageItem('zigvin_addresses', JSON.stringify(addresses));
  } catch {}
}else removeStorageItem('zigvin_saved_address');address=saved;return true;}
function validatePayment(){let inputs=[];let valid=true;if(paymentMethod==='card'){inputs=[['card-number',v=>v.replace(/\D/g,'').length===16,'Enter a valid 16-digit card number.'],['card-name',v=>v.trim().length>1,'Enter the name on the card.'],['expiry',validExpiry,'Enter a valid future expiry date.'],['cvv',v=>/^\d{3}$/.test(v),'Enter the 3-digit security code.']];}else if(paymentMethod==='momo'){inputs=[['momo-number',v=>v.replace(/\D/g,'').length===10,'Enter a valid 10-digit mobile money number.'],['momo-name',v=>v.trim().length>1,'Enter the name on the account.']];}let first=null;inputs.forEach(([id,check,message])=>{const input=$('#'+id);clearError(input);if(!check(input.value)){markError(input,message);first ||= input;valid=false;}});if(first){first.scrollIntoView({behavior:'smooth',block:'center'});first.focus();}return valid;}
function validExpiry(value){if(!/^\d{2}\/\d{2}$/.test(value))return false;const [month,year]=value.split('/').map(Number);if(month<1||month>12)return false;const expiry=new Date(2000+year,month,0,23,59,59);return expiry>=new Date();}
function setDelivery(){selectedDelivery=$('input[name="delivery"]:checked')?.value||'standard';document.querySelectorAll('.delivery-option').forEach((label)=>label.classList.toggle('is-selected',label.querySelector('input').checked));$('[data-delivery-price="standard"]').textContent=shippingCost()===0?'FREE':formatPrice(shippingCost());updateSummary();}
function setPayment(method){paymentMethod=method;document.querySelectorAll('[data-payment-tab]').forEach(tab=>tab.setAttribute('aria-selected',String(tab.dataset.paymentTab===method)));document.querySelectorAll('[data-payment-panel]').forEach(panel=>panel.hidden=panel.dataset.paymentPanel!==method);}
function paymentDescription(){if(paymentMethod==='card'){const digits=$('#card-number').value.replace(/\D/g,'');const brand=digits.startsWith('4')?'Visa':digits.startsWith('5')?'Mastercard':'Card';return `${brand} ending in ${digits.slice(-4)}`;}if(paymentMethod==='momo')return `${$('input[name="provider"]:checked')?.value||'Mobile Money'} · ${$('#momo-number').value}`;return 'Bank Transfer';}
function renderReview(){const a=address;$('#review-address').innerHTML=`<h3>Shipping to</h3><p>${esc(a.firstName)} ${esc(a.lastName)}<br>${esc(a.street)}${a.apartment?`, ${esc(a.apartment)}`:''}<br>${esc(a.city)}, ${esc(a.region)} ${esc(a.postal)}<br>${esc(a.country)}<br>${esc(a.email)} · ${esc(a.phone)}</p>`;const deliveryNames={standard:'Standard Delivery · 5–7 business days',express:'Express Delivery · 2–3 business days','next-day':'Next Day Delivery · arrives next day'};$('#review-delivery').innerHTML=`<h3>Delivery</h3><p>${deliveryNames[selectedDelivery]} · ${shippingCost()?formatPrice(shippingCost()):'Free'}</p>`;$('#review-payment').innerHTML=`<h3>Payment</h3><p>${esc(paymentDescription())}</p>`;$('#review-items').innerHTML=getCart().map(item=>`<div class="review-order-item"><img src="${esc(item.thumbnail||item.image||'')}" alt="" loading="lazy"><span>${esc(item.name)} <small>× ${Number(item.quantity)}</small></span><strong>${formatPrice(Number(item.price)*Number(item.quantity))}</strong></div>`).join('');updateSummary();$('#confirm-order').textContent=`Confirm & Place Order · ${formatPrice(totals().total)}`;}
function createLocalTrackingNumber() {
  const date = new Date();
  const datePart = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const suffix = crypto.getRandomValues(new Uint8Array(3));
  return `ZGV-${datePart}-${[...suffix].map((value) => value.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

async function placeOrder() {
  const btn = $('#confirm-order') || $('#confirm-order-btn');
  btn.textContent = 'Placing order...';
  btn.disabled = true;

  const orderTotals = totals();
  const cart = getCart().map((item) => ({ ...item }));
  const orderData = {
    firstName: address.firstName || '',
    lastName: address.lastName || '',
    email: address.email || '',
    street: address.street || '',
    city: address.city || '',
    region: address.region || '',
    country: address.country || '',
    phone: address.phone || '',
    deliveryMethod: selectedDelivery,
    paymentMethod,
    shippingCost: orderTotals.shipping,
    tax: orderTotals.tax,
    finalTotal: orderTotals.total
  };

  try {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const response = await fetch(
      window.ZIGVIN_TRACKING_API || (isLocal ? 'http://localhost:3001/api/orders' : '/api/orders'),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: (orderData.firstName + ' ' + orderData.lastName).trim(),
          customerEmail: orderData.email,
          items: cart,
          shippingAddress: {
            street: orderData.street,
            city: orderData.city,
            region: orderData.region,
            country: orderData.country,
            phone: orderData.phone
          },
          deliveryMethod: orderData.deliveryMethod,
          paymentMethod: orderData.paymentMethod,
          subtotal: orderTotals.subtotal,
          shipping: orderData.shippingCost,
          tax: orderData.tax,
          total: orderData.finalTotal
        })
      }
    );

    const result = await response.json();

    if (result.success) {
      // Save to localStorage as well (backup)
      let orders = [];
      try {
        orders = JSON.parse(localStorage.getItem('zigvin_orders') || '[]');
        if (!Array.isArray(orders)) orders = [];
      } catch { orders = []; }

      orders.push({
        orderId: result.orderId,
        trackingNumber: result.trackingNumber,
        estimatedDelivery: result.estimatedDelivery,
        items: cart,
        shipping: { ...address },
        delivery: {
          method: selectedDelivery,
          cost: orderData.shippingCost
        },
        payment: { method: paymentMethod, description: paymentDescription() },
        subtotal: orderTotals.subtotal,
        shippingCost: orderData.shippingCost,
        tax: orderData.tax,
        total: orderData.finalTotal,
        status: 'Processing',
        date: new Date().toISOString()
      });
      localStorage.setItem('zigvin_orders', JSON.stringify(orders));

      if ($('#save-card')?.checked && paymentMethod === 'card') {
        const digits = $('#card-number').value.replace(/\D/g, '');
        setStorageItem('zigvin_saved_payment', JSON.stringify({ brand: digits.startsWith('4') ? 'Visa' : 'Mastercard', last4: digits.slice(-4), cardholder: $('#card-name').value.trim() }));
      }

      // Clear cart & promo
      ZigvinStore.clearCart();
      removeStorageItem('zigvin_promo_code');

      // Redirect to success page with tracking number
      window.location.href = 
        `order-success.html` +
        `?order=${encodeURIComponent(result.orderId)}` +
        `&tracking=${encodeURIComponent(result.trackingNumber)}` +
        `&delivery=${encodeURIComponent(result.estimatedDelivery || '')}`;
    } else {
      throw new Error(result.message);
    }
  } catch (err) {
    console.error('Order failed:', err);
    // If server is down, fall back to localStorage only
    const fallbackId = 'ZGV-' + Date.now();
    const fallbackTracking = 'ZGV-' + 
      new Date().toISOString().slice(0, 10).replace(/-/g, '') + 
      '-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    
    let orders = [];
    try {
      orders = JSON.parse(localStorage.getItem('zigvin_orders') || '[]');
      if (!Array.isArray(orders)) orders = [];
    } catch { orders = []; }

    orders.push({
      orderId: fallbackId,
      trackingNumber: fallbackTracking,
      estimatedDelivery: '5–7 business days',
      items: cart,
      shipping: { ...address },
      total: orderData.finalTotal,
      status: 'Processing',
      date: new Date().toISOString()
    });
    localStorage.setItem('zigvin_orders', JSON.stringify(orders));

    ZigvinStore.clearCart();
    removeStorageItem('zigvin_promo_code');
    window.location.href = 
      `order-success.html` +
      `?order=${encodeURIComponent(fallbackId)}` +
      `&tracking=${encodeURIComponent(fallbackTracking)}`;
  }
}
function init(){if(!getCart().length){$('#checkout-layout').hidden=true;$('#checkout-empty').hidden=false;return;}
  // Try to pre-fill from: 1) account saved addresses, 2) checkout's own saved_address key
  let savedData = null;
  try {
    const accountAddresses = JSON.parse(getStorageItem('zigvin_addresses') || '[]');
    const defaultAddr = accountAddresses.find(a => a.isDefault) || accountAddresses[0];
    if (defaultAddr) {
      savedData = {
        firstName: defaultAddr.fullName?.split(' ')[0] || '',
        lastName: defaultAddr.fullName?.split(' ').slice(1).join(' ') || '',
        email: '', phone: defaultAddr.phone || '',
        street: defaultAddr.street || '', apartment: defaultAddr.apartment || '',
        city: defaultAddr.city || '', region: defaultAddr.region || '',
        postal: defaultAddr.postal || '', country: defaultAddr.country || 'Ghana'
      };
    }
  } catch {}
  if (!savedData) {
    const raw = getStorageItem('zigvin_saved_address');
    if (raw) { try { savedData = JSON.parse(raw); } catch { removeStorageItem('zigvin_saved_address'); } }
  }
  if (savedData) {
    for (const [key, id] of Object.entries({firstName:'first-name',lastName:'last-name',email:'email',phone:'phone',street:'street',apartment:'apartment',city:'city',region:'region',postal:'postal',country:'country'})) {
      if (savedData[key] && $('#'+id)) $('#'+id).value = savedData[key];
    }
    $('#saved-address-indicator').hidden = false;
  }$('#card-number').addEventListener('input',(event)=>{const digits=event.target.value.replace(/\D/g,'').slice(0,16);event.target.value=digits.replace(/(.{4})/g,'$1 ').trim();$('#card-type').textContent=digits.startsWith('4')?'VISA':digits.startsWith('5')?'Mastercard':'';clearError(event.target);});$('#expiry').addEventListener('input',(event)=>{let value=event.target.value.replace(/\D/g,'').slice(0,4);if(value.length>2)value=`${value.slice(0,2)}/${value.slice(2)}`;event.target.value=value;clearError(event.target);});$('#cvv').addEventListener('input',(event)=>{event.target.value=event.target.value.replace(/\D/g,'').slice(0,3);clearError(event.target);});$('#toggle-cvv').addEventListener('click',()=>{const input=$('#cvv');const visible=input.type==='text';input.type=visible?'password':'text';$('#toggle-cvv').textContent=visible?'Show':'Hide';$('#toggle-cvv').setAttribute('aria-label',visible?'Show CVV':'Hide CVV');});$('#momo-number').addEventListener('input',(event)=>{event.target.value=event.target.value.replace(/[^\d+ ]/g,'').slice(0,16);});document.querySelectorAll('[data-next-step]').forEach(button=>button.addEventListener('click',()=>{if(Number(button.dataset.nextStep)===2&&!validateAddress())return;showStep(Number(button.dataset.nextStep));}));document.querySelectorAll('[data-back-step]').forEach(button=>button.addEventListener('click',()=>showStep(Number(button.dataset.backStep))));document.querySelectorAll('input[name="delivery"]').forEach(radio=>radio.addEventListener('change',setDelivery));document.querySelectorAll('[data-payment-tab]').forEach(tab=>tab.addEventListener('click',()=>setPayment(tab.dataset.paymentTab)));$('#review-order').addEventListener('click',()=>{if(validatePayment())showStep(4);});$('#confirm-order').addEventListener('click',placeOrder);window.addEventListener('currency:changed',()=>{updateSummary();if(currentStep===4)renderReview();});setDelivery();setPayment('card');updateSummary();}
runPageInit('checkout', init);
