import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { Readable } from 'node:stream';
import { D2 } from '../lib/d2/node-esm/index.js';
import { apply, RENDER_PATH } from '../index.js';

const samples = Number(process.argv[2] || 5);
const source = await readFile(new URL('../structure.d2', import.meta.url), 'utf8');
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

function createPlugin() {
  const routes = new Map();
  const cleanups = [];
  const ctx = {
    effect(fn) {
      const cleanup = fn();
      if (typeof cleanup === 'function') cleanups.push(cleanup);
    },
    webServer: {
      register(route) {
        routes.set(route.path, route);
        return () => routes.delete(route.path);
      },
    },
  };
  apply(ctx);
  return {
    async render(nextSource) {
      const route = routes.get(RENDER_PATH);
      let finish;
      const done = new Promise((resolve) => { finish = resolve; });
      const res = {
        statusCode: 200,
        writeHead(status) { this.statusCode = status; },
        end(body) {
          this.body = body || '';
          finish({ status: this.statusCode, body: this.body });
        },
      };
      const req = Readable.from([Buffer.from(JSON.stringify({ source: nextSource, theme: 'light' }))]);
      req.method = 'POST';
      const start = performance.now();
      route.handler(req, res);
      const response = await done;
      return { ms: performance.now() - start, response };
    },
    async dispose() {
      for (const cleanup of cleanups) cleanup();
      await new Promise((resolve) => setTimeout(resolve, 20));
    },
  };
}

async function baselineCold() {
  const start = performance.now();
  const d2 = new D2();
  const svg = await d2.renderSVG(source, { themeID: 0, pad: 48 });
  const ms = performance.now() - start;
  await d2.dispose();
  return { ms, svg };
}

async function pluginCold() {
  const plugin = createPlugin();
  await new Promise((resolve) => setTimeout(resolve, 800));
  const { ms, response } = await plugin.render(source);
  const payload = JSON.parse(response.body);
  await plugin.dispose();
  return { ms, status: response.status, svg: payload.svg };
}

async function baselineRepeat() {
  const d2 = new D2();
  await d2.ready;
  await d2.renderSVG(source, { themeID: 0, pad: 48 });
  const times = [];
  for (let i = 0; i < 5; i++) {
    const start = performance.now();
    await d2.renderSVG(source, { themeID: 0, pad: 48 });
    times.push(performance.now() - start);
  }
  await d2.dispose();
  return median(times);
}

async function pluginRepeat() {
  const plugin = createPlugin();
  await new Promise((resolve) => setTimeout(resolve, 800));
  const first = await plugin.render(source);
  if (first.response.status !== 200) throw new Error('warm render failed: ' + first.response.body);
  const times = [];
  for (let i = 0; i < 5; i++) times.push((await plugin.render(source)).ms);
  await plugin.dispose();
  return median(times);
}

const cold = { baseline: [], plugin: [] };
const repeat = { baseline: [], plugin: [] };
let referenceSvg = null;
const verify = (svg, label) => {
  if (typeof svg !== 'string' || !svg.includes('<svg')) throw new Error(label + ': invalid svg');
  if (referenceSvg === null) referenceSvg = svg;
  else if (svg !== referenceSvg) throw new Error(label + ': svg output changed');
};

for (let i = 0; i < samples; i++) {
  const order = i % 2 === 0 ? ['baseline', 'plugin'] : ['plugin', 'baseline'];
  for (const side of order) {
    if (side === 'baseline') {
      const coldRun = await baselineCold();
      verify(coldRun.svg, 'baseline cold');
      cold.baseline.push(coldRun.ms);
      repeat.baseline.push(await baselineRepeat());
    } else {
      const coldRun = await pluginCold();
      if (coldRun.status !== 200) throw new Error('plugin cold failed: ' + coldRun.status);
      verify(coldRun.svg, 'plugin cold');
      cold.plugin.push(coldRun.ms);
      repeat.plugin.push(await pluginRepeat());
    }
  }
}

const report = (label, side) => {
  const base = median(side.baseline);
  const next = median(side.plugin);
  console.log(
    label + ': baseline median ' + base.toFixed(1) + 'ms (range '
    + Math.min(...side.baseline).toFixed(1) + '-' + Math.max(...side.baseline).toFixed(1)
    + ') -> plugin median ' + next.toFixed(1) + 'ms (range '
    + Math.min(...side.plugin).toFixed(1) + '-' + Math.max(...side.plugin).toFixed(1)
    + '), delta ' + (((base - next) / base) * 100).toFixed(1) + '% faster, n=' + samples + ' each',
  );
};

console.log('structure.d2: ' + source.split('\n').length + ' lines');
report('cold first render', cold);
report('repeat render (median of 5)', repeat);
