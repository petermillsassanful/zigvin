const isLocal = typeof location !== 'undefined' &&
  (location.hostname === 'localhost' || location.hostname === '127.0.0.1');

export const apiUrl = isLocal ? `http://${location.hostname}:3001` : '';

export default {
  apiUrl
};
