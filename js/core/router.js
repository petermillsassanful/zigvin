const currentPage = document.body.dataset.page ?? '';
const onPageLoad = (page, callback) => {
  if (currentPage !== page || typeof callback !== 'function') return false;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', callback, { once: true });
  else callback();
  return true;
};
const router = { currentPage, onPageLoad };
export { currentPage, onPageLoad };
export default router;
