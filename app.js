const DIRS = { N: 1, E: 2, S: 4, W: 8 };
const DELTAS = [[-1, 0, DIRS.N, DIRS.S], [0, 1, DIRS.E, DIRS.W], [1, 0, DIRS.S, DIRS.N], [0, -1, DIRS.W, DIRS.E]];
const baseMasks = { single: 1, corner: DIRS.N | DIRS.E, straight: DIRS.N | DIRS.S, tee: DIRS.N | DIRS.E | DIRS.W };

const puzzles = [
  { name: 'Soft Landing', path: [[0,0],[0,1],[0,2],[1,2],[2,2],[2,3],[3,3]], masks: [DIRS.E, DIRS.E | DIRS.W, DIRS.S | DIRS.W, DIRS.N | DIRS.S, DIRS.N | DIRS.E, DIRS.S | DIRS.W, DIRS.N] },
  { name: 'Low Tide', path: [[0,0],[1,0],[1,1],[1,2],[2,2],[2,3],[3,3]], masks: [DIRS.S, DIRS.N | DIRS.S, DIRS.E | DIRS.W, DIRS.S | DIRS.W, DIRS.N | DIRS.E, DIRS.S | DIRS.W, DIRS.N] },
  { name: 'Violet Run', path: [[0,0],[0,1],[1,1],[2,1],[2,2],[3,2],[3,3]], masks: [DIRS.E, DIRS.S | DIRS.W, DIRS.N | DIRS.S, DIRS.E | DIRS.W, DIRS.S | DIRS.W, DIRS.N | DIRS.E, DIRS.W] },
  { name: 'Night Shift', path: [[0,0],[1,0],[2,0],[2,1],[2,2],[3,2],[3,3]], masks: [DIRS.S, DIRS.N | DIRS.S, DIRS.E, DIRS.E | DIRS.W, DIRS.S | DIRS.W, DIRS.N | DIRS.S, DIRS.N] }
];

const board = document.querySelector('#game-board');
const turnCount = document.querySelector('#turn-count');
const signalStatus = document.querySelector('#signal-status');
const statusPill = document.querySelector('.status-pill');
const readout = document.querySelector('#readout');
const winPanel = document.querySelector('#win-panel');
const winCopy = document.querySelector('#win-copy');
const resetButton = document.querySelector('#reset-button');
const shareButton = document.querySelector('#share-button');
const streakStat = document.querySelector('#streak-stat');
const caughtStat = document.querySelector('#caught-stat');
const dayLabel = document.querySelector('#day-label');
const scoreDate = document.querySelector('#score-date');

function getDayData() {
  const now = new Date();
  const utcStart = Date.UTC(now.getUTCFullYear(), 0, 1);
  const dayOfYear = Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - utcStart) / 86400000) + 1;
  return { now, dayOfYear, puzzleIndex: (dayOfYear - 1) % puzzles.length };
}

function rotateMask(mask, turns = 1) {
  let result = mask;
  for (let i = 0; i < turns; i += 1) {
    let next = 0;
    if (result & DIRS.N) next |= DIRS.E;
    if (result & DIRS.E) next |= DIRS.S;
    if (result & DIRS.S) next |= DIRS.W;
    if (result & DIRS.W) next |= DIRS.N;
    result = next;
  }
  return result;
}

function maskType(mask) {
  const bits = [DIRS.N, DIRS.E, DIRS.S, DIRS.W].filter((bit) => mask & bit);
  if (bits.length === 1) return 'single';
  if (bits.length === 2 && ((mask & (DIRS.N | DIRS.S)) === (DIRS.N | DIRS.S) || (mask & (DIRS.E | DIRS.W)) === (DIRS.E | DIRS.W))) return 'straight';
  if (bits.length === 3) return 'tee';
  return 'corner';
}

function findRotation(type, desiredMask) {
  for (let i = 0; i < 4; i += 1) if (rotateMask(baseMasks[type], i) === desiredMask) return i;
  return 0;
}

function seeded(value) {
  const x = Math.sin(value * 999.91) * 43758.5453;
  return x - Math.floor(x);
}

const { now, dayOfYear, puzzleIndex } = getDayData();
const puzzle = puzzles[puzzleIndex];
const routeKeys = new Set(puzzle.path.map(([r, c]) => `${r}-${c}`));
let turns = 0;
let solved = false;
let tiles = [];

const dateString = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(now).toUpperCase();
dayLabel.innerHTML = `DAY ${String(dayOfYear).padStart(3, '0')} <b>·</b> ${dateString}`;
scoreDate.textContent = `LIVE · ${dateString}`;

function createTiles() {
  tiles = [];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const key = `${row}-${col}`;
      const pathIndex = puzzle.path.findIndex(([r, c]) => r === row && c === col);
      let type;
      let solutionMask;
      if (pathIndex >= 0) {
        solutionMask = puzzle.masks[pathIndex];
        type = maskType(solutionMask);
      } else {
        const roll = seeded((dayOfYear + 1) * (row * 11 + col * 17 + 5));
        type = roll < .34 ? 'corner' : roll < .68 ? 'straight' : 'tee';
        solutionMask = rotateMask(baseMasks[type], Math.floor(seeded(dayOfYear + row * 7 + col * 3) * 4));
      }
      const solutionRotation = findRotation(type, solutionMask);
      let rotation = (solutionRotation + 1 + Math.floor(seeded(dayOfYear * 3 + row * 13 + col * 7) * 3)) % 4;
      if (rotateMask(baseMasks[type], rotation) === solutionMask) rotation = (rotation + 1) % 4;
      const tile = { row, col, key, type, rotation, solutionMask, pathIndex, isSource: row === 0 && col === 0, isGoal: row === 3 && col === 3 };
      tiles.push(tile);
    }
  }
}

function tileMask(tile) { return rotateMask(baseMasks[tile.type], tile.rotation); }
function tileAt(row, col) { return tiles.find((tile) => tile.row === row && tile.col === col); }

function renderBoard() {
  board.innerHTML = '';
  tiles.forEach((tile) => {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = `relay relay-${tile.type}${tile.isSource ? ' relay-source' : ''}${tile.isGoal ? ' relay-goal' : ''}`;
    cell.style.setProperty('--rotation', tile.rotation);
    cell.dataset.key = tile.key;
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('aria-label', `${tile.isSource ? 'Signal source. ' : tile.isGoal ? 'Receiver. ' : ''}Relay row ${tile.row + 1}, column ${tile.col + 1}. Click to rotate.`);
    cell.innerHTML = `<span class="relay-core"></span>${tile.isSource ? '<span class="endpoint-label">IN</span>' : ''}${tile.isGoal ? '<span class="endpoint-label">OUT</span>' : ''}`;
    cell.addEventListener('click', () => rotateTile(tile));
    cell.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); rotateTile(tile); } });
    board.appendChild(cell);
  });
  updateBoard();
}

function rotateTile(tile) {
  if (solved) return;
  tile.rotation = (tile.rotation + 1) % 4;
  turns += 1;
  turnCount.textContent = `${String(turns).padStart(2, '0')} turn${turns === 1 ? '' : 's'}`;
  const cell = board.querySelector(`[data-key="${tile.key}"]`);
  cell.style.setProperty('--rotation', tile.rotation);
  cell.animate([{ transform: 'scale(.94)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 270, easing: 'cubic-bezier(.22,.61,.36,1)' });
  updateBoard();
}

function updateBoard() {
  const visited = new Set();
  const queue = [tileAt(0, 0)];
  while (queue.length) {
    const current = queue.shift();
    if (!current || visited.has(current.key)) continue;
    visited.add(current.key);
    const mask = tileMask(current);
    DELTAS.forEach(([dr, dc, bit, opposite]) => {
      if (!(mask & bit)) return;
      const neighbor = tileAt(current.row + dr, current.col + dc);
      if (neighbor && (tileMask(neighbor) & opposite) && !visited.has(neighbor.key)) queue.push(neighbor);
    });
  }
  board.querySelectorAll('.relay').forEach((cell) => cell.classList.toggle('active', visited.has(cell.dataset.key)));
  const goalKey = '3-3';
  const connected = visited.has(goalKey);
  board.classList.toggle('connected', connected);
  if (connected && !solved) finishGame();
  if (!solved) {
    const count = visited.size;
    readout.textContent = count > 7 ? `${count} nodes lit · almost there...` : `${count} node${count === 1 ? '' : 's'} lit · find the pulse`;
    signalStatus.textContent = count > 1 ? 'SIGNAL MOVING' : 'SIGNAL LOST';
    statusPill.classList.toggle('connected', count > 1);
  }
}

function finishGame() {
  solved = true;
  const prettyTurns = String(turns).padStart(2, '0');
  signalStatus.textContent = 'SIGNAL LOCKED';
  statusPill.classList.add('connected');
  readout.textContent = 'Clean connection · receiver online';
  winCopy.textContent = `You found the clean signal in ${prettyTurns} turn${turns === 1 ? '' : 's'}.`;
  winPanel.hidden = false;
  updateStreak();
  board.querySelectorAll('.relay').forEach((cell, index) => setTimeout(() => cell.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }), index * 32));
}

function updateStreak() {
  const todayKey = `${now.getUTCFullYear()}-${now.getUTCMonth() + 1}-${now.getUTCDate()}`;
  const previous = JSON.parse(localStorage.getItem('pulsegrid-streak') || 'null');
  let streak = 1;
  if (previous && previous.last) {
    const previousDay = new Date(`${previous.last}T00:00:00Z`);
    const diff = Math.round((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - previousDay.getTime()) / 86400000);
    streak = diff === 1 ? previous.count + 1 : diff === 0 ? previous.count : 1;
  }
  localStorage.setItem('pulsegrid-streak', JSON.stringify({ last: todayKey, count: streak }));
  streakStat.textContent = String(streak).padStart(2, '0');
  const currentCaught = Number(localStorage.getItem('pulsegrid-caught') || 842) + 1;
  localStorage.setItem('pulsegrid-caught', String(currentCaught));
  caughtStat.textContent = currentCaught.toLocaleString('en-US').padStart(5, '0');
}

function loadStreak() {
  const stored = JSON.parse(localStorage.getItem('pulsegrid-streak') || 'null');
  if (stored?.count) streakStat.textContent = String(stored.count).padStart(2, '0');
  const caught = Number(localStorage.getItem('pulsegrid-caught') || 842);
  caughtStat.textContent = caught.toLocaleString('en-US').padStart(5, '0');
}

function resetGame() {
  solved = false;
  turns = 0;
  createTiles();
  renderBoard();
  turnCount.textContent = '00 turns';
  signalStatus.textContent = 'SIGNAL LOST';
  statusPill.classList.remove('connected');
  readout.textContent = 'Awaiting a connection...';
  winPanel.hidden = true;
}

resetButton.addEventListener('click', resetGame);
shareButton.addEventListener('click', async () => {
  const text = `Pulsegrid ${String(dayOfYear).padStart(3, '0')} — solved in ${String(turns).padStart(2, '0')} turns. Can you catch the signal?`;
  try {
    await navigator.clipboard.writeText(text);
    shareButton.innerHTML = 'Copied result <span>✓</span>';
    setTimeout(() => { shareButton.innerHTML = 'Share result <span>↗</span>'; }, 1800);
  } catch {
    shareButton.innerHTML = 'Result ready <span>✓</span>';
  }
});

// Scroll reveals
const revealObserver = new IntersectionObserver((entries) => entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); revealObserver.unobserve(entry.target); } }), { threshold: .12 });
document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

// Magnetic buttons
const isTouch = matchMedia('(pointer: coarse)').matches;
if (!isTouch) {
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    el.addEventListener('pointermove', (event) => { const rect = el.getBoundingClientRect(); const x = (event.clientX - rect.left - rect.width / 2) * .17; const y = (event.clientY - rect.top - rect.height / 2) * .17; el.style.transform = `translate(${x}px, ${y}px)`; });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

// Tilt cards
if (!isTouch) document.querySelectorAll('[data-tilt]').forEach((el) => {
  el.addEventListener('pointermove', (event) => { const rect = el.getBoundingClientRect(); const rx = ((event.clientY - rect.top) / rect.height - .5) * -4; const ry = ((event.clientX - rect.left) / rect.width - .5) * 5; el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-2px)`; });
  el.addEventListener('pointerleave', () => { el.style.transform = ''; });
});

// Custom cursor + spotlight
if (!isTouch) {
  const dot = document.querySelector('.cursor-dot');
  const ring = document.querySelector('.cursor-ring');
  const spotlight = document.querySelector('.cursor-spotlight');
  let ringX = innerWidth / 2; let ringY = innerHeight / 2;
  window.addEventListener('pointermove', (event) => { dot.style.left = `${event.clientX}px`; dot.style.top = `${event.clientY}px`; spotlight.style.left = `${event.clientX}px`; spotlight.style.top = `${event.clientY}px`; ringX += (event.clientX - ringX) * .18; ringY += (event.clientY - ringY) * .18; ring.style.left = `${ringX}px`; ring.style.top = `${ringY}px`; requestAnimationFrame(() => { ringX += (event.clientX - ringX) * .18; ringY += (event.clientY - ringY) * .18; }); });
  document.querySelectorAll('a, button, .relay').forEach((el) => { el.addEventListener('pointerenter', () => ring.classList.add('is-hover')); el.addEventListener('pointerleave', () => ring.classList.remove('is-hover')); });
}

// Dropdown and mobile menu
const dropdownTrigger = document.querySelector('.nav-dropdown-trigger');
const dropdown = document.querySelector('#about-menu');
dropdownTrigger.addEventListener('click', () => { const open = dropdownTrigger.getAttribute('aria-expanded') === 'true'; dropdownTrigger.setAttribute('aria-expanded', String(!open)); dropdown.hidden = open; });
document.addEventListener('click', (event) => { if (!event.target.closest('.nav-dropdown-wrap')) { dropdownTrigger.setAttribute('aria-expanded', 'false'); dropdown.hidden = true; } });
const menuToggle = document.querySelector('.menu-toggle');
const navShell = document.querySelector('.nav-shell');
menuToggle.addEventListener('click', () => { const open = navShell.classList.toggle('menu-open'); menuToggle.setAttribute('aria-expanded', String(open)); menuToggle.textContent = open ? '×' : '☰'; });
document.querySelectorAll('.nav-links a').forEach((link) => link.addEventListener('click', () => { navShell.classList.remove('menu-open'); menuToggle.setAttribute('aria-expanded', 'false'); menuToggle.textContent = '☰'; }));

loadStreak();
createTiles();
renderBoard();
