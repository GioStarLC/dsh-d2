/** Host half: render D2 source to SVG with the bundled D2 WebAssembly worker. */
import { createHash } from 'node:crypto';
import { D2 } from './lib/d2/node-esm/index.js';

const inject = ['webServer', 'fs', 'workspaceFiles'];
const RENDER_PATH = '/dsh-d2/render';
const SAVE_PATH = '/dsh-d2/save';
const MAX_BODY_BYTES = 4 * 1024 * 1024;
const MAX_SOURCE_CHARS = 500000;
const LIGHT_THEME = 0;
const DARK_THEME = 200;
const CACHE_MAX_ENTRIES = 24;
const CACHE_MAX_CHARS = 16 * 1024 * 1024;

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    req.on('data', (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (tooLarge) {
        const error = new Error('request body is too large');
        error.code = 'too-large';
        reject(error);
        return;
      }
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', reject);
  });
}

function diagnosticsOf(error) {
  const message = String(error && error.message ? error.message : error);
  try {
    const parsed = JSON.parse(message);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Not a D2 diagnostics array.
  }
  return undefined;
}

function formatError(error) {
  const message = String(error && error.message ? error.message : error);
  const diagnostics = diagnosticsOf(error);
  if (!diagnostics) return message;
  return diagnostics
    .map((item) => (item && item.errmsg ? String(item.errmsg) : String(item)))
    .join('\n');
}

function apply(ctx) {
  let renderer;
  const cache = new Map();
  let cacheChars = 0;
  const inflight = new Map();

  const getRenderer = () => {
    if (!renderer) renderer = new D2();
    return renderer;
  };

  const resetRenderer = async () => {
    const current = renderer;
    renderer = undefined;
    if (!current) return;
    try {
      await current.dispose();
    } catch {
      // The worker may already be gone; a fresh instance is created on demand.
    }
  };

  const renderKey = (source, themeID) => {
    const hash = createHash('sha256').update(source).digest('base64');
    return themeID + ':' + hash;
  };

  const cacheGet = (key) => {
    const svg = cache.get(key);
    if (svg === undefined) return undefined;
    cache.delete(key);
    cache.set(key, svg);
    return svg;
  };

  const cacheSet = (key, svg) => {
    const size = svg.length;
    if (size > CACHE_MAX_CHARS) return;
    const previous = cache.get(key);
    if (previous !== undefined) {
      cacheChars -= previous.length;
      cache.delete(key);
    }
    cache.set(key, svg);
    cacheChars += size;
    while (cache.size > CACHE_MAX_ENTRIES || cacheChars > CACHE_MAX_CHARS) {
      const [oldestKey, oldestSvg] = cache.entries().next().value;
      cache.delete(oldestKey);
      cacheChars -= oldestSvg.length;
    }
  };

  const renderSvg = (source, themeID) => {
    const key = renderKey(source, themeID);
    const cached = cacheGet(key);
    if (cached !== undefined) return Promise.resolve(cached);
    const pending = inflight.get(key);
    if (pending) return pending;
    const job = getRenderer().renderSVG(source, { themeID, pad: 48 })
      .then((svg) => {
        cacheSet(key, svg);
        return svg;
      })
      .finally(() => {
        if (inflight.get(key) === job) inflight.delete(key);
      });
    inflight.set(key, job);
    return job;
  };

  ctx.effect(() => () => { void resetRenderer(); }, 'dsh-d2: renderer worker');

  ctx.effect(() => {
    let cancelled = false;
    const current = getRenderer();
    current.ready
      .then(() => {
        if (!cancelled) return current.renderSVG('a -> b', { themeID: LIGHT_THEME, pad: 48 });
        return undefined;
      })
      .catch(() => {
        if (!cancelled && renderer === current) void resetRenderer();
      });
    return () => { cancelled = true; };
  }, 'dsh-d2: renderer warmup');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: RENDER_PATH,
    auth: 'required',
    async handler(req, res) {
      if (req.method !== 'POST') {
        res.writeHead(405, { allow: 'POST' });
        res.end();
        return;
      }

      let request;
      try {
        request = JSON.parse(await readBody(req));
      } catch (error) {
        sendJson(res, error && error.code === 'too-large' ? 413 : 400, { error: formatError(error) });
        return;
      }

      const source = request && typeof request.source === 'string' ? request.source : '';
      if (!source.trim()) {
        sendJson(res, 400, { error: 'missing D2 source' });
        return;
      }
      if (source.length > MAX_SOURCE_CHARS) {
        sendJson(res, 413, { error: `source exceeds ${MAX_SOURCE_CHARS} characters` });
        return;
      }
      const themeID = request.theme === 'dark' ? DARK_THEME : LIGHT_THEME;

      try {
        const svg = await renderSvg(source, themeID);
        sendJson(res, 200, { svg });
      } catch (error) {
        // A source diagnostic leaves the worker healthy; any other failure may have killed it.
        if (!diagnosticsOf(error)) await resetRenderer();
        sendJson(res, 400, { error: formatError(error) });
      }
    },
  }), 'dsh-d2: render route');

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SAVE_PATH,
    auth: 'required',
    async handler(req, res) {
      if (req.method !== 'POST') {
        res.writeHead(405, { allow: 'POST' });
        res.end();
        return;
      }

      let request;
      try {
        request = JSON.parse(await readBody(req));
      } catch (error) {
        sendJson(res, error && error.code === 'too-large' ? 413 : 400, { error: formatError(error) });
        return;
      }

      const path = request && typeof request.path === 'string' ? request.path : '';
      const content = request && typeof request.content === 'string' ? request.content : null;
      const sessionId = request && typeof request.sessionId === 'string' && request.sessionId
        ? request.sessionId
        : undefined;
      if (!path) {
        sendJson(res, 400, { error: 'missing file path' });
        return;
      }
      if (!/\.d2$/i.test(path)) {
        sendJson(res, 400, { error: 'only .d2 files can be saved' });
        return;
      }
      if (content === null) {
        sendJson(res, 400, { error: 'missing source content' });
        return;
      }
      if (content.length > MAX_SOURCE_CHARS) {
        sendJson(res, 413, { error: `source exceeds ${MAX_SOURCE_CHARS} characters` });
        return;
      }

      try {
        if (path.split(/[\\/]/).includes('..')) {
          sendJson(res, 400, { error: 'path may not contain ".."' });
          return;
        }
        if (!sessionId) {
          sendJson(res, 400, { error: 'saving requires a session id' });
          return;
        }
        const scope = await ctx.workspaceFiles.scopeOf(sessionId);
        const roots = scope && Array.isArray(scope.roots)
          ? scope.roots.filter((binding) => binding && binding.host && binding.host.kind === 'local' && typeof binding.rootDir === 'string')
          : [];
        if (roots.length === 0) {
          sendJson(res, 400, { error: 'unknown session workspace' });
          return;
        }
        let target;
        let found = false;
        for (const binding of roots) {
          const cwd = binding.rootDir;
          const entry = await ctx.fs.lstat(path, { cwd }).catch(() => undefined);
          if (!entry) continue;
          found = true;
          if (entry.type === 'symlink') {
            sendJson(res, 400, { error: 'refusing to write through a symbolic link' });
            return;
          }
          if (entry.type !== 'file') {
            sendJson(res, 400, { error: 'path is not a regular file' });
            return;
          }
          const candidate = await ctx.fs.resolve(path, { cwd });
          const root = await ctx.fs.resolve(cwd);
          if (typeof ctx.fs.contains === 'function' && !ctx.fs.contains(root, candidate)) continue;
          target = candidate;
          break;
        }
        if (!target) {
          if (found) sendJson(res, 403, { error: 'path is outside the session workspace' });
          else sendJson(res, 404, { error: 'file no longer exists' });
          return;
        }
        const sessions = ctx.get('sessions');
        const live = sessions && typeof sessions.get === 'function' ? sessions.get(sessionId) : undefined;
        const sandboxPolicy = ctx.fs.sandboxMode === undefined
          ? undefined
          : ctx.get('sandboxPolicy')?.resolve(live ? { session: live } : {});
        await ctx.fs.writeText(target, content, undefined, undefined, sandboxPolicy);
        sendJson(res, 200, { ok: true });
      } catch (error) {
        sendJson(res, 400, { error: formatError(error) });
      }
    },
  }), 'dsh-d2: save route');
}

export { RENDER_PATH, SAVE_PATH, apply, inject };
