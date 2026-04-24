// Config
const START_DATE  = new Date("2026-03-25T08:03");
const SECRET_PASS = "03252026";

// Counter logic
function pad(n){ return String(n).padStart(2,'0'); }
function tick(){
  const d    = Date.now() - START_DATE.getTime();
  const mins  = Math.floor(d / 60000);
  const hrs   = Math.floor(d / 3600000);
  const days  = Math.floor(d / 86400000);
  const cDays = document.getElementById('c-days');
  const cHrs  = document.getElementById('c-hrs');
  const cMin  = document.getElementById('c-min');
  if(cDays) cDays.textContent = days;
  if(cHrs)  cHrs.textContent  = pad(hrs % 24);
  if(cMin)  cMin.textContent  = pad(mins % 60);
}
setInterval(tick, 1000);
tick();

// Secret Unlock logic
function tryUnlock(){
  const val = document.getElementById('passInput').value.trim().toLowerCase();
  const err  = document.getElementById('unlockErr');
  if(val === SECRET_PASS.toLowerCase()){
    err.style.display = 'none';
    openLetter();
  } else {
    err.style.display = 'block';
    document.getElementById('passInput').value = '';
    setTimeout(() => err.style.display = 'none', 2800);
  }
}

function openLetter(){
  const letter = document.getElementById('theLetter');
  letter.classList.add('open');
  setTimeout(() => letter.classList.add('shown'), 30);
  const inp = document.getElementById('passInput');
  inp.value    = 'unlocked ♡';
  inp.disabled = true;
  inp.style.color = 'var(--rose)';
  spawnPetals(16);
}

const passInput = document.getElementById('passInput');
if(passInput){
  passInput.addEventListener('keydown', e => {
    if(e.key === 'Enter') tryUnlock();
  });
}

// Mini Game

const MAZE = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,0,0,0,1,0,0,0,0,0,1,0,0,0,1],
  [1,0,1,0,1,1,1,1,1,0,1,0,1,0,1],
  [1,0,1,0,0,0,0,0,1,0,0,0,1,0,1],
  [1,0,1,1,1,1,1,0,1,1,1,1,1,0,1],
  [1,0,0,0,0,0,1,0,0,0,0,0,1,0,1],
  [1,1,1,1,1,0,1,1,1,1,1,0,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,1,0,0,0,1],
  [1,0,1,1,1,1,1,1,1,0,1,1,1,1,1],
  [1,0,1,0,0,0,0,0,0,0,1,0,0,0,1],
  [1,0,1,0,1,1,1,1,1,1,1,1,1,0,1],
  [1,0,1,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];
const COLS = 15;
const ROWS = 13;
const START_POS = {c:1, r:1};
const GOAL_POS = {c:11, r:9};
const KEY_POSITIONS = [{c:5, r:1}, {c:11, r:7}, {c:1, r:11}];

let gameRunning = false;
let animFrame = null;
let player = {c:1, r:1, tc:1, tr:1, progress: 1};
let keysFound = 0;
let keyCollected = [false, false, false];
let moveCount = 0;
let particles = [];

function getCanvas(){ return document.getElementById('gameCanvas'); }

function startGame(){
  gameRunning = true;
  keysFound = 0;
  keyCollected = [false, false, false];
  moveCount = 0;
  player = {c: START_POS.c, r: START_POS.r, tc: START_POS.c, tr: START_POS.r, progress: 1};
  particles = [];
  
  document.getElementById('gameIntro').style.display = 'none';
  document.getElementById('gameWin').style.display   = 'none';
  document.getElementById('gameLose').style.display  = 'none';
  document.getElementById('gameArena').style.display = 'block';
  
  updateMazeHUD();
  resizeCanvas();
  
  // Input
  document.addEventListener('keydown', handleMazeKey);
  
  // Touch swipe
  const canvas = getCanvas();
  let sx, sy;
  canvas.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, {passive:true});
  canvas.addEventListener('touchend', e => {
    if (!gameRunning) return;
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      movePlayer(dx > 0 ? 1 : -1, 0);
    } else {
      movePlayer(0, dy > 0 ? 1 : -1);
    }
  }, {passive:true});
  
  cancelAnimationFrame(animFrame);
  lastTime = performance.now();
  mazeLoop(lastTime);
}

function handleMazeKey(e){
  if (!gameRunning) return;
  const map = {ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0], w:[0,-1], s:[0,1], a:[-1,0], d:[1,0]};
  if (!map[e.key]) return;
  e.preventDefault();
  movePlayer(...map[e.key]);
}

function movePlayer(dc, dr){
  if (!gameRunning || player.progress < 1) return;
  const nc = player.c + dc;
  const nr = player.r + dr;
  if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) return;
  if (MAZE[nr][nc] === 1) return;
  player.tc = nc;
  player.tr = nr;
  player.progress = 0;
  moveCount++;
  updateMazeHUD();
}

function checkCollections(){
  KEY_POSITIONS.forEach((k, i) => {
    if (!keyCollected[i] && player.c === k.c && player.r === k.r) {
      keyCollected[i] = true;
      keysFound++;
      updateMazeHUD();
      spawnParticles(k.c, k.r, '🗝', 8);
    }
  });
  if (player.c === GOAL_POS.c && player.r === GOAL_POS.r && keysFound === KEY_POSITIONS.length) {
    endGame(true);
  }
}

function updateMazeHUD(){
  document.getElementById('keyCount').textContent = keysFound;
  document.getElementById('moveCount').textContent = moveCount;
}

function resizeCanvas(){
  const canvas = getCanvas();
  if(!canvas) return;
  const wrap = canvas.parentElement;
  canvas.width  = wrap.clientWidth || 560;
  canvas.height = Math.min(300, Math.floor(window.innerHeight * 0.38));
}
window.addEventListener('resize', () => { if(gameRunning) resizeCanvas(); });

function mazeLoop(now){
  if(!gameRunning) return;
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  const canvas = getCanvas();
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Update player movement
  if (player.progress < 1) {
    player.progress += dt * 6; // cells per second
    if (player.progress >= 1) {
      player.progress = 1;
      player.c = player.tc;
      player.r = player.tr;
      checkCollections();
    }
  }

  // Draw maze
  drawMaze(ctx, canvas);

  // Draw particles
  updateParticles(ctx, dt);

  animFrame = requestAnimationFrame(mazeLoop);
}

function drawMaze(ctx, canvas) {
  const cellW = canvas.width / COLS;
  const cellH = canvas.height / ROWS;
  
  // Draw walls
  ctx.fillStyle = 'rgba(201, 123, 132, 0.25)';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (MAZE[r][c] === 1) {
        ctx.fillRect(c * cellW, r * cellH, cellW + 1, cellH + 1);
      }
    }
  }
  
  // Draw keys
  ctx.font = `${Math.min(cellW, cellH)*0.7}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  KEY_POSITIONS.forEach((k, i) => {
    if (!keyCollected[i]) {
      ctx.fillText('🗝', (k.c + 0.5) * cellW, (k.r + 0.5) * cellH);
    }
  });
  
  // Draw goal
  const pulse = Math.sin(Date.now() / 300) * 0.2 + 1;
  ctx.save();
  ctx.translate((GOAL_POS.c + 0.5) * cellW, (GOAL_POS.r + 0.5) * cellH);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = 'var(--rose)';
  ctx.font = `${Math.min(cellW, cellH)*0.9}px serif`;
  ctx.fillText('❤', 0, 0);
  ctx.restore();
  
  // Draw player
  const pc = player.c + (player.tc - player.c) * ease(player.progress);
  const pr = player.r + (player.tr - player.r) * ease(player.progress);
  const px = (pc + 0.5) * cellW;
  const py = (pr + 0.5) * cellH;
  ctx.fillStyle = 'var(--ink)';
  ctx.beginPath();
  ctx.arc(px, py, Math.min(cellW, cellH)*0.35, 0, Math.PI*2);
  ctx.fill();
}

function ease(t) {
  return t * t * (3 - 2 * t); // smoothstep
}

function spawnParticles(x, y, emoji, count) {
  const canvas = getCanvas();
  const cellW = canvas.width / COLS;
  const cellH = canvas.height / ROWS;
  const px = (x + 0.5) * cellW;
  const py = (y + 0.5) * cellH;
  
  for (let i = 0; i < count; i++) {
    particles.push({
      x: px,
      y: py,
      vx: (Math.random() - 0.5) * 100,
      vy: -Math.random() * 80 - 20,
      life: 1.0,
      emoji: emoji,
      size: 16 + Math.random() * 8,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 5,
    });
  }
}

function updateParticles(ctx, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 150 * dt;
    p.life -= dt * 1.2;
    p.rot += p.rotSpeed * dt;
    
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    
    ctx.save();
    ctx.globalAlpha = p.life;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.font = p.size + 'px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.emoji, 0, 0);
    ctx.restore();
  }
}

function endGame(won){
  gameRunning = false;
  cancelAnimationFrame(animFrame);
  document.removeEventListener('keydown', handleMazeKey);
  document.getElementById('gameArena').style.display = 'none';
  if(won){
    document.getElementById('gameWin').style.display = 'block';
    document.getElementById('revealedPass').textContent = SECRET_PASS;
    spawnPetals(28);
  } else {
    document.getElementById('gameLose').style.display = 'block';
  }
}

function scrollToLetter(){
  const section = document.querySelector('.secret-wrap');
  if(section){
    section.scrollIntoView({ behavior:'smooth', block:'start' });
    setTimeout(() => {
      const inp = document.getElementById('passInput');
      if(inp && !inp.disabled){
        inp.value = SECRET_PASS;
        inp.focus();
      }
    }, 700);
  }
}

function spawnPetals(count) {
  if (!getCanvas()) return;
  
  const canvas = getCanvas();
  const rect = canvas.getBoundingClientRect();
  const centerX = canvas.width / 2;
  const centerY = canvas.height / 2;
  
  const petals = [];
  for (let i = 0; i < count; i++) {
    petals.push({
      x: centerX,
      y: centerY,
      vx: (Math.random() - 0.5) * 200,
      vy: -Math.random() * 150 - 50,
      life: 1.0,
      emoji: HEART_EMOJIS[Math.floor(Math.random() * HEART_EMOJIS.length)],
      size: 18 + Math.random() * 12,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 10,
      wobble: Math.random() * Math.PI * 2
    });
  }
  
  function animatePetals(now) {
    const ctx = canvas.getContext('2d');
    const dt = 0.016;
    
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      p.life -= dt * 1.5;
      p.rot += p.rotSpeed * dt;
      p.wobble += dt * 4;
      
      if (p.life <= 0) {
        petals.splice(i, 1);
        continue;
      }
      
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(p.life, p.life);
      const wobbleX = Math.sin(p.wobble) * 8;
      ctx.font = p.size + 'px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.emoji, wobbleX, 0);
      ctx.restore();
    }
    
    ctx.restore();
    
    if (petals.length > 0) {
      requestAnimationFrame(animatePetals);
    }
  }
  
  requestAnimationFrame(animatePetals);
}
