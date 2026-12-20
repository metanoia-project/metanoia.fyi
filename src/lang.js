// Site language for text pages (Whitepaper, Values). 'en' by default, remembered in localStorage.
const KEY = 'metanoia.lang';
export const getLang = () => {
  try {
    return localStorage.getItem(KEY) === 'ru' ? 'ru' : 'en';
  } catch {
    return 'en';
  }
};
export const setLang = (l) => {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* ignore */
  }
};
