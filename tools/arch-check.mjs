import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];

// 1. Root hygiene & lockfile SSOT
for (const forbidden of ['package-lock.json', 'fix.diff', 'update.py', 'plan.md', 'ultra_modules', 'tests/ultra_modules']) {
  if (fs.existsSync(path.join(root, forbidden))) {
    errors.push(`Forbidden root artifact (SSOT/hygiene): ${forbidden}`);
  }
}

// 2. Collect TS/TSX files and build relative import graph for DFS cycle detection
function collectTsFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', 'generated'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectTsFiles(full));
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) out.push(full);
  }
  return out;
}

const tsFiles = [...collectTsFiles(path.join(root, 'src')), ...collectTsFiles(path.join(root, 'web', 'src'))];
const normMap = new Map();
for (const f of tsFiles) {
  const rel = path.relative(root, f).replace(/\\/g, '/');
  const noExt = rel.replace(/\.(tsx?|js|mjs|cjs)$/, '');
  normMap.set(noExt, rel);
  if (noExt.endsWith('/index')) {
    normMap.set(noExt.slice(0, -'/index'.length), rel);
  }
}

const graph = new Map();
const importRe = /(?:import|export)\s+(?:type\s+)?[\s\S]*?from\s+['"](\.[^'"]+)['"]/g;
for (const f of tsFiles) {
  const rel = path.relative(root, f).replace(/\\/g, '/');
  const txt = fs.readFileSync(f, 'utf-8');
  const deps = new Set();
  for (const m of txt.matchAll(importRe)) {
    const rawTarget = path.posix.normalize(path.posix.join(path.posix.dirname(rel), m[1]));
    const clean = rawTarget.replace(/\.(js|mjs|cjs|tsx?)$/, '');
    const resolved = normMap.get(clean);
    if (resolved && resolved !== rel) deps.add(resolved);

    // 3. Layer boundary: src/core/ must not depend on src/bot/ or src/commands/
    if (rel.startsWith('src/core/') && resolved && (resolved.startsWith('src/bot/') || resolved.startsWith('src/commands/'))) {
      errors.push(`Layer violation: ${rel} imports ${resolved}`);
    }
  }
  graph.set(rel, [...deps]);
}

// DFS full cycle detection
const state = new Map(); // 0=unvisited, 1=visiting, 2=done
const stack = [];
function dfs(node) {
  state.set(node, 1);
  stack.push(node);
  for (const next of graph.get(node) || []) {
    const st = state.get(next) || 0;
    if (st === 1) {
      const idx = stack.indexOf(next);
      errors.push(`Circular dependency detected: ${[...stack.slice(idx), next].join(' -> ')}`);
    } else if (st === 0) {
      dfs(next);
    }
  }
  stack.pop();
  state.set(node, 2);
}

for (const node of graph.keys()) {
  if ((state.get(node) || 0) === 0) dfs(node);
}

if (errors.length > 0) {
  for (const e of [...new Set(errors)]) console.error(`[ARCH-CHECK FAIL] ${e}`);
  process.exit(1);
}
console.log(`arch-check OK (lark-antigravity-bridge: ${tsFiles.length} TS/TSX files, 0 cycles)`);
