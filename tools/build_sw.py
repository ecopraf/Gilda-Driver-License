import hashlib, pathlib, json
root = pathlib.Path(__file__).resolve().parent.parent
patterns = [
    "index.html", "manifest.json",
    "assets/css/*.css", "assets/js/*.js", "assets/js/core/*.js", "assets/js/views/*.js", "assets/js/storage/*.js", "assets/js/events/*.js",
    "icons/*.png", "icons/*.svg", "assets/images/official/*.png", "assets/images/official/*.jpg", "assets/images/signs/*.svg", "assets/images/spie-cruscotto/*.svg", "assets/images/diagrams/*.svg",
    "data/config/app.json", "data/lessons/*.json", "data/quizzes/*.json", "data/signs/*.json", "data/scenarios/*.json", "data/assets/*.json",
]
files = []
for pattern in patterns:
    files.extend(sorted(root.glob(pattern)))
files = sorted(f for f in set(files) if f.name != "explanations-verified-additions.json")
rels = [str(f.relative_to(root)).replace("\\", "/") for f in files]
h = hashlib.sha1()
for rel, f in zip(rels, files):
    h.update(rel.encode())
    h.update(f.read_bytes())
base_version = json.loads((root / "package.json").read_text()).get("version", "1.0.0")
version = base_version + "-" + h.hexdigest()[:10]
urls = ["./"] + [rel for rel in rels if rel != "index.html"]
core = json.dumps(urls, ensure_ascii=False, indent=2)
sw = f"""/* Generato da tools/build_sw.py — non modificare a mano */
const VERSION = {json.dumps(version)};
const CACHE = `gdl-${{VERSION}}`;
const CORE = {core};

self.addEventListener('install', (event) => {{
  event.waitUntil((async () => {{
    const cache = await caches.open(CACHE);
    await Promise.all(CORE.map(async (url) => {{
      try {{
        const target = new URL(url, self.registration.scope).href;
        const response = await fetch(target, {{ cache: 'reload' }});
        if (response && response.ok) await cache.put(target, response.clone());
      }} catch (error) {{
        /* una risorsa mancante non deve bloccare l'installazione */
      }}
    }}));
    await self.skipWaiting();
  }})());
}});

self.addEventListener('activate', (event) => {{
  event.waitUntil((async () => {{
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('gdl-') && key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  }})());
}});

self.addEventListener('message', (event) => {{
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
}});

async function cacheFirst(request) {{
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  try {{
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  }} catch (error) {{
    return new Response('Risorsa non disponibile offline.', {{ status: 503, headers: {{ 'Content-Type': 'text/plain; charset=utf-8' }} }});
  }}
}}

async function networkFirst(request) {{
  try {{
    const response = await fetch(request);
    if (response && response.ok) {{
      const cache = await caches.open(CACHE);
      cache.put(request, response.clone());
    }}
    return response;
  }} catch (error) {{
    const cache = await caches.open(CACHE);
    return (await cache.match(request)) || (await cache.match(new URL('index.html', self.registration.scope).href)) || (await cache.match(new URL('./', self.registration.scope).href)) ||
      new Response('Sei offline e la pagina non è in cache.', {{ status: 503, headers: {{ 'Content-Type': 'text/plain; charset=utf-8' }} }});
  }}
}}

async function staleWhileRevalidate(request) {{
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  const network = fetch(request).then((response) => {{
    if (response && response.ok) cache.put(request, response.clone());
    return response;
  }}).catch(() => null);
  return hit || (await network) || new Response('{{}}', {{ status: 200, headers: {{ 'Content-Type': 'application/json' }} }});
}}

self.addEventListener('fetch', (event) => {{
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {{
    event.respondWith(networkFirst(request));
    return;
  }}
  const dataPrefix = new URL('data/', self.registration.scope).pathname;
  if (url.pathname.startsWith(dataPrefix)) {{
    event.respondWith(staleWhileRevalidate(request));
    return;
  }}
  event.respondWith(cacheFirst(request));
}});
"""
(root / "service-worker.js").write_text(sw)
print("SW", version, len(urls), "risorse")
