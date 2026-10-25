#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

// Parse command line arguments
const args = process.argv.slice(2);
let filePath = null;
let isCutaway = false;
let isFlat = false;
let useColor = process.stdout.isTTY;

for (const arg of args) {
  if (arg === '--cutaway') isCutaway = true;
  else if (arg === '--flat') isFlat = true;
  else if (arg === '--no-color') useColor = false;
  else if (arg === '--color') useColor = true;
  else if (arg === '--help' || arg === '-h') {
    printHelp();
    process.exit(0);
  } else if (!arg.startsWith('-') && !filePath) {
    filePath = arg;
  }
}

if (!filePath) {
  // Default to sample segment if present
  const defaultPath = path.join(process.cwd(), 'data', 'segments', 'sample_house.segment.txt');
  if (fs.existsSync(defaultPath)) {
    filePath = defaultPath;
  } else {
    printHelp();
    process.exit(1);
  }
}

function printHelp() {
  console.log(`
Text-Based Isometric Map Visualizer

Usage:
  npm run preview:map [-- <options>] [<path/to/segment.txt>]
  node scripts/preview-map.mjs [<options>] [<path/to/segment.txt>]

Options:
  --cutaway     Toggle facade cutaway mode (hides '#' exterior walls to reveal '_' interior)
  --flat        Display as flat 2D array instead of isometric projection
  --no-color    Disable ANSI color output
  --color       Force ANSI color output
  -h, --help    Show this help message

Examples:
  npm run preview:map data/segments/sample_house.segment.txt
  npm run preview:map -- --cutaway data/segments/sample_house.segment.txt
  npm run preview:map -- --flat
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
  bgRed: '\x1b[41m',
};

function colorToken(token) {
  if (!useColor) return token;
  const prefix = token[0];

  // Cutaway ghosting
  if (isCutaway && prefix === '#') {
    return `${ANSI.dim} · ${ANSI.reset}`;
  }

  switch (prefix) {
    case '|': // Interior back wall
      return `${ANSI.cyan}${ANSI.bold}${token}${ANSI.reset}`;
    case '#': // Exterior front facade
      return `${ANSI.brightWhite}${ANSI.bold}${token}${ANSI.reset}`;
    case '_': // Interior floor
      return `${ANSI.yellow}${token}${ANSI.reset}`;
    case '+': // Doorway
      return `${ANSI.green}${ANSI.bold}${token}${ANSI.reset}`;
    case '-': // Outdoor path / road
      return `${ANSI.gray}${token}${ANSI.reset}`;
    case '~': // Water
      return `${ANSI.blue}${token}${ANSI.reset}`;
    case '.': // Natural ground
      return `${ANSI.dim}${ANSI.green}${token}${ANSI.reset}`;
    case '^': // Tree / foliage
      return `${ANSI.green}${token}${ANSI.reset}`;
    case 'X': // Large impassable
    case 'x': // Small impassable
      return `${ANSI.red}${token}${ANSI.reset}`;
    case '*': // Interactive prop
      return `${ANSI.magenta}${ANSI.bold}${token}${ANSI.reset}`;
    case '@': // Player spawn
      return `${ANSI.brightWhite}${ANSI.bgRed}${token}${ANSI.reset}`;
    case 'E': // Enemy spawn
      return `${ANSI.red}${ANSI.bold}${token}${ANSI.reset}`;
    case 'N': // NPC spawn
      return `${ANSI.cyan}${token}${ANSI.reset}`;
    default:
      return token;
  }
}

// Read and parse file
const resolvedPath = path.resolve(filePath);
if (!fs.existsSync(resolvedPath)) {
  console.error(`Error: File not found: ${resolvedPath}`);
  process.exit(1);
}

const rawContent = fs.readFileSync(resolvedPath, 'utf8');
const lines = rawContent.split(/\r?\n/);

const grid = [];
for (const line of lines) {
  const trimmed = line.trim();
  // Skip comments, empty lines, and header directives
  if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//') || /^(?:BIOME|DEFAULT)/i.test(trimmed)) {
    continue;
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

const height = grid.length;
const width = Math.max(...grid.map(row => row.length));

// Pad rows to uniform width
for (let y = 0; y < height; y++) {
  while (grid[y].length < width) {
    grid[y].push('...');
  }
}

// Gather stats
const stats = {
  buildings: new Set(),
  doors: 0,
  spawns: 0,
};

for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const t = grid[y][x];
    if (['|', '#', '_', '+'].includes(t[0])) {
      stats.buildings.add(t.slice(1));
    }
    if (t[0] === '+') stats.doors++;
    if (['@', 'E', 'N'].includes(t[0])) stats.spawns++;
  }
}

console.log(`\n${ANSI.bold}=== Isometric Board Visualizer ===${ANSI.reset}`);
console.log(`File: ${path.basename(resolvedPath)} (${width}x${height} grid)`);
if (isCutaway) console.log(`${ANSI.yellow}[Mode: CUTAWAY (--cutaway active)]${ANSI.reset}`);
if (isFlat) console.log(`${ANSI.cyan}[Mode: FLAT 2D ARRAY (--flat active)]${ANSI.reset}`);
console.log('');

if (isFlat) {
  // Render flat 2D array
  for (let y = 0; y < height; y++) {
    const line = grid[y].map(colorToken).join(' ');
    console.log(`[${String(y).padStart(2, '0')}] ${line}`);
  }
} else {
  // Render Isometric Diamond Projection
  // Math: depth row v = x + y, screen column = baseIndent + (x - y) * 2
  // Even rows have '>' at col 0, odd rows have ' ' at col 0
  const baseIndent = 2 * height;

  for (let v = 0; v <= width + height - 2; v++) {
    const isEven = v % 2 === 0;
    let line = isEven ? `${useColor ? ANSI.gray : ''}>${useColor ? ANSI.reset : ''}` : ' ';
    let curCol = 1;

    // Gather and sort cells on row v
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

console.log(`\n${ANSI.dim}Legend: | back wall (#cyan) | # facade (#white) | _ floor (#yellow) | + door (#green) | - path (#gray) | . ground | X barrier${ANSI.reset}`);
if (stats.buildings.size > 0) {
  console.log(`${ANSI.dim}Buildings detected: ${Array.from(stats.buildings).join(', ')} | Doors: ${stats.doors} | Entities: ${stats.spawns}${ANSI.reset}\n`);
}
