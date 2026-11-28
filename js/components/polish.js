document.documentElement.classList.add('js');
const revealTargets = document.querySelectorAll('main section, .product-section, .promo-banner, .trust-bar, .brands-strip, .newsletter, .shop-grid, .account-content');
revealTargets.forEach((element) => element.classList.add('reveal'));

const showPage = () => document.body.classList.add('loaded');
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showPage, { once: true });
else showPage();

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
  }), { threshold: 0.08 });
  revealTargets.forEach((element) => observer.observe(element));
} else revealTargets.forEach((element) => element.classList.add('visible'));

// Back-to-top: use HTML button if present, otherwise create one
let backToTop = document.getElementById('back-to-top');
if (!backToTop) {
  backToTop = document.createElement('button');
  backToTop.className = 'back-to-top';
  backToTop.type = 'button';
  backToTop.setAttribute('aria-label', 'Back to top');
  backToTop.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg>';
  document.body.append(backToTop);
} else {
  // Show HTML button (it starts hidden)
  backToTop.removeAttribute('hidden');
}
const updateBackToTop = () => backToTop.classList.toggle('visible', window.scrollY > 400);
window.addEventListener('scroll', updateBackToTop, { passive: true });
updateBackToTop();
backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

const statValues = document.querySelectorAll('#stat-orders, #stat-spent, #stat-items');
const animateStat = (element) => {
  if (element.dataset.counterAnimated) return;
  const finalText = element.textContent.trim();
  const target = Number(finalText.replace(/[^\d.-]/g, ''));
  if (!Number.isFinite(target)) return;
  element.dataset.counterAnimated = 'true';
  const money = finalText.includes('GH₵');
  const startedAt = performance.now();
  const frame = (now) => {
    const progress = Math.min(1, (now - startedAt) / 1000);
    const value = target * (1 - (1 - progress) ** 3);
    element.textContent = money
      ? `GH₵ ${value.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : Math.round(value).toLocaleString('en-US');
    if (progress < 1) requestAnimationFrame(frame);
    else element.textContent = finalText;
  };
  requestAnimationFrame(frame);
};
if (statValues.length) {
  const statObserver = new MutationObserver((records) => records.forEach((record) => animateStat(record.target)));
  statValues.forEach((element) => statObserver.observe(element, { childList: true, characterData: true, subtree: true }));
  statValues.forEach((element) => { if (element.textContent.trim() !== '0' && element.textContent.trim() !== 'GH₵ 0.00') animateStat(element); });
}

export {};
