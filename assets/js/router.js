import { closeModal } from './ui.js';

function parseHash() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  return { path: pathPart || '/', query: Object.fromEntries(new URLSearchParams(queryPart || '')) };
}

function compile(path) {
  const keys = [];
  const source = path.replace(/:[^/]+/g, (match) => {
    keys.push(match.slice(1));
    return '([^/]+)';
  });
  return { regex: new RegExp(`^${source}/?$`), keys };
}

export function createRouter({ routes, fallback, onRender, onError }) {
  let current = null;
  let token = 0;
  const compiled = routes.map((route) => ({ ...route, ...compile(route.path) }));

  async function resolve() {
    const run = ++token;
    const { path, query } = parseHash();
    const found = compiled.find((route) => route.regex.test(path));
    let result;
    try {
      if (!found) {
        result = await fallback({ path, query });
      } else {
        const match = path.match(found.regex);
        const params = Object.fromEntries(found.keys.map((key, index) => [key, decodeURIComponent(match[index + 1])]));
        result = await found.render({ path, query, params });
      }
    } catch (error) {
      console.error('Errore di navigazione', error);
      result = onError ? onError(error) : { node: document.createTextNode('Errore') };
    }

    if (run !== token) return;
    if (current?.cleanup) {
      try {
        current.cleanup();
      } catch (error) {
        console.warn('cleanup', error);
      }
    }
    closeModal();
    current = result;
    const view = document.getElementById('view');
    view.replaceChildren(result.node);
    if (onRender) onRender(result, { path, query });
    if (!result.keepScroll) window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', resolve);
  resolve();

  return {
    resolve,
    navigate(hash) {
      if (window.location.hash === hash) resolve();
      else window.location.hash = hash;
    }
  };
}
