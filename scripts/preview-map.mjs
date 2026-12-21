#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

// Parse command line arguments
const args = process.argv.slice(2);
let filePath = null;
let gameId = null;
let isCutaway = false;
let forcedProjection = null; // 'flat' | 'iso' | null (auto-detect from file)
let listSegments = false;
let useColor = process.stdout.isTTY;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--cutaway') isCutaway = true;
  else if (arg === '--flat' || arg === '--2d' || arg === '--ortho') forcedProjection = 'flat';
  else if (arg === '--iso' || arg === '--isometric') forcedProjection = 'iso';
  else if (arg === '--no-color') useColor = false;
  else if (arg === '--color') useColor = true;
  else if (arg === '--list') listSegments = true;
  else if (arg === '--game' && args[i + 1]) {
    gameId = args[++i];
  } else if (arg.startsWith('--game=')) {
    gameId = arg.slice('--game='.length);
  } else if (arg === '--help' || arg === '-h') {
    printHelp();
    process.exit(0);
  } else if (!arg.startsWith('-') && !filePath) {
    filePath = arg;
  }
}

function discoverAllSegments() {
  const gamesRoot = path.join(process.cwd(), 'src', 'games');
  const results = [];
  if (!fs.existsSync(gamesRoot)) return results;

  for (const gameDir of fs.readdirSync(gamesRoot)) {
    const segDir = path.join(gamesRoot, gameDir, 'data', 'segments');
    if (!fs.existsSync(segDir) || !fs.statSync(segDir).isDirectory()) continue;
    for (const file of fs.readdirSync(segDir)) {
      if (file.endsWith('.segment.txt')) {
        results.push({
          game: gameDir,
          name: file,
          fullPath: path.join(segDir, file)
        });
      }
    }
  }
  return results;
}

if (listSegments) {
  const found = discoverAllSegments();
  console.log('\nAvailable Hosted Game Segments:\n');
  for (const seg of found) {
    const rel = path.relative(process.cwd(), seg.fullPath);
    console.log(`  [${seg.game}] ${rel}`);
  }
  console.log('');
  process.exit(0);
}

if (!filePath) {
  const all = discoverAllSegments();
  const filtered = gameId ? all.filter(s => s.game === gameId) : all;
  if (filtered.length > 0) {
    const preferred = filtered.find(s => s.name.includes('sample_house')) || filtered[0];
    filePath = preferred.fullPath;
  } else {
    printHelp();
    process.exit(1);
  }
} else if (!fs.existsSync(path.resolve(filePath)) && gameId) {
  const candidate = path.join(process.cwd(), 'src', 'games', gameId, 'data', 'segments', filePath);
  if (fs.existsSync(candidate)) {
    filePath = candidate;
  }
}

function printHelp() {
  console.log(`
Multi-Game Text-Based Map Visualizer (Isometric & 2D Orthographic)

Usage:
  npm run preview:map [-- <options>] [<path/to/segment.txt>]
  node scripts/preview-map.mjs [<options>] [<path/to/segment.txt>]

Options:
  --list           List all segment files across hosted games
  --game <id>      Filter or resolve segment filename inside src/games/<id>/data/segments/
  --cutaway        Toggle facade cutaway mode (hides '#' exterior walls/roofs to reveal '_' interior)
  --2d, --flat     Force flat 2D orthographic grid rendering
  --iso            Force diamond isometric projection
  --no-color       Disable ANSI color output
  --color          Force ANSI color output
  -h, --help       Show this help message

Examples:
  npm run preview:map -- --list
  npm run preview:map src/games/thing-in-the-woods/data/segments/sample_house.segment.txt
  npm run preview:map -- --cutaway src/games/sunken-keep/data/segments/keep_courtyard.segment.txt
`);
}

// Color helpers
const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  brightWhite: '\x1b[97m',
  gray: '\x1b[90m',
  bgRed: '\x1b[41m'
};

function colorToken(token, padWidth = 0) {
  const display = padWidth > 0 ? token.padEnd(padWidth, ' ') : token;
  if (!useColor) return display;
  const prefix = token[0];

  if (isCutaway && prefix === '#') {
    const ghost = ' · '.padEnd(Math.max(3, padWidth), ' ');
    return `${ANSI.dim}${ghost}${ANSI.reset}`;
  }

  switch (prefix) {
    case '|': return `${ANSI.cyan}${ANSI.bold}${display}${ANSI.reset}`;
    case '#': return `${ANSI.brightWhite}${ANSI.bold}${display}${ANSI.reset}`;
    case '_': return `${ANSI.yellow}${display}${ANSI.reset}`;
    case '+': return `${ANSI.green}${ANSI.bold}${display}${ANSI.reset}`;
    case '-': return `${ANSI.gray}${display}${ANSI.reset}`;
    case '~': return `${ANSI.blue}${display}${ANSI.reset}`;
    case '.': return `${ANSI.dim}${ANSI.green}${display}${ANSI.reset}`;
    case '^': return `${ANSI.green}${display}${ANSI.reset}`;
    case 'X':
    case 'x': return `${ANSI.red}${display}${ANSI.reset}`;
    case '*': return `${ANSI.magenta}${ANSI.bold}${display}${ANSI.reset}`;
    case '@': return `${ANSI.brightWhite}${ANSI.bgRed}${display}${ANSI.reset}`;
    case 'E': return `${ANSI.red}${ANSI.bold}${display}${ANSI.reset}`;
    case 'N': return `${ANSI.cyan}${display}${ANSI.reset}`;
    default: return display;
  }
}

const resolvedPath = path.resolve(filePath);
if (!fs.existsSync(resolvedPath)) {
  console.error(`Error: File not found: ${resolvedPath}`);
  process.exit(1);
}

const rawContent = fs.readFileSync(resolvedPath, 'utf8');
const lines = rawContent.split(/\r?\n/);

let declaredProjection = 'iso';
let declaredBiome = null;
const grid = [];

for (const line of lines) {
  const trimmed = line.trim();
  if (!trimmed) continue;

  const projMatch = trimmed.match(/^(?:#\s*)?PROJECTION:\s*(isometric|orthographic|2d|flat)/i);
  if (projMatch) {
    declaredProjection = projMatch[1].toLowerCase() === 'isometric' ? 'iso' : 'flat';
    continue;
  }

  const biomeMatch = trimmed.match(/^(?:#\s*)?BIOME:\s*([a-zA-Z0-9_-]+)/i);
  if (biomeMatch) {
    declaredBiome = biomeMatch[1].trim();
    continue;
  }

  if (trimmed.startsWith('//') || /^DEFAULT/i.test(trimmed)) {
    continue;
  }

  if (trimmed.startsWith('#')) {
    const firstToken = trimmed.split(/\s+/)[0];
    const isSemanticToken = /^#[a-zA-Z0-9]{1,2}$/.test(firstToken);
    if (!isSemanticToken) {
      continue;
    }
  }

  const tokens = trimmed.split(/\s+/);
  if (tokens.length > 0) {
    grid.push(tokens);
  }
}

if (grid.length === 0) {
  console.error('Error: No grid rows parsed from file.');
  process.exit(1);
}

const isFlat = forcedProjection ? forcedProjection === 'flat' : declaredProjection === 'flat';
const height = grid.length;
const width = Math.max(...grid.map(row => row.length));

for (let y = 0; y < height; y++) {
  while (grid[y].length < width) {
    grid[y].push('...');
  }
}

const stats = { buildings: new Set(), doors: 0, spawns: 0 };
const familyRoles = new Map();
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const t = grid[y][x];
    if (['|', '#', '_', '+'].includes(t[0])) {
      const fam = t.slice(1);
      if (!familyRoles.has(fam)) familyRoles.set(fam, new Set());
      familyRoles.get(fam).add(t[0]);
    }
    if (t[0] === '+') stats.doors++;
    if (['@', 'E', 'N'].includes(t[0])) stats.spawns++;
  }
}
for (const [fam, roles] of familyRoles.entries()) {
  if (roles.has('|') || roles.has('_') || roles.has('+')) {
    stats.buildings.add(fam);
  }
}

console.log(`\n${ANSI.bold}=== Multi-Game Board Visualizer ===${ANSI.reset}`);
console.log(`File: ${path.relative(process.cwd(), resolvedPath)} (${width}x${height} grid)${declaredBiome ? ` | Biome: ${declaredBiome}` : ''}`);
console.log(`Projection: ${isFlat ? 'Orthographic 2D Grid' : 'Isometric 2:1 Diamond'}${isCutaway ? ' | CUTAWAY ACTIVE' : ''}`);
console.log('');

if (isFlat) {
  const cellWidth = Math.max(3, ...grid.flat().map(t => t.length));
  for (let y = 0; y < height; y++) {
    const line = grid[y].map(t => colorToken(t, cellWidth)).join(' ');
    console.log(`[${String(y).padStart(2, '0')}] ${line}`);
  }
} else {
  const baseIndent = 2 * height;
  for (let v = 0; v <= width + height - 2; v++) {
    const isEven = v % 2 === 0;
    let line = isEven ? `${useColor ? ANSI.gray : ''}>${useColor ? ANSI.reset : ''}` : ' ';
    let curCol = 1;

    const cells = [];
    for (let x = 0; x < width; x++) {
      const y = v - x;
      if (y >= 0 && y < height) {
        cells.push({ x, y, col: baseIndent + (x - y) * 2, token: grid[y][x] });
      }
    }

    for (const c of cells) {
      if (c.col > curCol) {
        line += ' '.repeat(c.col - curCol);
        curCol = c.col;
      }
      line += colorToken(c.token);
      curCol += c.token.length;
    }

    console.log(line);
  }
}

console.log(`\n${ANSI.dim}Legend: | back wall | # facade/roof | _ floor | + door | - path | . ground | ~ water | * interactive | X barrier${ANSI.reset}`);
if (stats.buildings.size > 0) {
  console.log(`${ANSI.dim}Buildings detected: ${Array.from(stats.buildings).join(', ')} | Doors: ${stats.doors} | Entities: ${stats.spawns}${ANSI.reset}\n`);
}
