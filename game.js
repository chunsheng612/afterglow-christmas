'use strict';

(() => {
 const DATA = window.XMAS_DATA;
 const $ = id => document.getElementById(id);
 const canvas = $('world');
 const ctx = canvas.getContext('2d');
 const labelsEl = $('labels');
 const hudEl = $('hud');
 const battleHudEl = $('battleHud');
 const modalEl = $('modal');
 const receiptEl = $('receipt');
 const toastEl = $('toast');

 const W = 640, H = 360, PI = Math.PI;
 const ink = '#241d33';
 const round = Math.round;
 const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
 const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
 const SAVE_KEY = 'afterglow_xmas_v2';

 // ---- Asset Preloader ----
 const ASSET_NAMES = [
  'winter_atlas', 'hall',
  'portrait_boy', 'portrait_girl', 'portrait_bes', 'portrait_ino', 'portrait_lia', 'portrait_ron', 'portrait_chef',
  'sp_boy_idle', 'sp_boy_idle_s', 'sp_boy_idle_e', 'sp_boy_idle_ne', 'sp_boy_idle_n',
  'sp_boy_s', 'sp_boy_se', 'sp_boy_e', 'sp_boy_ne', 'sp_boy_n', 'sp_boy_cast', 'sp_boy_sit', 'sp_boy_floor',
  'sp_girl_idle', 'sp_girl_idle_s', 'sp_girl_idle_e', 'sp_girl_idle_ne', 'sp_girl_idle_n',
  'sp_girl_s', 'sp_girl_se', 'sp_girl_e', 'sp_girl_ne', 'sp_girl_n', 'sp_girl_cast', 'sp_girl_sit', 'sp_girl_floor',
  'sp_bes_idle', 'sp_bes_idle_s', 'sp_bes_idle_e', 'sp_bes_idle_ne', 'sp_bes_idle_n',
  'sp_bes_s', 'sp_bes_se', 'sp_bes_e', 'sp_bes_ne', 'sp_bes_n', 'sp_bes_hold', 'sp_hd_bes_walk',
  'sp_hd_ino_walk', 'sp_hd_lia_walk', 'sp_hd_ron_walk',
  'npc_ino', 'npc_lia', 'npc_ron', 'npc_chef', 'sp_npc_chef_walk',
  'sp_imp_run', 'sp_armor_shield_walk', 'sp_armor_shield_dash', 'sp_armor_lance_walk', 'sp_armor_lance_attack',
  'sp_armor_warden_walk', 'sp_armor_warden_attack', 'sp_clock_bird',
  'fx_spell_burst', 'fx_floating_candles', 'fx_wisp', 'fx_rune_circle', 'fx_crystal_aura', 'fx_portal_glow',
  'sp_candle_flicker', 'sp_lantern_sway', 'sp_firefly_glow',
  'prop_bench', 'prop_lantern_warm', 'prop_soup_bowl', 'prop_lamp', 'prop_white_lamp',
  'prop_ledger_pair', 'prop_paper_letter', 'prop_blue_pencil', 'prop_rug_red',
  'prop_twig_branch', 'prop_camera_retro', 'prop_toast_plate', 'prop_banquet',
  'prop_crate_pastry', 'prop_desk', 'prop_scroll_map',
  'xmas_stockings', 'xmas_tree_lit', 'xmas_wreath', 'xmas_imp_action',
  'ui_icon_cast', 'ui_icon_bag', 'ui_icon_bes', 'skill_leaf', 'skill_blink', 'skill_ray', 'skill_guide',
  'item_twig', 'item_prismPin', 'item_wrap', 'item_boatFlag', 'item_charm', 'item_cookie', 'item_light'
 ];
 const imgs = {};
 for (const name of ASSET_NAMES) {
  const im = new Image();
  im.src = 'assets/' + name + '.png';
  imgs[name] = im;
 }

 // ---- Synthesized Web Audio (Celesta / Music-box Winter SFX + Gentle BGM) ----
 let audioCtx = null;
 let muted = false;
 let bgmTimer = 0;
 let bgmStep = 0;

 function ensureAudio() {
  if (muted) return null;
  if (!audioCtx) {
   const AC = window.AudioContext || window.webkitAudioContext;
   if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
 }

 function tone(freq, dur = 0.14, vol = 0.036, type = 'triangle', slideTo = null, delay = 0) {
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + dur + 0.025);
 }

 const SFX = {
  click() { tone(560, 0.07, 0.022, 'sine', 680); },
  talk() { tone(392 + Math.random() * 50, 0.08, 0.014, 'sine'); },
  starlight() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 0.03, 'sine', null, i * 0.07)); },
  leaf() { tone(620, 0.11, 0.032, 'triangle', 980); },
  blink() { tone(440, 0.14, 0.036, 'sine', 880); tone(990, 0.11, 0.024, 'sine', null, 0.05); },
  ray() { tone(523.25, 0.24, 0.04, 'sine', 784); tone(1046.5, 0.28, 0.032, 'triangle', null, 0.065); },
  hit() { tone(240, 0.1, 0.04, 'square', 130); },
  clink() { tone(920, 0.09, 0.03, 'square', 640); },
  breakShield() { tone(587, 0.14, 0.045, 'triangle', 1174); tone(880, 0.2, 0.035, 'sine', null, 0.07); },
  hurt() { tone(165, 0.2, 0.05, 'sawtooth', 92); },
  purr() { tone(587, 0.16, 0.024, 'sine'); tone(784, 0.22, 0.02, 'sine', null, 0.12); },
  reward() { [440, 554, 659, 880].forEach((f, i) => tone(f, 0.5, 0.038, 'triangle', null, i * 0.1)); },
  lamp() { [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => tone(n, 0.26, 0.036, 'triangle', null, i * 0.085)); },
  win() { [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((n, i) => tone(n, 0.34, 0.04, 'triangle', null, i * 0.105)); },
  portal() {
   tone(329.6, 0.32, 0.036, 'sine', 659.25);
   tone(523.25, 0.38, 0.032, 'triangle', 1046.5, 0.08);
   tone(783.99, 0.42, 0.025, 'sine', 1318.5, 0.16);
  },
  shutter() {
   tone(1800, 0.04, 0.04, 'square', 420);
   tone(980, 0.06, 0.03, 'triangle', 260, 0.06);
  },
  silentNight() {
   // Gentle music-box phrase of Silent Night (G-A-G-E, G-A-G-E, D-D-B, C-C-G)
   const notes = [
    [392, 0.0, 0.45], [440, 0.42, 0.25], [392, 0.65, 0.35], [329.6, 0.96, 0.72],
    [392, 1.65, 0.45], [440, 2.07, 0.25], [392, 2.30, 0.35], [329.6, 2.61, 0.72]
   ];
   for (const [f, d, dur] of notes) tone(f, dur, 0.028, 'sine', null, d);
  }
 };

 const MELODY_CALM = [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 392.00, 440.00, 523.25, 659.25, 587.33, 523.25, 0, 392.00, 0];
 const MELODY_FIGHT = [523.25, 587.33, 659.25, 783.99, 659.25, 783.99, 880.00, 783.99, 659.25, 587.33, 523.25, 659.25, 587.33, 493.88, 523.25, 0];

 function tickBgm(dt) {
  if (muted || !audioCtx || audioCtx.state !== 'running' || document.hidden) return;
  if (state.mode === 'title') return;
  const tempo = state.mode === 'battle' ? 0.34 : 0.58;
  bgmTimer += dt;
  if (bgmTimer >= tempo) {
   bgmTimer -= tempo;
   const seq = state.mode === 'battle' ? MELODY_FIGHT : MELODY_CALM;
   const note = seq[bgmStep % seq.length];
   bgmStep++;
   if (note > 0) tone(note, tempo * 0.88, state.mode === 'battle' ? 0.014 : 0.011, 'sine');
  }
 }

 // ---- Save & State ----
 function defaultSave() {
  return {
   gender: 'boy',
   sceneIdx: 0,
   easyMode: false,
   tags: false, // Clean hover-only tags by default (matching 04_遊戲!), toggleable in menu
   hold: false, // Holding Bes in arms
   pet: 0,
   mp: 10,
   mpCur: 10,
   blessingTo: '',
   blessingText: '願今夜走在雪裡的人，都能看見一盞替自己留著的燈。',
   stockingGift: '金黃小橘子',
   flags: {},
   items: {}, // { id: [name, detail, location] }
   mem: [],   // Chronological journey memories
   tech: { leaf: 0, blink: 0, ray: 0 }, // Skill mastery counters
   codex: [],
   lamps: [false, false, false, false],
   cleared: false
  };
 }

 function loadSave() {
  try {
   const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem('afterglow_xmas_v1');
   if (!raw) return defaultSave();
   const p = JSON.parse(raw);
   return Object.assign(defaultSave(), p, {
    flags: Object.assign({}, p.flags || {}),
    items: Object.assign({}, p.items || {}),
    tech: Object.assign({ leaf: 0, blink: 0, ray: 0 }, p.tech || {}),
    mem: Array.isArray(p.mem) ? p.mem : [],
    codex: Array.isArray(p.codex) ? p.codex : [],
    lamps: Array.isArray(p.lamps) && p.lamps.length === 4 ? p.lamps : [false, false, false, false]
   });
  } catch {
   return defaultSave();
  }
 }

 let save = loadSave();
 function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
 }

 const state = {
  mode: 'title', // title | intro | explore | talk | battle | modal | ending
  time: 0,
  toastUntil: 0,
  receiptUntil: 0,
  guideUntil: 0, // Starlight sense (M) timer
  castUntil: 0,
  keys: {},
  hoveredId: null,
  near: null,
  camera: { x: 320, y: 180, z: 1, tx: 320, ty: 180, tz: 1, active: false },
  introSteps: [],
  introIdx: 0,
  actorHop: {},     // { actorId: endTime }
  actorWalks: [],   // [{ id, tx, ty, spd }] live walks during dialogue!
  stageProps: [],   // [{ type, x, y, face, shield, walk }] cutscene enemy previews!
  showSockAtFeet: false,
  tourStep: -1,     // -1 = off, 0..2 = 3-button bottom-right wheel spotlight tour!
  warping: false,
  portalCooldown: 0,
  player: { x: 130, y: 294, tx: 130, ty: 294, face: 1, dir: 'SE', back: false, walk: 0, castT: 0 },
  cat: { x: 102, y: 298, tx: 102, ty: 298, face: 1, dir: 'SE', back: false, walk: 0 },
  sitting: null,   // { x, y } when sitting on a bench
  floorSit: null,  // { x, y, besState, besTimer, besTarget, bubbleTimer } when sitting with Bes
  besAct: null,    // { type: 'pet'|'think', until, stage }
  benchVisit: null,// { id, state, timer, x, y, homeX, homeY, tx, ty, face, walk }
  pendingAction: null,
  talkQueue: [],
  talkDone: null,
  talkChoices: null,
  battle: null,
  lastFloorTap: { t: 0, x: 0, y: 0 }, // For double-click/double-tap Blink!
  wisp: null,      // { sx, sy, tx, ty, t, dur } Starlight guiding wisp
  bubbles: [],     // Floating pixel expression bubbles
  particles: [],
  snow: Array.from({ length: 68 }, () => ({
   x: Math.random() * W, y: Math.random() * H,
   r: Math.random() < 0.35 ? 2 : 1,
   vy: 14 + Math.random() * 22, vx: -6 + Math.random() * 14,
   phase: Math.random() * PI * 2
  })),
  screenShake: 0,
  flashAlpha: 0,
  flashCol: '#fff2c2',
  lastLabelsHtml: ''
 };

 // ---- Direction & Geometry Helpers (ported from 04_遊戲) ----
 function dir8(dx, dy, cur = 'SE') {
  if (!dx && !dy) return cur;
  const d = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  return d[(Math.round(Math.atan2(dy, dx) / (PI / 4)) + 8) % 8];
 }

 function mapDir8(dir, face, back) {
  const d = dir || (back ? 'N' : (face < 0 ? 'W' : 'E'));
  const tbl = {
   S: ['s', 1], SE: ['se', 1], SW: ['se', -1],
   E: ['e', 1], W: ['e', -1],
   NE: ['ne', 1], NW: ['ne', -1], N: ['n', 1]
  };
  return tbl[d] || ['se', face < 0 ? -1 : 1];
 }

 function currentScene() {
  return DATA.scenes[save.sceneIdx] || DATA.scenes[0];
 }

 function currentGoal() {
  const sc = currentScene();
  const idx = save.sceneIdx;
  if (save.lamps[idx]) {
   const exitHs = sc.hotspots.find(h => (h.kind === 'portal' && h.showWhen) || h.kind === 'exit');
   return [exitHs ? exitHs.id : null, sc.goalAfter];
  }
  if (sc.id === 'courtyard') {
   if (!save.flags.seenWreath) return ['wreath', '看看拱門上的冬青花環，認識冬至與常青枝'];
   if (!save.flags.talkedRon) return ['ron', '和洛恩聊聊常青樹的由來'];
   return ['tree', sc.goalReady];
  }
  if (sc.id === 'hall') {
   if (!save.flags.seenAlmanac) return ['almanac', '翻看桌上的舊曆書抄本'];
   if (!save.flags.talkedLia) return ['lia', '和莉亞核對十二月二十五日的由來'];
   return ['orrery', sc.goalReady];
  }
  if (sc.id === 'kitchen') {
   if (!save.flags.seenStocking) return ['stocking', '看看壁爐上方掛著的毛線襪'];
   if (!save.flags.talkedChef) return ['chef', '向柚婆討碗熱湯，聽聽聖尼古拉的故事'];
   return ['cardTable', sc.goalReady];
  }
  if (sc.id === 'pier') {
   if (!save.flags.talkedPier) return ['pierTeam', '和碼頭上的同伴確認號誌燈狀況'];
   return ['beacon', sc.goalReady];
  }
  return [null, sc.goalBefore];
 }

 function visibleHotspots() {
  const sc = currentScene();
  return sc.hotspots.filter(hs => {
   if (hs.showWhen) {
    const idx = Number(hs.showWhen.replace('lamp', ''));
    if (!save.lamps[idx]) return false;
   }
   if (state.sitting && hs.kind === 'bench') return false;
   return true;
  });
 }

 // ---- Feedback & Rewards ----
 function toast(msg, sec = 2.8) {
  toastEl.textContent = msg;
  toastEl.style.opacity = '1';
  state.toastUntil = state.time + sec;
 }

 function showReceipt(text) {
  receiptEl.textContent = text;
  receiptEl.hidden = false;
  state.receiptUntil = state.time + 3.8;
 }

 function addBubble(target, kind = 'heart', dur = 1.75, ox = 0, oy = 0) {
  state.bubbles.push({ target, kind, t: 0, dur, ox, oy });
  if (state.bubbles.length > 12) state.bubbles.shift();
 }

 function addMemory(text) {
  if (!save.mem.includes(text)) {
   save.mem.push(text);
   persist();
  }
 }

 function grantKeepsake(id) {
  if (save.items[id]) return;
  const def = DATA.keepsakes[id];
  if (!def) return;
  save.items[id] = [def.name, def.detail, currentScene().title];
  persist();
  SFX.reward();
  spawnBurst(state.player.x, state.player.y - 20, '#ffe694', 14);
  showReceipt('✦ ' + def.name + '　已收入口袋');
  renderHud();
 }

 function unlockCodex(id) {
  if (!save.codex.includes(id)) {
   save.codex.push(id);
   const entry = DATA.codex.find(c => c.id === id);
   if (entry) toast('冬夜起源手札新增：' + entry.title, 3.2);
   persist();
   renderHud();
  }
 }

 function lightLamp(idx) {
  if (!save.lamps[idx]) {
   save.lamps[idx] = true;
   SFX.lamp();
   persist();
   renderHud();
  }
 }

 function earnTech(k) {
  save.tech[k] = Math.min(99, (save.tech[k] || 0) + 1);
 }

 function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
 }

 function speakerPortrait(name) {
  const map = {
   '我': save.gender === 'girl' ? 'portrait_girl' : 'portrait_boy',
   'Bes': 'portrait_bes',
   '伊諾': 'portrait_ino',
   '莉亞': 'portrait_lia',
   '洛恩': 'portrait_ron',
   '柚婆': 'portrait_chef'
  };
  const key = map[name];
  return key ? 'assets/' + key + '.png' : null;
 }

 // ---- Starlight Sense (M / Wand Wheel) ----
 function castStarlight() {
  if (state.mode !== 'explore') return;
  ensureAudio();
  standUp();
  state.pendingAction = null;
  state.player.tx = state.player.x;
  state.player.ty = state.player.y;
  state.guideUntil = state.time + 2.7;
  state.castUntil = state.time + 1.0;
  spawnBurst(state.player.x, state.player.y - 22, '#9cf0ff', 14);
  SFX.starlight();

  const [goalId, goalTxt] = currentGoal();
  const targetObj = visibleHotspots().find(h => h.id === goalId);
  if (targetObj) {
   state.wisp = {
    sx: state.player.x, sy: state.player.y - 24,
    tx: targetObj.x, ty: targetObj.y - 24,
    t: 0, dur: 1.55
   };
  }
  toast('✧ ' + goalTxt, 3.0);
  renderHud();
 }

 function standUp() {
  if (state.sitting) {
   const sc = currentScene();
   state.player.x = state.player.tx = clamp(state.sitting.x, sc.walkBounds.minX, sc.walkBounds.maxX);
   state.player.y = state.player.ty = clamp(state.sitting.y + 18, sc.walkBounds.minY, sc.walkBounds.maxY);
   state.sitting = null;
   if (state.benchVisit && state.benchVisit.state !== 'returning') {
    state.benchVisit.state = 'returning';
   }
  }
  state.floorSit = null;
  state.besAct = null;
 }

 function isBlockedByBench(x, y) {
  const sc = currentScene();
  if (!sc.bench || state.sitting) return false;
  return Math.abs(x - sc.bench.x) < 34 && Math.abs(y - (sc.bench.y - 2)) < 11;
 }

 // ---- Modal & Dialogue ----
 function closeModal() {
  modalEl.innerHTML = '';
  modalEl.className = '';
  modalEl.onclick = null;
 }

 function resumeExplore() {
  closeModal();
  state.camera.active = false;
  state.camera.tx = 320; state.camera.ty = 180; state.camera.tz = 1;
  state.stageProps = [];
  state.actorWalks = [];
  battleHudEl.hidden = true;
  hudEl.hidden = false;
  labelsEl.hidden = false;
  state.mode = 'explore';
  renderHud();
 }

 function resolveFocusPoint(focusKey, speaker) {
  const sc = currentScene();
  const key = focusKey || ({ '我': 'player', 'Bes': 'bes', '伊諾': 'ino', '莉亞': 'lia', '洛恩': 'ron', '柚婆': 'chef' }[speaker] || null);
  if (key === 'wide') return { x: 320, y: 180, z: 1.0 };
  if (key === 'player') return { x: state.player.x, y: state.player.y - 20, z: 1.78 };
  if (key === 'bes') return { x: state.cat.x, y: state.cat.y - 14, z: 1.95 };
  if (key === 'stage' && state.stageProps.length) {
   const sp = state.stageProps[0];
   return { x: sp.x, y: sp.y - 24, z: 1.88 };
  }
  const v = state.benchVisit && state.benchVisit.id === key ? state.benchVisit : null;
  if (v) return { x: v.x, y: v.y - 22, z: 1.82 };
  const npc = sc.npcs.find(n => n.id === key);
  if (npc) return { x: npc.x, y: npc.y - 22, z: 1.82 };
  const hs = sc.hotspots.find(h => h.id === key);
  if (hs) return { x: hs.x, y: hs.y - 18, z: 1.82 };
  return { x: (state.player.x + 320) * 0.5, y: Math.min(270, state.player.y - 16), z: 1.42 };
 }

 function triggerBeatActions(beat, speaker) {
  const speakerId = { '我': 'player', 'Bes': 'bes', '伊諾': 'ino', '莉亞': 'lia', '洛恩': 'ron', '柚婆': 'chef' }[speaker];
  if (speakerId) state.actorHop[speakerId] = state.time + 0.36;
  if (beat.hop) state.actorHop[beat.hop] = state.time + 0.45;
  if (beat.cast) {
   state.castUntil = state.time + 1.15;
   spawnBurst(state.player.x + state.player.face * 12, state.player.y - 26, '#ffe694', 12);
   SFX.starlight();
  }
  if (beat.bubble) addBubble(beat.bubble[0], beat.bubble[1], 1.85);
  if (beat.shake) state.screenShake = beat.shake;
  if (beat.flash) { state.flashAlpha = 0.34; state.flashCol = beat.flash; }
  if (beat.melody === 'silentNight') SFX.silentNight();
  if (beat.stageProp) {
   if (beat.stageProp === 'clear') state.stageProps = [];
   else if (beat.stageProp === 'imps') {
    state.stageProps = [
     { type: 'imp', x: 486, y: 274, face: -1, walk: 0, shield: false },
     { type: 'imp', x: 534, y: 292, face: -1, walk: 1.5, shield: false }
    ];
    spawnBurst(486, 260, '#e8f7ff', 14);
   } else if (beat.stageProp === 'armors') {
    state.stageProps = [
     { type: 'shield', x: 372, y: 266, face: -1, walk: 0, shield: true },
     { type: 'lance', x: 504, y: 274, face: -1, walk: 1, shield: false }
    ];
    spawnBurst(372, 240, '#90ecff', 16);
   } else if (beat.stageProp === 'warden') {
    state.stageProps = [
     { type: 'warden', x: 468, y: 286, face: -1, walk: 0, shield: true },
     { type: 'bird', x: 422, y: 246, face: -1, walk: 0.8, shield: false }
    ];
    spawnBurst(468, 250, '#9beeff', 18);
   }
  }
  if (beat.move) {
   const [mid, tx, ty] = beat.move;
   state.actorWalks.push({ id: mid, tx, ty, spd: mid === 'bes' ? 74 : 68 });
  }
  if (beat.sock) state.showSockAtFeet = true;
 }

 // ---- Cinematic Camera Zoom/Pan Opening Story (Newcomer-friendly Santa Origin Intro) ----
 function startOpeningCutscene() {
  standUp();
  hudEl.hidden = true;
  labelsEl.hidden = true;
  battleHudEl.hidden = true;
  state.mode = 'intro';
  state.camera = { x: 320, y: 180, z: 1.0, tx: 460, ty: 185, tz: 1.48, active: true };
  state.introSteps = [
   {
    tag: '序幕 · 星穹冬夜',
    tx: 470, ty: 175, tz: 1.56,
    speaker: '',
    text: '十二月二十四日傍晚，第一場雪輕輕落滿「星穹魔法學院」的石砌中庭。\n這是一座靠星光、湖水與暖燈度過寒冬的魔法學院——就算你從未踏進過這座城堡，今晚也歡迎一起同行。'
   },
   {
    tag: '序幕 · 紅圍巾學徒與 Bes',
    tx: 122, ty: 274, tz: 2.18,
    bubble: ['bes', 'heart'], hop: 'bes',
    speaker: '',
    text: '你是披著紅圍巾的魔法學徒，腳邊這隻怕濕雪、總愛窩在暖石旁的短腳虎斑白貓名叫 Bes。\n牠不會替你偵察找路，卻會在每個冷夜裡靜靜陪在你身旁。'
   },
   {
    tag: '序幕 · 缺了四頁的古書',
    tx: 342, ty: 268, tz: 2.02,
    bubble: ['ino', 'idea'], hop: 'ino',
    speaker: '伊諾',
    text: '喂——你總算來了！剛剛我在校史館角落翻到一本舊書《冬夜紅袍誌》，裡頭記著「聖誕老人與聖誕節」最早的起源故事！'
   },
   {
    tag: '序幕 · 紅袍送禮人的秘密',
    tx: 304, ty: 268, tz: 2.05,
    bubble: ['ron', 'note'], hop: 'ron',
    speaker: '洛恩',
    text: '大家印象裡的聖誕老人總是穿著紅白冬袍、駕著馴鹿雪橇——但其實這份傳說跨越了一千六百年，從古冬至的常青枝、十二月廿五日的星光，到西元四世紀一位悄悄把金幣投進壁爐長襪的主教一路演變而來。'
   },
   {
    tag: '序幕 · 吹散的四段回憶',
    tx: 486, ty: 214, tz: 2.12,
    speaker: '洛恩',
    text: '剛才一陣冬風把書裡最重要的四頁吹散了，正好落在學院的四盞冬夜燈旁：中庭冷杉樹、星光大廳星辰儀、暖爐廚房的壁爐長襪，還有極光碼頭的守冬號誌燈。'
   },
   {
    tag: '序幕 · 今晚的十分鐘約定',
    tx: 320, ty: 180, tz: 1.0,
    cast: true,
    speaker: '伊諾',
    text: '只要順著這四盞燈走完今夜，順手替大家趕走愛鬧的小搗蛋鬼和結霜失控的舊盔甲，就能把「聖誕老人與聖誕節的起源故事」完整拼回來！出發吧！'
   }
  ];
  state.introIdx = 0;
  renderIntroBeat();
 }

 function renderIntroBeat() {
  if (state.introIdx >= state.introSteps.length) {
   return finishOpeningCutscene();
  }
  const beat = state.introSteps[state.introIdx];
  state.camera.tx = beat.tx;
  state.camera.ty = beat.ty;
  state.camera.tz = beat.tz;
  triggerBeatActions(beat, beat.speaker);
  const portrait = speakerPortrait(beat.speaker);
  modalEl.className = 'cinema';
  modalEl.innerHTML = `
   <div class="cinemaTag">✦ ${escapeHtml(beat.tag)}</div>
   <button class="cinemaSkip" id="introSkip">略過開場動畫 ›</button>
   <div class="dialog${portrait ? ' hasPortrait' : ''}" id="introDlg">
    ${portrait ? `<img class="dlgPortrait" src="${portrait}" alt="${escapeHtml(beat.speaker)}">` : ''}
    <h3>${beat.speaker ? escapeHtml(beat.speaker) : '✦　冬夜序幕'}</h3>
    <p>${escapeHtml(beat.text)}</p>
    <span class="more">${state.introIdx + 1} / ${state.introSteps.length}　點擊繼續或按空白鍵 ▾</span>
   </div>
  `;
  SFX.talk();
  $('introSkip').onclick = e => { e.stopPropagation(); SFX.click(); finishOpeningCutscene(); };
  $('introDlg').onclick = () => { SFX.click(); state.introIdx++; renderIntroBeat(); };
 }

 function finishOpeningCutscene() {
  state.camera.tx = 320; state.camera.ty = 180; state.camera.tz = 1.0;
  state.camera.active = false;
  state.mode = 'modal';
  modalEl.className = '';
  modalEl.innerHTML = `
   <div class="panel" style="max-width:34em">
    <h2>在中庭走走 · 給第一次來學院的你</h2>
    <hr class="hr">
    <p>✦ <strong>探索與互動</strong>：點地面或用 <em>WASD／方向鍵</em>走動，點人物、長椅或物品就能靠近互動（靠近也可按 <em>E</em>）。</p>
    <p>✦ <strong>星光指引與夥伴</strong>：點右下角羅盤的<em>法杖（M）</em>亮出可互動藍光與目標金光；點<em>背包（J）</em>翻閱聖誕起源手札；點<em>貓咪（B）</em>抱起 Bes 或陪牠席地小憩。</p>
    <p>✦ <strong>輕鬆小戰鬥</strong>：點敵人施放<em>星葉微擊</em>、<em>雙擊地面</em>施放<em>星步瞬移</em>、按 <em>2／E</em> 施放<em>引光術</em>破盾點燈。隨時可開啟「輕鬆模式」或免費重試！</p>
    <div class="menuRow" style="justify-content:flex-end;margin-top:.8em">
     <button class="main" id="startWalkBtn">踏進雪夜中庭 ›</button>
    </div>
   </div>
  `;
  $('startWalkBtn').onclick = () => {
   SFX.click();
   if (!save.flags.seenWheelTour) {
    save.flags.seenWheelTour = true;
    persist();
    startWheelTour();
   } else {
    resumeExplore();
   }
  };
 }

 // ---- Interactive 3-Button Spotlight Tour for Bottom-Right Action Wheel ----
 const WHEEL_TOUR_STEPS = [
  {
   slice: 'whCast', chip: 'chipCast',
   title: '① 法杖（按 M）：星光指引',
   text: '不知道接下來可以去哪裡或點什麼嗎？點右下羅盤左上的「法杖」或按 M，場景會亮出可互動藍光，還會飛出一道金色靈火替你帶路！'
  },
  {
   slice: 'whBag', chip: 'chipBag',
   title: '② 背包（按 J）：起源手札與紀念品',
   text: '點右上「背包」或按 J，可以隨時翻閱收集到的聖誕老人起源故事、查看技能，還能點開撿到的紀念品「讓 Bes 聞一聞」！'
  },
  {
   slice: 'whBes', chip: 'chipBes',
   title: '③ 貓咪（按 B）：陪 Bes 互動',
   text: '點下方「Bes」或按 B，可以打開專屬輪盤：摸摸牠聽呼嚕聲、把牠抱進懷裡躲雪走路、陪牠席地小憩，或讓自己想想下一步！'
  }
 ];

 function startWheelTour() {
  resumeExplore();
  state.tourStep = 0;
  renderWheelTour();
 }

 function renderWheelTour() {
  // Clear previous highlights
  document.querySelectorAll('#wheel .slice.spotlit, .whChip.hi').forEach(el => el.classList.remove('spotlit', 'hi'));
  if (state.tourStep < 0 || state.tourStep >= WHEEL_TOUR_STEPS.length) {
   state.tourStep = -1;
   closeModal();
   state.mode = 'explore';
   hudEl.hidden = false;
   labelsEl.hidden = false;
   renderHud();
   return;
  }
  const st = WHEEL_TOUR_STEPS[state.tourStep];
  state.mode = 'explore';
  hudEl.hidden = false;
  labelsEl.hidden = false;
  renderHud();
  const slEl = $(st.slice);
  const chEl = $(st.chip);
  if (slEl) slEl.classList.add('spotlit');
  if (chEl) chEl.classList.add('hi');

  modalEl.className = '';
  modalEl.style.background = 'rgba(5,9,22,0.28)';
  modalEl.innerHTML = `
   <div class="box tourCard">
    <div class="tourStepDots">
     ${WHEEL_TOUR_STEPS.map((_, i) => `<span class="tourDot${i === state.tourStep ? ' on' : ''}"></span>`).join('')}
     <small style="margin-left:.35em">右下角按鈕說明 (${state.tourStep + 1}/3)</small>
    </div>
    <h3>${st.title}</h3>
    <p>${st.text}</p>
    <div class="menuRow" style="justify-content:space-between;margin-top:.35em">
     <button class="smallBtn" id="tourSkip">略過說明</button>
     <button class="main smallBtn" id="tourNext">${state.tourStep === 2 ? '開始探索！' : '下一個按鈕 ›'}</button>
    </div>
   </div>
  `;
  $('tourSkip').onclick = () => { SFX.click(); modalEl.style.background = ''; state.tourStep = -1; renderWheelTour(); };
  $('tourNext').onclick = () => {
   SFX.click();
   if (state.tourStep >= 2) { modalEl.style.background = ''; state.tourStep = -1; renderWheelTour(); }
   else { state.tourStep++; renderWheelTour(); }
  };
 }

 function currentCanDoHint() {
  const sc = currentScene();
  if (state.sitting) return '點下方「起身離開長椅」或點地面即可起身；坐一下看看同伴會不會走過來陪聊！';
  if (state.floorSit) return '正在席地陪 Bes 休息，看看牠自主散步與打盹；點地面或按移動鍵就能起身。';
  if (sc.id === 'courtyard') {
   if (!save.flags.seenWreath) return '點拱門花環看起源紙條、點雪邊長椅坐下歇息，或點右下「法杖 M」用星光找路！';
   if (!save.flags.talkedRon) return '和洛恩、伊諾聊聊冬至常青樹的故事，也可以點右下「貓咪 B」抱起 Bes 躲雪！';
   if (!save.lamps[0]) return '靠近發亮的「中庭冷杉樹」掛上最後一束常青枝，準備奪回第一頁書頁！';
   return '第一盞燈亮了！往右側「前往星光大廳 →」推進下一幕，或按 J 翻閱起源手札。';
  }
  if (sc.id === 'hall') {
   if (!save.flags.seenAlmanac) return '先點紅桌上的「舊曆書抄本」與莉亞核對日期，也可以聽伊諾的琴盒彈《平安夜》！';
   if (!save.lamps[1]) return '靠近中央「星辰儀底座」替它引光解凍（戰鬥中記得用「引光術 2/E」破寒霧盾！）。';
   return '第二盞燈亮了！往右側「前往暖爐廚房 →」找柚婆聽聖誕老人聖尼古拉的故事。';
  }
  if (sc.id === 'kitchen') {
   if (!save.flags.seenStocking) return '點壁爐上方的「壁爐毛線襪」看聖尼古拉插畫，再和柚婆聊聊這份冬夜點心！';
   if (!save.lamps[2]) return '點左邊書桌上的「冬夜祝福字條」，寫一句心意塞進毛線襪並補滿魔力！';
   return '暖身完畢！往右側「前往極光碼頭 →」迎接最後一盞守冬燈的約定。';
  }
  if (!save.flags.talkedPier) return '和碼頭上的同伴確認狀況，或先坐「碼頭長椅」吹吹風、聽洛恩聊聊湖岸燈火。';
  if (!save.lamps[3]) return '點右前方「結霜的守冬燈柱」展開最終戰（半血燈滅時用「引光術 2/E」重燃雙燈！）。';
  return '四盞燈都亮了！點碼頭上的復古相機「✦ 與大家留下冬夜紀念」合影收尾吧！';
 }

 function say(lines, onDone = null, choices = null) {
  state.mode = 'talk';
  hudEl.hidden = true;
  labelsEl.hidden = true;
  state.talkQueue = lines.slice();
  state.talkDone = onDone;
  state.talkChoices = choices;
  state.camera.active = true;
  renderNextLine();
 }

 function renderNextLine() {
  if (!state.talkQueue.length) {
   closeModal();
   state.camera.active = false;
   state.camera.tx = 320; state.camera.ty = 180; state.camera.tz = 1.0;
   state.stageProps = [];
   const cb = state.talkDone;
   state.talkDone = null;
   state.talkChoices = null;
   if (state.battle) {
    state.mode = 'battle';
    battleHudEl.hidden = false;
   } else {
    resumeExplore();
   }
   if (cb) cb();
   return;
  }
  const raw = state.talkQueue.shift();
  let beat = typeof raw === 'string' ? { text: raw } : raw;
  let speaker = beat.speaker || '', text = beat.text || '';
  if (!speaker) {
   const bar = text.indexOf('｜');
   if (bar > 0 && bar <= 10) {
    speaker = text.slice(0, bar);
    text = text.slice(bar + 1);
   }
  }
  // Smooth cinematic camera zoom & pan to speaker or focus object!
  triggerBeatActions(beat, speaker);
  const pt = resolveFocusPoint(beat.focus, speaker);
  state.camera.tx = pt.x;
  state.camera.ty = pt.y;
  state.camera.tz = beat.zoom || pt.z;

  const portrait = speakerPortrait(speaker);
  const isLast = state.talkQueue.length === 0;
  const hasChoices = isLast && state.talkChoices && state.talkChoices.length;
  modalEl.className = 'talk';
  modalEl.innerHTML = `
   <div class="dialog${portrait ? ' hasPortrait' : ''}" id="dlgBox">
    ${portrait ? `<img class="dlgPortrait" src="${portrait}" alt="${speaker}">` : ''}
    ${speaker ? `<h3>${escapeHtml(speaker)}</h3>` : `<h3>✦　${escapeHtml(currentScene().title)}</h3>`}
    <p>${escapeHtml(text)}</p>
    ${hasChoices
     ? `<div class="choices">${state.talkChoices.map((ch, i) => `<button data-ch="${i}" class="${ch.main ? 'main' : ''}">${escapeHtml(ch.label)}</button>`).join('')}</div>`
     : `<span class="more">點擊對話框或按空白鍵 ▾</span>`
    }
   </div>
  `;
  SFX.talk();
  if (hasChoices) {
   modalEl.querySelectorAll('[data-ch]').forEach(btn => {
    btn.onclick = e => {
     e.stopPropagation();
     SFX.click();
     const ch = state.talkChoices[Number(btn.dataset.ch)];
     state.talkChoices = null;
     closeModal();
     if (ch && ch.action) ch.action();
     else resumeExplore();
    };
   });
  } else {
   $('dlgBox').onclick = () => { SFX.click(); renderNextLine(); };
  }
 }

 // ---- Title Screen ----
 function showTitle() {
  state.mode = 'title';
  state.battle = null;
  hudEl.hidden = true;
  labelsEl.hidden = true;
  battleHudEl.hidden = true;
  receiptEl.hidden = true;
  const hasProgress = save.lamps.some(Boolean) || Object.keys(save.flags).length > 0;
  modalEl.className = 'title';
  modalEl.innerHTML = `
   <div class="intro">
    <div class="badge">餘光之城 · 聖誕特別番外</div>
    <h1>冬夜的四盞燈</h1>
    <div class="subtitle">與短腳貓 Bes 一起尋回聖誕節的起源星光</div>
    <p class="lead">大雪落下星穹魔法學院的冬假前夜。沿用熟悉的羅盤操作、Bes 陪伴互動與星光指引，在四幕冬夜故事與三場輕戰鬥裡，拼出聖誕節跨越千年的起源（約 10 分鐘）。</p>
    <div class="genderPick">
     <button class="genderBtn ${save.gender === 'boy' ? 'selected' : ''}" id="pickBoy">
      <img src="assets/portrait_boy.png" alt="男主角"> 紅圍巾學徒（男）
     </button>
     <button class="genderBtn ${save.gender === 'girl' ? 'selected' : ''}" id="pickGirl">
      <img src="assets/portrait_girl.png" alt="女主角"> 紅圍巾學徒（女）
     </button>
    </div>
    <div class="actions">
     ${hasProgress ? `<button class="main" id="btnContinue">繼續冬夜旅程 ›</button>` : ''}
     <button class="${hasProgress ? '' : 'main'}" id="btnNew">${hasProgress ? '重新開始' : '踏入雪夜中庭 ›'}</button>
     <button id="btnEasy">${save.easyMode ? '輕鬆模式：開 ♥×8' : '標準模式 ♥×5'}</button>
    </div>
    <div class="foot">M 星光指引 · B 陪 Bes · J 旅途背包 · E 互動 · 戰鬥支援雙擊地面瞬移</div>
   </div>
  `;
  $('pickBoy').onclick = () => { ensureAudio(); SFX.click(); save.gender = 'boy'; persist(); showTitle(); };
  $('pickGirl').onclick = () => { ensureAudio(); SFX.click(); save.gender = 'girl'; persist(); showTitle(); };
  $('btnEasy').onclick = () => { ensureAudio(); SFX.click(); save.easyMode = !save.easyMode; persist(); showTitle(); };
  if ($('btnContinue')) {
   $('btnContinue').onclick = () => { ensureAudio(); SFX.click(); enterScene(save.sceneIdx, false); };
  }
  $('btnNew').onclick = () => {
   ensureAudio(); SFX.click();
   const keepGender = save.gender, keepEasy = save.easyMode;
   save = defaultSave();
   save.gender = keepGender;
   save.easyMode = keepEasy;
   persist();
   enterScene(0, true);
  };
 }

 // ---- Exploration HUD (3-Segment Ornate Action Wheel + Status + E Prompt) ----
 function renderHud() {
  if (state.mode !== 'explore') return;
  const sc = currentScene();
  const [, goalTxt] = currentGoal();
  const itemCount = Object.keys(save.items).length;
  hudEl.innerHTML = `
   <div class="box" id="status" title="點一下或按 M 施展星光指引">
    <b>${escapeHtml(sc.title)}</b>　<small>${escapeHtml(sc.chapter)}</small><br>
    <em>✦ 魔力　${Math.floor(save.mpCur)} / ${save.mp}</em>
   </div>
   <button id="dayGoal" title="按 M 施展星光指引">✧ ${escapeHtml(goalTxt)}</button>
   <button id="menuBtn">☰ 選單</button>
   <div id="lampTracker" title="點擊開啟冬夜起源手札">
    <span>冬夜燈火</span>
    ${save.lamps.map(l => `<i class="lampDot${l ? ' lit' : ''}"></i>`).join('')}
   </div>
   <div id="canDoBar" title="點一下施展星光指引 (M)">
    <b>可以這樣做</b><span>${escapeHtml(currentCanDoHint())}</span>
   </div>
   <div id="wheelHints" aria-hidden="true">
    <div class="whChip" id="chipCast"><em>M</em>法杖 · 星光找路</div>
    <div class="whChip" id="chipBag"><em>J</em>背包 · 起源手札</div>
    <div class="whChip" id="chipBes"><em>B</em>貓咪 · 抱起 / 陪 Bes</div>
   </div>
   <div id="wheel" aria-label="快捷羅盤">
    <svg viewBox="0 0 120 120">
     <defs>
      <radialGradient id="wheelGrad" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="#22365d"/><stop offset="100%" stop-color="#101b33"/></radialGradient>
      <radialGradient id="wheelGradHover" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="#355188"/><stop offset="100%" stop-color="#19294d"/></radialGradient>
     </defs>
     <g class="slice" id="whCast" role="button" tabindex="0" aria-label="星光指引" title="星光指引 (M)">
      <path d="M60,60 L60,4 A56,56 0 0,0 11.5,88 Z"/>
      <image href="assets/ui_icon_cast.png" x="20" y="29" width="31" height="31" preserveAspectRatio="xMidYMid meet" style="image-rendering:pixelated" pointer-events="none"/>
     </g>
     <g class="slice" id="whBag" role="button" tabindex="0" aria-label="旅途背包與手札" title="旅途背包與冬夜手札 (J)">
      <path d="M60,60 L108.5,88 A56,56 0 0,0 60,4 Z"/>
      <image href="assets/ui_icon_bag.png" x="70" y="30" width="29" height="29" preserveAspectRatio="xMidYMid meet" style="image-rendering:pixelated" pointer-events="none"/>
      <circle class="badge-dot" cx="95" cy="28" r="7.8"/><text class="badge-txt" x="95" y="28.5">${itemCount}</text>
     </g>
     <g class="slice" id="whBes" role="button" tabindex="0" aria-label="陪 Bes" title="陪 Bes 互動 (B)">
      <path d="M60,60 L11.5,88 A56,56 0 0,0 108.5,88 Z"/>
      <image href="assets/ui_icon_bes.png" x="45" y="77" width="30" height="30" preserveAspectRatio="xMidYMid meet" style="image-rendering:pixelated" pointer-events="none"/>
     </g>
     <circle class="hub" cx="60" cy="60" r="11"/><text class="hub-star" x="60" y="60.5">✧</text>
    </svg>
   </div>
   ${state.sitting
    ? `<button class="main" id="prompt">起身離開長椅</button>`
    : state.near && !state.floorSit
     ? `<button class="main" id="prompt">E　${escapeHtml(state.near.label)}</button>`
     : ''
   }
  `;

  $('status').onclick = castStarlight;
  $('dayGoal').onclick = castStarlight;
  $('canDoBar').onclick = castStarlight;
  $('chipCast').onclick = castStarlight;
  $('chipBag').onclick = () => { ensureAudio(); SFX.click(); openJournal('codex'); };
  $('chipBes').onclick = () => { ensureAudio(); SFX.click(); openBesWheel(); };
  $('menuBtn').onclick = () => { ensureAudio(); SFX.click(); openMenu(); };
  $('lampTracker').onclick = () => { ensureAudio(); SFX.click(); openJournal('codex'); };
  $('whCast').onclick = castStarlight;
  $('whBag').onclick = () => { ensureAudio(); SFX.click(); openJournal('codex'); };
  $('whBes').onclick = () => { ensureAudio(); SFX.click(); openBesWheel(); };
  if ($('prompt')) {
   $('prompt').onclick = () => {
    ensureAudio(); SFX.click();
    if (state.sitting) { standUp(); toast('你拍拍衣角從長椅起身。', 1.8); renderHud(); }
    else runHotspot(state.near);
   };
  }
  updateHoverLabels();
 }

 function updateHoverLabels() {
  if (state.mode !== 'explore') {
   if (state.lastLabelsHtml) { labelsEl.innerHTML = ''; state.lastLabelsHtml = ''; }
   return;
  }
  const guideActive = state.guideUntil > state.time;
  const [goalId] = currentGoal();
  let html = '';
  for (const hs of visibleHotspots()) {
   const isHover = state.hoveredId === hs.id;
   const isTarget = hs.id === goalId;
   const show = isHover || save.tags || guideActive || (hs.kind === 'exit') || (hs.kind === 'portal');
   if (!show) continue;
   const yTop = hs.y - (hs.h || 48) - 4;
   html += `<button class="tag${isHover ? ' hovered' : ''}${isTarget ? ' target' : ''}" data-ref="${hs.id}" style="left:${hs.x / W * 100}%;top:${yTop / H * 100}%">${escapeHtml(hs.label)}</button>`;
  }
  if (!save.hold && (state.hoveredId === 'bes' || guideActive)) {
   html += `<button class="tag${state.hoveredId === 'bes' ? ' hovered' : ''}" data-ref="bes" style="left:${state.cat.x / W * 100}%;top:${(state.cat.y - 34) / H * 100}%">Bes</button>`;
  }
  if (html !== state.lastLabelsHtml) {
   labelsEl.innerHTML = html;
   state.lastLabelsHtml = html;
   labelsEl.querySelectorAll('.tag').forEach(el => {
    el.onclick = e => {
     e.stopPropagation();
     ensureAudio();
     SFX.click();
     const ref = el.dataset.ref;
     if (ref === 'bes') petBes();
     else {
      const hs = visibleHotspots().find(h => h.id === ref);
      if (hs) walkToAndInteract(hs);
     }
    };
   });
  }
 }

 // ---- Bes Companion System (4-Segment Radial Wheel, Pet, Hold, Sit, Think) ----
 function petBes() {
  save.pet = (save.pet || 0) + 1;
  persist();
  standUp();
  state.pendingAction = null;
  state.player.tx = state.player.x;
  state.player.ty = state.player.y;
  if (!save.hold) {
   const sc = currentScene();
   const tx = clamp(state.player.x + state.player.face * 22, sc.walkBounds.minX, sc.walkBounds.maxX);
   state.cat.x = state.cat.tx = tx;
   state.cat.y = state.cat.ty = state.player.y + 2;
   state.cat.face = -state.player.face;
   state.cat.dir = state.cat.face < 0 ? 'W' : 'E';
   state.cat.walk = 0;
  }
  state.besAct = { type: 'pet', until: state.time + 2.2, stage: 0 };
  addBubble(save.hold ? 'player' : 'bes', 'heart', 1.9);
  setTimeout(() => addBubble(save.hold ? 'player' : 'bes', 'note', 1.7, 5, -5), 360);
  spawnBurst(save.hold ? state.player.x : state.cat.x, (save.hold ? state.player.y : state.cat.y) - 18, '#ffd4e6', 8);
  SFX.purr();
  toast(save.pet > 2 ? 'Bes 把臉往你掌心蹭了蹭，發出暖暖的呼嚕聲。' : 'Bes 舒服地瞇起眼睛，尾巴輕輕掃過你的鞋面。');
 }

 function openBesWheel() {
  if (state.mode !== 'explore') return;
  state.mode = 'modal';
  hudEl.hidden = true;
  labelsEl.hidden = true;
  const holdLabel = save.hold ? '放牠下來' : '抱起來';
  const holdSub = save.hold ? '自由散步' : '窩進懷裡';
  const holdIcon = save.hold ? '↓' : '↑';
  const wedges = [
   {
    path: 'M150,150 L51,51 A140,140 0 0,1 249,51 Z',
    ix: 150, iy: 47, lx: 150, ly: 68, sx: 150, sy: 84,
    icon: '♥', label: '摸摸頭', sub: '呼嚕撒嬌', primary: false,
    fn: () => { resumeExplore(); petBes(); }
   },
   {
    path: 'M150,150 L249,51 A140,140 0 0,1 249,249 Z',
    ix: 230, iy: 130, lx: 230, ly: 152, sx: 230, sy: 168,
    icon: holdIcon, label: holdLabel, sub: holdSub, primary: false,
    fn: () => {
     save.hold = !save.hold;
     const sc = currentScene();
     state.cat.x = clamp(state.player.x + (save.hold ? 0 : state.player.face * 20), sc.walkBounds.minX, sc.walkBounds.maxX);
     state.cat.y = clamp(state.player.y + (save.hold ? 0 : 4), sc.walkBounds.minY, sc.walkBounds.maxY);
     state.floorSit = null;
     persist();
     resumeExplore();
     addBubble(save.hold ? 'player' : 'bes', save.hold ? 'heart' : 'paw', 1.8);
     spawnBurst(state.player.x, state.player.y - 24, '#ffe5a6', 8);
     tone(save.hold ? 494 : 392, 0.18, 0.025, 'sine');
     toast(save.hold ? 'Bes 把下巴靠在你手臂上，躲開冷冰冰的雪地。' : 'Bes 輕輕跳下來，伸了個長長的懶腰。');
    }
   },
   {
    path: 'M150,150 L249,249 A140,140 0 0,1 51,249 Z',
    ix: 150, iy: 218, lx: 150, ly: 240, sx: 150, sy: 256,
    icon: '♪', label: '陪牠坐一下', sub: '席地小憩', primary: true,
    fn: () => {
     standUp();
     state.pendingAction = null;
     state.player.tx = state.player.x;
     state.player.ty = state.player.y;
     state.floorSit = {
      x: state.player.x, y: state.player.y,
      besState: 'idle', besTimer: 1.5, besTarget: null, bubbleTimer: 1.1
     };
     if (!save.hold) {
      const sc = currentScene();
      state.cat.x = clamp(state.player.x + 22, sc.walkBounds.minX, sc.walkBounds.maxX);
      state.cat.y = state.player.y + 2;
      state.cat.face = -1;
      state.cat.dir = 'SW';
      state.cat.walk = 0;
     }
     resumeExplore();
     addBubble('player', 'heart', 1.6);
     setTimeout(() => addBubble('bes', 'note', 1.8), 350);
     tone(392, 0.22, 0.022, 'sine');
     tone(494, 0.26, 0.02, 'sine', null, 0.16);
     toast('你陪著 Bes 坐了下來，點一下地板或移動即可起身。');
    }
   },
   {
    path: 'M150,150 L51,249 A140,140 0 0,1 51,51 Z',
    ix: 70, iy: 130, lx: 70, ly: 152, sx: 70, sy: 168,
    icon: '✧', label: '想想下一步', sub: '輕聲提示', primary: false,
    fn: () => {
     resumeExplore();
     state.besAct = { type: 'think', until: state.time + 2.6, stage: 0 };
     addBubble('player', 'think', 1.3);
     setTimeout(() => addBubble(save.hold ? 'player' : 'bes', 'paw', 1.5), 600);
     tone(440, 0.14, 0.02, 'sine');
     tone(523, 0.18, 0.02, 'sine', null, 0.16);
     toast('✧ ' + currentGoal()[1], 3.4);
    }
   }
  ];

  modalEl.className = '';
  modalEl.innerHTML = `
   <div id="besWheelWrap">
    <button class="closeX" id="bwClose" aria-label="關閉">×</button>
    <svg viewBox="0 0 300 300" aria-label="Bes 互動輪盤">
     <defs>
      <radialGradient id="bwGrad" cx="50%" cy="50%" r="60%"><stop offset="0%" stop-color="#273e6a"/><stop offset="100%" stop-color="#111d36"/></radialGradient>
      <radialGradient id="bwGradHover" cx="50%" cy="50%" r="60%"><stop offset="0%" stop-color="#385792"/><stop offset="100%" stop-color="#1b2d54"/></radialGradient>
      <radialGradient id="bwGradGold" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="#f7d586"/><stop offset="100%" stop-color="#c68936"/></radialGradient>
      <radialGradient id="bwGradGoldHover" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="#ffe5a6"/><stop offset="100%" stop-color="#d89b44"/></radialGradient>
     </defs>
     ${wedges.map((w, i) => `
      <g class="bwSlice${w.primary ? ' primary' : ''}" role="button" tabindex="0" data-bw="${i}" aria-label="${w.label}">
       <path d="${w.path}"/>
       <text class="bwIcon" x="${w.ix}" y="${w.iy}">${w.icon}</text>
       <text class="bwLabel" x="${w.lx}" y="${w.ly}">${w.label}</text>
       <text class="bwSub" x="${w.sx}" y="${w.sy}">${w.sub}</text>
      </g>
     `).join('')}
    </svg>
    <div id="besWheelHub">
     <img src="assets/portrait_bes.png" alt="Bes">
     <span>BES</span>
    </div>
   </div>
  `;
  modalEl.onclick = e => { if (e.target === modalEl) resumeExplore(); };
  $('bwClose').onclick = () => { SFX.click(); resumeExplore(); };
  modalEl.querySelectorAll('.bwSlice').forEach(el => {
   const idx = Number(el.dataset.bw);
   el.onclick = e => { e.stopPropagation(); SFX.click(); wedges[idx].fn(); };
  });
 }

 // ---- 4-Tab Ornate Backpack / Journal & Item Inspection (J) ----
 function getAffinity() {
  const f = save.flags;
  const tier = (v, isBes = false) => isBes ? (v >= 4.5 ? '離不開你' : v >= 2.8 ? '呼嚕黏人' : '陪在腳邊') : (v >= 4.5 ? '摯友' : v >= 3 ? '信賴' : v >= 1.5 ? '漸熟' : '初識');
  const besV = clamp(1.8 + (save.pet || 0) * 0.55 + (save.hold ? 0.6 : 0) + (save.lamps[2] ? 0.6 : 0), 0, 5);
  const inoV = clamp(1 + (f.talkedIno ? 1 : 0) + (save.lamps[0] ? 1 : 0) + (f.talkedInoHall ? 1 : 0) + (save.lamps[3] ? 1 : 0), 0, 5);
  const liaV = clamp(0.8 + (f.talkedLia ? 1.2 : 0) + (save.lamps[1] ? 1.4 : 0) + (f.talkedKitchenFriends ? 0.8 : 0) + (save.lamps[3] ? 0.8 : 0), 0, 5);
  const ronV = clamp(1 + (f.talkedRon ? 1.2 : 0) + (save.lamps[0] ? 1 : 0) + (f.talkedKitchenFriends ? 0.8 : 0) + (save.lamps[3] ? 1 : 0), 0, 5);
  const chefV = clamp(0.5 + (f.talkedChef ? 2 : 0) + (f.wroteCard ? 2 : 0), 0, 5);
  return [
   { name: 'Bes', val: besV, bes: true, img: 'assets/ui_icon_bes.png', note: save.pet ? `摸過 ${save.pet} 次 · ${save.hold ? '正窩在懷裡' : '陪在你腳邊'}` : '一路陪你走過冬夜' },
   { name: '伊諾', val: inoV, img: 'assets/npc_ino.png', note: save.lamps[3] ? '一起守住了冬夜碼頭' : f.talkedInoHall ? '轉著走音琴盒哼起平安夜' : '在中庭忙著幫大家掛燈' },
   { name: '莉亞', val: liaV, img: 'assets/npc_lia.png', note: save.lamps[1] ? '一起解開了十二月廿五日的星曆' : f.talkedLia ? '攤開舊曆書認真核對年份' : '正在星光大廳查閱舊曆書' },
   { name: '洛恩', val: ronV, img: 'assets/npc_ron.png', note: save.lamps[0] ? '和你一起點亮中庭冷杉' : '從北林撿來了風落常青枝' },
   { name: '柚婆', val: chefV, img: 'assets/npc_chef.png', note: f.wroteCard ? '收好了你放進毛線襪的祝福小卡' : f.talkedChef ? '替你多添了半杓熱騰騰奶油湯' : '正在暖爐廚房熬冬夜熱湯' }
  ].map(a => ({ ...a, label: tier(a.val, a.bes) }));
 }

 function inspectItem(id) {
  const entry = save.items[id];
  const def = DATA.keepsakes[id];
  if (!entry || !def) return openJournal('items');
  state.mode = 'modal';
  modalEl.className = '';
  modalEl.innerHTML = `
   <div class="panel itemPopup">
    <button class="closeX" id="itClose" aria-label="關閉">×</button>
    <div class="itemEyebrow">✦ 冬夜紀念品</div>
    <div class="itemFrame"><img src="assets/${def.icon}.png" alt="${escapeHtml(entry[0])}"></div>
    <h2>${escapeHtml(entry[0])}</h2>
    <p class="itemDesc">${escapeHtml(entry[1])}</p>
    <div class="itemLoc">拾獲地點 · ${escapeHtml(entry[2])}</div>
    <div class="itemBtns">
     <button class="main" id="itBack">回到口袋</button>
     <button id="itBes">讓 Bes 看看</button>
    </div>
   </div>
  `;
  $('itClose').onclick = () => { SFX.click(); openJournal('items'); };
  $('itBack').onclick = () => { SFX.click(); openJournal('items'); };
  $('itBes').onclick = () => {
   resumeExplore();
   addBubble(save.hold ? 'player' : 'bes', 'heart', 1.9);
   setTimeout(() => addBubble(save.hold ? 'player' : 'bes', 'paw', 1.6, 5, -4), 260);
   SFX.purr();
   toast('Bes 湊過來嗅了嗅「' + entry[0] + '」，滿意地晃了晃尾巴。');
  };
 }

 function openJournal(tab = 'codex') {
  if (state.mode === 'battle') return;
  state.mode = 'modal';
  hudEl.hidden = true;
  labelsEl.hidden = true;
  const items = Object.entries(save.items);
  const skills = [
   { k: 'leaf', name: '星葉微擊', cls: 'nature', tag: '自然 · 主動', cost: '消耗 0 魔力', desc: '點擊敵人或按空白鍵施放旋葉星光。對破防目標造成雙倍傷害。', uses: save.tech.leaf || 0 },
   { k: 'blink', name: '星步瞬移', cls: 'blink', tag: '移動 · 主動', cost: '消耗 1 魔力', desc: '戰鬥中雙擊地面、按右鍵或按 1／Shift 化成星光殘影瞬間閃避。', uses: save.tech.blink || 0 },
   { k: 'ray', name: '引光術', cls: '', tag: '光影 · 主動', cost: '消耗 1 魔力', desc: '按 2／E 或點右下金燈，融化寒霧護盾並重燃熄滅的碼頭燈柱。', uses: save.tech.ray || 0 },
   { k: 'guide', name: '星光指引', cls: '', tag: '感知 · 基礎', cost: '消耗 0 魔力（按 M）', desc: '展開微弱星光，讓場景短暫顯出可互動藍光與指引金光。', uses: null }
  ];

  const tabs = [
   ['codex', '冬夜起源', save.codex.length + '/4'],
   ['items', '口袋和回憶', items.length],
   ['skills', '技能', '4'],
   ['about', '關於我', '']
  ];

  let body = '';
  if (tab === 'codex') {
   body = `
    <p><em>✦ 當前目標：${escapeHtml(currentGoal()[1])}</em></p>
    <div class="codexGrid">
     ${DATA.codex.map(entry => {
      const on = save.codex.includes(entry.id);
      return `
       <div class="codexCard${on ? '' : ' locked'}">
        <span class="era">${on ? entry.era : '尚未點亮對應燈火'}</span>
        <h3>${on ? entry.title : '？？？'}</h3>
        <p>${on ? entry.summary : '繼續與同伴探索冬夜場景、點亮燈火後解鎖。'}</p>
       </div>
      `;
     }).join('')}
    </div>
   `;
  } else if (tab === 'items') {
   body = items.length
    ? `<div class="grid">${items.map(([k, [n, d, loc]]) => {
     const icon = (DATA.keepsakes[k]?.icon) || 'item_charm';
     return `<button type="button" class="bagItem" data-item="${k}"><div class="bagItemIcon"><img src="assets/${icon}.png" alt="${escapeHtml(n)}"></div><div class="bagItemTxt"><b>${escapeHtml(n)}</b><small>${escapeHtml(loc)} · ${escapeHtml(d)}</small></div><span>›</span></button>`;
    }).join('')}</div>`
    : `<p class="fine">口袋裡暫時還是空的。去中庭掛上常青枝，或跟同伴聊聊吧。</p>`;
   if (save.mem.length) {
    body += `<hr class="hr"><h3>冬夜回憶</h3><div class="bagMem">${save.mem.map(m => `<div>✧ ${escapeHtml(m)}</div>`).join('')}</div>`;
   }
  } else if (tab === 'skills') {
   body = `<div class="skillGrid">${skills.map(s => `
    <div class="skillCard">
     <div class="skillIcon ${s.cls}"><img src="assets/skill_${s.k}.png" alt="${s.name}"></div>
     <div class="skillBody">
      <div class="skillHead"><b>${s.name}</b><span class="skillTag">${s.tag}</span></div>
      <div class="skillDesc">${s.desc}</div>
      <div class="skillMeta">✦ ${s.cost}${s.uses !== null ? ` · 本次已施放 ${s.uses} 次` : ''}</div>
     </div>
    </div>
   `).join('')}</div>`;
  } else {
   const aff = getAffinity();
   body = `
    <div class="menuRow" style="align-items:center;justify-content:space-between">
     <div class="genderPick" style="margin:0">
      <button class="genderBtn ${save.gender === 'boy' ? 'selected' : ''}" id="bagBoy"><img src="assets/portrait_boy.png" alt="男角"> 男角</button>
      <button class="genderBtn ${save.gender === 'girl' ? 'selected' : ''}" id="bagGirl"><img src="assets/portrait_girl.png" alt="女角"> 女角</button>
     </div>
     <small>點亮燈火：${save.lamps.filter(Boolean).length}/4 · 摸 Bes：${save.pet || 0} 次</small>
    </div>
    <hr class="hr">
    <h3>✦ 夥伴友善度</h3>
    <div class="affGrid">
     ${aff.map(a => `
      <div class="affCard">
       <div class="affAvatar"><img src="${a.img}" alt="${a.name}"></div>
       <div class="affBody">
        <div class="affTop"><b>${a.name}</b><em>${a.label}</em></div>
        <div class="affBar"><div class="affFill${a.bes ? ' bes' : ''}" style="width:${Math.round(a.val / 5 * 100)}%"></div></div>
        <div class="affNote">${escapeHtml(a.note)}</div>
       </div>
      </div>
     `).join('')}
    </div>
   `;
  }

  modalEl.className = '';
  modalEl.innerHTML = `
   <div class="panel">
    <button class="closeX" id="jnClose" aria-label="關閉">×</button>
    <h2>我的背包　·　冬夜番外</h2>
    <div class="bagTabs" role="tablist">
     ${tabs.map(([id, lbl, cnt]) => `<button class="bagTab${tab === id ? ' active' : ''}" data-tab="${id}">${lbl}${cnt !== '' ? `<span class="tabCnt">${cnt}</span>` : ''}</button>`).join('')}
    </div>
    ${body}
    <div class="menuRow" style="justify-content:flex-end;margin-top:.72em">
     <button class="main" id="jnDone">回到旅程</button>
    </div>
   </div>
  `;
  modalEl.onclick = e => { if (e.target === modalEl) resumeExplore(); };
  $('jnClose').onclick = () => { SFX.click(); resumeExplore(); };
  $('jnDone').onclick = () => { SFX.click(); resumeExplore(); };
  modalEl.querySelectorAll('.bagTab').forEach(b => {
   b.onclick = () => { SFX.click(); openJournal(b.dataset.tab); };
  });
  modalEl.querySelectorAll('[data-item]').forEach(b => {
   b.onclick = () => { SFX.click(); inspectItem(b.dataset.item); };
  });
  if ($('bagBoy')) $('bagBoy').onclick = () => { SFX.click(); save.gender = 'boy'; persist(); openJournal('about'); };
  if ($('bagGirl')) $('bagGirl').onclick = () => { SFX.click(); save.gender = 'girl'; persist(); openJournal('about'); };
 }

 // ---- Scene & Magic Portal Management ----
 function visiblePortals() {
  const sc = currentScene();
  return (sc.portals || []).filter(pt => {
   if (pt.showWhen) {
    const idx = Number(pt.showWhen.replace('lamp', ''));
    return !!save.lamps[idx];
   }
   return true;
  });
 }

 function usePortal(portal) {
  if (state.warping || !portal) return;
  standUp();
  state.warping = true;
  state.pendingAction = null;
  state.player.walk = 0;
  SFX.portal();
  spawnBurst(state.player.x, state.player.y - 22, portal.color || '#7ce8ff', 22);
  const fade = $('warpFade');
  if (fade) fade.classList.add('on');
  setTimeout(() => {
   enterScene(portal.target, false, portal.spawnX, portal.spawnY);
   state.portalCooldown = 1.6;
   spawnBurst(state.player.x, state.player.y - 22, portal.color || '#7ce8ff', 18);
   setTimeout(() => {
    if (fade) fade.classList.remove('on');
    state.warping = false;
   }, 90);
  }, 390);
 }

 function enterScene(idx, showOpening = false, customX = null, customY = null) {
  save.sceneIdx = clamp(idx, 0, DATA.scenes.length - 1);
  persist();
  const sc = currentScene();
  standUp();
  state.battle = null;
  state.pendingAction = null;
  state.benchVisit = null;
  state.wisp = null;
  state.bubbles = [];
  state.hoveredId = null;
  state.near = null;
  const sx = customX != null ? customX : sc.spawn.x;
  const sy = customY != null ? customY : sc.spawn.y;
  state.player.x = state.player.tx = sx;
  state.player.y = state.player.ty = sy;
  state.player.face = sx > 320 ? -1 : 1;
  state.player.dir = sx > 320 ? 'SW' : 'SE';
  state.player.walk = 0;
  state.cat.x = state.cat.tx = clamp(sx + (sx > 320 ? 28 : -28), sc.walkBounds.minX, sc.walkBounds.maxX);
  state.cat.y = state.cat.ty = clamp(sy + 4, sc.walkBounds.minY, sc.walkBounds.maxY);
  state.cat.face = state.player.face;
  state.cat.dir = state.player.dir;
  state.cat.walk = 0;
  resumeExplore();

  if (showOpening && idx === 0 && !save.flags.openedIntro) {
   save.flags.openedIntro = true;
   addMemory('冬假前夜的第一場雪落下，我和 Bes 在中庭聽見「不留名字的紅袍送禮人」與四盞冬夜燈的傳說。');
   persist();
   startOpeningCutscene();
  } else if (idx === 1 && !save.flags.enteredHall) {
   save.flags.enteredHall = true;
   persist();
   say([
    '推開拱門，星光大廳兩側的壁爐劈啪燃燒，空氣裡飄著松木與舊紙頁的香氣。',
    'Bes 一進大廳就朝著左邊壁爐前的暖光蹭過去，尾巴舒舒服服地翹了起來。',
    '莉亞｜你來得正好。我把晴硯借我的舊曆書攤開了——我一直想知道，十二月二十五日這個日子究竟是怎麼訂下來的。'
   ]);
  } else if (idx === 2 && !save.flags.enteredKitchen) {
   save.flags.enteredKitchen = true;
   persist();
   say([
    '暖爐廚房裡熱氣騰騰，大鍋裡翻滾著濃郁的蔬菜奶油湯。壁爐正上方晾著三隻五顏六色的毛線襪。',
    '柚婆｜哎喲，剛從雪地進來吧？先站到爐火旁烤烤手，湯馬上盛給你們！',
    'Bes 熟門熟路地溜到暖石附近，眼睛直勾勾盯著那幾隻毛線襪。'
   ]);
  } else if (idx === 3 && !save.flags.enteredPier) {
   save.flags.enteredPier = true;
   persist();
   say([
    '夜空掛著淡綠與金黃交織的極光，對岸的星穹城堡倒映在冬湖上。',
    '洛恩｜前頭那盞替晚歸船隻指引的守冬燈柱結霜了……而且，有東西把路擋住了。'
   ]);
  }
 }

 function walkToAndInteract(hs) {
  standUp();
  const sc = currentScene();
  if (hs.kind === 'bench') {
   if (dist(state.player.x, state.player.y, hs.x, hs.y) < 72) {
    runHotspot(hs);
    return;
   }
   state.player.tx = clamp(hs.x, sc.walkBounds.minX, sc.walkBounds.maxX);
   state.player.ty = clamp(hs.y + 16, sc.walkBounds.minY, sc.walkBounds.maxY);
   state.pendingAction = hs;
   return;
  }
  const tx = clamp(hs.x + (state.player.x < hs.x ? -34 : 34), sc.walkBounds.minX, sc.walkBounds.maxX);
  const ty = clamp(hs.y + 8, sc.walkBounds.minY, sc.walkBounds.maxY);
  state.player.tx = tx;
  state.player.ty = ty;
  state.pendingAction = hs;
 }

 // ---- Scene Interactions ----
 function runHotspot(hs) {
  const id = hs.id;
  const sc = currentScene();

  // Bench Sitting + Visiting Companion Chat (ported from 04_遊戲!)
  if (hs.kind === 'bench') {
   standUp();
   state.sitting = { x: hs.x, y: hs.y };
   state.player.x = state.player.tx = hs.x - 6;
   state.player.y = state.player.ty = hs.y - 3;
   state.player.face = -1;
   state.player.dir = 'SW';
   state.player.walk = 0;
   if (!save.hold) {
    state.cat.x = hs.x + 15;
    state.cat.y = hs.y - 9;
    state.cat.face = -1;
    state.cat.dir = 'SW';
    state.cat.walk = 0;
   }
   addBubble('player', 'note', 1.6);
   if (!save.hold) setTimeout(() => addBubble('bes', 'zzz', 1.9), 300);
   toast('你和 Bes 在長椅上歇了一會兒，點地面或移動就能起身。');
   const chat = DATA.benchChats[sc.id];
   if (chat && !save.flags['bench_' + sc.id]) {
    const npc = sc.npcs.find(n => n.id === chat.visitor);
    if (npc) {
     state.benchVisit = {
      id: npc.id, state: 'waiting', timer: 1.6,
      x: npc.x, y: npc.y, homeX: npc.x, homeY: npc.y,
      tx: hs.x + 36, ty: hs.y + 8, face: -1, walk: 0,
      lines: chat.lines, flag: 'bench_' + sc.id
     };
    }
   }
   renderHud();
   return;
  }

  // Scene 1: Courtyard
  if (id === 'wreath') {
   save.flags.seenWreath = true;
   persist();
   say([
    { focus: 'wreath', zoom: 2.05, text: '拱門上掛著剛編好的冷杉與紅果冬青花環，還帶著北林清晨的松脂清香。' },
    { focus: 'wreath', zoom: 2.15, bubble: ['player', 'idea'], text: '花環緞帶下夾著晴硯工整的抄錄紙條：「在『聖誕節』定名之前，古羅馬在十二月慶祝農神節（Saturnalia），人們互贈蠟燭和小禮；北歐則在白晝最短的冬至舉辦耶魯節（Yule），點燃粗大的冬至原木，把隆冬仍綠著的冷杉帶進屋裡。」' },
    { focus: 'player', zoom: 1.85, speaker: '我', text: '字條最後寫著一句話——「那是人類在最長的寒夜裡，對彼此說：太陽和春天還會回來。」' }
   ]);
   return;
  }
  if (id === 'ron') {
   save.flags.talkedRon = true;
   persist();
   say([
    { focus: 'ron', bubble: ['ron', 'note'], speaker: '洛恩', text: '這些冷杉枝是我從北林邊撿來的風落枝。隆冬時幾乎所有葉子都掉光了，只有常青樹還留著一點翠綠。' },
    { focus: 'player', speaker: '我', text: '所以大家才會把常青樹搬進家裡、掛滿燈火當作聖誕樹嗎？' },
    { focus: 'ron', hop: 'ron', speaker: '洛恩', text: '對。北歐的耶魯節和古羅馬農神節都在冬至點燈、掛常青枝、互相送禮。後來過聖誕節的人，把這份「一起撐過最長黑夜」的習俗也留了下來。' },
    { focus: 'tree', zoom: 1.85, speaker: '洛恩', text: '中庭那棵冷杉還差最後幾束常青枝和書頁——我們過去一起把它點亮吧！' }
   ]);
   return;
  }
  if (id === 'ino') {
   save.flags.talkedIno = true;
   persist();
   say([
    { focus: 'ino', hop: 'ino', bubble: ['ino', 'star'], speaker: '伊諾', text: '古羅馬過農神節的時候，連平常最嚴肅的老師和長輩都會和大家同桌吃點心、互送蠟燭和小禮物！真希望學院天天都是農神節！' },
    { focus: 'tree', zoom: 1.78, bubble: ['ino', 'think'], speaker: '伊諾', text: '不過等等……剛才我瞄到中庭冷杉後面的雪堆裡，有幾頂紅色的歪帽子在偷晃！八成是那群愛惡作劇的小搗蛋鬼！' },
    { focus: 'ino', speaker: '伊諾', text: '要是牠們敢來搶常青枝，記得點敵人施放「星葉微擊」，看到地上的紅圈就走開或雙擊地面「星步瞬移」喔！' }
   ]);
   return;
  }
  if (id === 'tree') {
   if (save.lamps[0]) {
    say([{ focus: 'tree', zoom: 1.85, text: '中庭的冷杉樹亮著溫柔的暖金燈火，積雪在星光下閃閃發亮。' }], null, [
     { label: '重玩「霜影小搗蛋鬼」戰鬥', action: () => startBattle('imps') },
     { label: '繼續探索', main: true }
    ]);
    return;
   }
   say([
    { focus: 'tree', zoom: 1.9, cast: true, text: '你剛舉高最後一束冷杉枝，正準備夾回《冬夜紅袍誌》第一頁——' },
    { focus: 'stage', zoom: 1.95, stageProp: 'imps', shake: 0.22, text: '「噗噗！」冷杉後的雪堆突然炸開，兩隻戴著紅歪帽的小搗蛋鬼一溜煙竄了出來，抱起裝著常青枝與蠟燭的小籃子就往中庭亂跑！' },
    { focus: 'ron', hop: 'ron', speaker: '洛恩', text: '牠們把常青枝和第一頁書頁都搶走了！' },
    { focus: 'ino', hop: 'ino', speaker: '伊諾', text: 'Bes 你待在乾石階上看好我們！點敵人施放「星葉微擊」，雙擊地面就能「星步瞬移」閃雪球，上吧！' }
   ], () => startBattle('imps'));
   return;
  }
  if (hs.kind === 'portal') {
   return usePortal(hs);
  }
  if (id === 'toHall') return usePortal(visiblePortals().find(p => p.id === 'toHall') || { target: 1, spawnX: 118, spawnY: 296 });

  // Scene 2: Hall
  if (id === 'almanac') {
   save.flags.seenAlmanac = true;
   persist();
   say([
    { focus: 'almanac', zoom: 2.05, text: '桌上攤著一本泛黃的舊曆書抄本，十二月二十五日那一格被莉亞用細鉛筆輕輕圈了起來。' },
    { focus: 'almanac', zoom: 2.15, bubble: ['player', 'idea'], text: '頁邊註記著：「西元 336 年的羅馬年曆首次記載教會在 12 月 25 日紀念耶穌誕生。古籍並未寫明耶穌確切的出生月日，這一天恰好接在冬至與古羅馬『無敵太陽神節（Sol Invictus）』之後。」' },
    { focus: 'orrery', zoom: 1.7, text: '底下補寫了一行小字：「Christ\'s Mass（基督的彌撒）後來慢慢唸成了 Christmas——人們把伯利恆之星與新生的光，疊進了一年最冷的長夜裡。」' }
   ]);
   return;
  }
  if (id === 'lia') {
   save.flags.talkedLia = true;
   persist();
   say([
    { focus: 'lia', bubble: ['lia', 'think'], speaker: '莉亞', text: '我把校史館的舊年表核對了三遍才敢確定——原來十二月二十五日並不是古書裡查到的精確生日數字，而是西元四世紀時，大家選在冬至後的『太陽回歸之日』一起紀念耶穌誕生。' },
    { focus: 'player', speaker: '我', text: '難怪聖誕節既有古老冬至的燭火，又有伯利恆之星的傳說。' },
    { focus: 'lia', bubble: ['lia', 'idea'], hop: 'lia', speaker: '莉亞', text: '沒錯！原本慶祝太陽回歸的日子、指引旅人的星光，還有「光回到長夜」的祝願，全都在十二月二十五日合而為一了。' },
    { focus: 'orrery', zoom: 1.78, speaker: '莉亞', text: '《冬夜紅袍誌》的第二頁就卡在星辰儀底座的薄霜裡——我們過去替它引光解凍吧！' }
   ]);
   return;
  }
  if (id === 'inoHall') {
   save.flags.talkedInoHall = true;
   persist();
   say([
    { focus: 'ino', zoom: 1.95, melody: 'silentNight', bubble: ['ino', 'note'], text: '伊諾輕輕轉動手中那只稍微走音的小琴盒，一段緩慢清澈的《平安夜》旋律在大廳裡迴盪開來。' },
    { focus: 'ino', hop: 'ino', speaker: '伊諾', text: '聽出來了嗎？晴硯說這首《平安夜》最初是 1818 年奧地利一間小教堂在管風琴壞掉那晚，神父和老師臨時拿一把吉他寫出來的。' },
    { focus: 'player', bubble: ['player', 'heart'], speaker: '伊諾', text: '樂器不完美、曆法也不是精準算出來的——可只要大家聚在暖燈下一起唱，好像就成了最棒的節日。' }
   ]);
   return;
  }
  if (id === 'orrery') {
   if (save.lamps[1]) {
    say([{ focus: 'orrery', zoom: 1.8, text: '黃金星辰儀緩緩旋轉，穹頂灑下溫暖的伯利恆星光。' }], null, [
     { label: '重玩「失控舊儀仗盔甲」戰鬥', action: () => startBattle('armors') },
     { label: '繼續探索', main: true }
    ]);
    return;
   }
   say([
    { focus: 'orrery', zoom: 1.9, cast: true, text: '你走近星辰儀底座伸出手，齒輪忽然發出一聲低沉的金屬震響！' },
    { focus: 'stage', zoom: 1.95, stageProp: 'armors', shake: 0.25, flash: '#9ee8ff', text: '喀啦啦！兩副靜立在柱旁的古舊儀仗盔甲踏出紅地毯，盾面瞬間浮起一層冰藍色的寒霧護盾！' },
    { focus: 'lia', hop: 'lia', speaker: '莉亞', text: '糟了！冬夜寒氣讓舊守衛機制誤判有人私闖星曆架！' },
    { focus: 'stage', zoom: 1.85, speaker: '莉亞', text: '注意看那層冰藍色的寒霧盾——直接用「星葉微擊」會被彈開！先按「引光術」（2 或 E）把暖光照上去破盾，再趁暈眩追擊！' }
   ], () => startBattle('armors'));
   return;
  }
  if (id === 'toKitchen') return usePortal(visiblePortals().find(p => p.id === 'toKitchen') || { target: 2, spawnX: 120, spawnY: 300 });

  // Scene 3: Kitchen (Core Santa Claus / Saint Nicholas Origin Story!)
  if (id === 'stocking') {
   save.flags.seenStocking = true;
   persist();
   say([
    { focus: 'stocking', zoom: 2.15, text: '壁爐正上方掛著三隻烘得暖呼呼的厚毛線襪，散發著淡淡的橘皮與肉桂暖香。' },
    { focus: 'stocking', zoom: 2.25, bubble: ['player', 'idea'], text: '襪口露出幾顆圓滾滾的金黃小橘子，旁邊壓著《冬夜紅袍誌》第三頁的插畫——一位披著深紅長袍、趁夜從窗邊悄悄投下金幣布袋的主教！' },
    { focus: 'chef', zoom: 1.88, speaker: '柚婆', text: '嘿嘿，認出來了吧？快來大鍋這邊喝碗熱湯，我把這位「最早的聖誕老人」的故事從頭說給你聽！' }
   ]);
   return;
  }
  if (id === 'chef') {
   save.flags.talkedChef = true;
   persist();
   say([
    { focus: 'chef', hop: 'chef', bubble: ['chef', 'heart'], speaker: '柚婆', text: '來來來，每人先捧一碗熱騰騰的奶油蔬菜湯！沒喊餓的我也多添半杓！' },
    { focus: 'player', speaker: '我', text: '柚婆，剛才我看到壁爐毛線襪裡塞著小橘子，那就是聖誕老人最早的起源嗎？' },
    { focus: 'stocking', zoom: 2.0, speaker: '柚婆', text: '答對啦！西元四世紀小亞細亞「米拉城」有位心地極好的主教，叫作聖尼古拉（Saint Nicholas）。城裡有戶貧窮的父親籌不出三個女兒的嫁妝，急得整夜睡不著。' },
    { focus: 'chef', zoom: 1.9, speaker: '柚婆', text: '聖尼古拉聽說以後，趁著寒夜披上深紅斗篷，把裝滿金幣的小袋從窗戶和煙囪悄悄投進屋裡——不偏不倚，正好掉進晾在壁爐旁烘乾的長襪裡！' },
    { focus: 'chef', hop: 'chef', bubble: ['chef', 'star'], speaker: '柚婆', text: '因為他做好事不肯留名字，大家從此有了「掛聖誕襪」和「匿名送禮」的習慣。後來荷蘭人暱稱他 Sinterklaas，傳到遠方唸著唸著就成了 Santa Claus——也就是現在的聖誕老人！' }
   ]);
   return;
  }
  if (id === 'friendsKitchen') {
   save.flags.talkedKitchenFriends = true;
   persist();
   say([
    { focus: 'lia', zoom: 1.9, bubble: ['lia', 'idea'], speaker: '莉亞', text: '原來「聖誕老人」的模樣是慢慢長出來的！西元四世紀米拉城的聖尼古拉給了紅袍、長襪與匿名送禮；1823 年的詩作《聖尼古拉的造訪》替他加上了馴鹿雪橇與煙囪；近代插畫才把紅白冬袍定型下來。' },
    { focus: 'ron', zoom: 1.9, bubble: ['ron', 'heart'], speaker: '洛恩', text: '一千六百年裡，名字和衣服換過好幾次，但最重要的事情始終沒變——在最冷的夜裡，不圖回報，悄悄替需要的人留一份暖意。' },
    { focus: 'bes', zoom: 2.05, bubble: ['bes', 'paw'], speaker: '我', text: '連 Bes 都窩在暖石旁護著那隻偷藏的舊襪子不放呢。去左邊桌上寫一張冬夜祝福字條，塞進壁爐毛線襪裡吧！' }
   ]);
   return;
  }
  if (id === 'cardTable') return openBlessingCard();
  if (id === 'toPier') return usePortal(visiblePortals().find(p => p.id === 'toPier') || { target: 3, spawnX: 118, spawnY: 300 });

  // Scene 4: Pier
  if (id === 'pierTeam') {
   save.flags.talkedPier = true;
   persist();
   say([
    { focus: 'ino', zoom: 1.9, speaker: '伊諾', text: '呼——湖邊的風好冷！對岸城堡的燈火全亮著，只有我們這頭的守冬號誌燈被霜封住了。' },
    { focus: 'lia', zoom: 1.9, speaker: '莉亞', text: '《冬夜紅袍誌》最後一頁就貼在燈柱旁。一旦這盞號誌燈熄著，夜裡回港的船就會迷失靠岸方向。' },
    { focus: 'ron', zoom: 1.9, speaker: '洛恩', text: '前面有寒霧正在聚集，恐怕會有舊守衛現身。別怕，我們就在身後替你壓陣——靠近右前方的守冬燈柱吧！' }
   ]);
   return;
  }
  if (id === 'beacon') {
   if (save.lamps[3]) {
    say([{ focus: 'beacon', zoom: 1.8, text: '碼頭的守冬燈火與兩側星燈溫暖明亮，在極光下照出一條通往湖心的金色水路。' }], null, [
     { label: '重玩最終戰「霜鐘守衛」', action: () => startBattle('warden') },
     { label: '留下冬夜紀念合影', main: true, action: () => showEnding() }
    ]);
    return;
   }
   say([
    { focus: 'beacon', zoom: 1.9, cast: true, text: '你舉起法杖靠近結霜的守冬燈柱，冰冷湖面驟然捲起一陣刺骨白霧！' },
    { focus: 'stage', zoom: 1.95, stageProp: 'warden', shake: 0.32, flash: '#9ceeff', text: '咚——！高大的「霜鐘守衛」披著深藍斗篷踏步現身，長劍指向燈柱，身旁一隻結霜的發條鳥拍翼鳴叫！' },
    { focus: 'ino', hop: 'ino', speaker: '伊諾', text: '牠把碼頭當成封鎖禁區了！記得雙擊地面施放「星步瞬移」躲開紅圈，再用「星葉微擊」削弱牠！' },
    { focus: 'lia', hop: 'lia', speaker: '莉亞', text: '最重要的一招：要是牠張開寒霜結界吹熄左右兩盞碼頭燈，馬上對熄滅的燈柱施放「引光術」（2 或 E）——只要雙燈重燃，結界就會立刻瓦解！' }
   ], () => startBattle('warden'));
   return;
  }
  if (id === 'finalePhoto') {
   SFX.shutter();
   state.flashAlpha = 0.85;
   state.flashCol = '#ffffff';
   setTimeout(() => showEnding(), 260);
   return;
  }
 }

 function openBlessingCard() {
  state.mode = 'modal';
  hudEl.hidden = true;
  labelsEl.hidden = true;
  modalEl.className = '';
  const gifts = ['金黃小橘子', '暖呼呼肉桂糖', '手繪星星書籤'];
  let pickedGift = save.stockingGift || gifts[0];
  let picked = save.blessingText;
  modalEl.innerHTML = `
   <div class="panel">
    <button class="closeX" id="cardClose" aria-label="關閉">×</button>
    <h2>冬夜祝福小卡與長襪小禮</h2>
    <p class="fine">像西元四世紀的聖尼古拉一樣，不留名字也可以——挑一份放進壁爐長襪的小禮，再寫下一句祝福吧。</p>
    <hr class="hr">
    <p><label>想留給誰（可留白）：<br><input id="inpTo" maxlength="16" placeholder="例如：家裡、朋友、晚歸的船員" value="${escapeHtml(save.blessingTo)}"></label></p>
    <p style="margin-top:.5em">挑一份塞進長襪的小禮：</p>
    <div class="menuRow" id="giftPick">
     ${gifts.map(g => `<button class="smallBtn${g === pickedGift ? ' main' : ''}" data-g="${g}">${g}</button>`).join('')}
    </div>
    <p style="margin-top:.45em">選一句祝福：</p>
    <div class="menuRow" id="presetMsgs">
     <button class="smallBtn" data-m="願今夜走在雪裡的人，都能看見一盞替自己留著的燈。">為雪夜行者留燈</button>
     <button class="smallBtn" data-m="黑夜再長，太陽和春天總會回來。冬夜平安。">冬至平安祝福</button>
     <button class="smallBtn" data-m="不用知道是誰放的，願你明天早晨在襪子裡發現好消息。">聖尼古拉的匿名心意</button>
    </div>
    <div class="notePreview" id="msgPreview">${escapeHtml(picked)}</div>
    <div class="menuRow" style="justify-content:flex-end;margin-top:.75em">
     <button class="main" id="cardSave">把「${escapeHtml(pickedGift)}」與字條放進長襪</button>
    </div>
   </div>
  `;
  $('cardClose').onclick = () => { SFX.click(); resumeExplore(); };
  modalEl.querySelectorAll('#giftPick button').forEach(b => {
   b.onclick = () => {
    SFX.click();
    pickedGift = b.dataset.g;
    modalEl.querySelectorAll('#giftPick button').forEach(x => x.classList.toggle('main', x === b));
    $('cardSave').textContent = `把「${pickedGift}」與字條放進長襪`;
   };
  });
  modalEl.querySelectorAll('#presetMsgs button').forEach(b => {
   b.onclick = () => { SFX.click(); picked = b.dataset.m; $('msgPreview').textContent = picked; };
  });
  $('cardSave').onclick = () => {
   save.blessingTo = $('inpTo').value.trim();
   save.blessingText = picked;
   save.stockingGift = pickedGift;
   save.flags.wroteCard = true;
   save.mpCur = save.mp;
   lightLamp(2);
   unlockCodex('nicholas');
   grantKeepsake('wrap');
   addMemory(`在柚婆的暖爐廚房把「${pickedGift}」與冬夜祝福字條悄悄塞進壁爐毛線襪。`);
   persist();
   closeModal();
   say([
    { focus: 'stocking', zoom: 2.1, bubble: ['chef', 'heart'], text: `你把「${pickedGift}」和折好的字條輕輕塞進壁爐上暖呼呼的毛線襪裡${save.blessingTo ? `，紙角寫著給「${save.blessingTo}」` : ''}。` },
    { focus: 'chef', zoom: 1.9, hop: 'chef', speaker: '柚婆', text: '喝碗熱湯暖暖身子，再帶著這只橘香小布包吧！魔力與體力全都補滿啦！' },
    { focus: 'toPier', zoom: 1.75, speaker: '柚婆', text: '暖爐廚房的第三盞冬夜燈也亮起來了。走進右邊的「極光傳送門」，就能出發去碼頭點亮最後一盞燈囉！' }
   ]);
  };
 }

 // ---- Real-Time Pixel Action Combat (with Double-Click Blink!) ----
 function startBattle(kind) {
  closeModal();
  standUp();
  labelsEl.hidden = true;
  hudEl.hidden = true;
  battleHudEl.hidden = false;
  state.mode = 'battle';
  state.particles = [];

  const maxHp = save.easyMode ? 8 : 5;
  const b = {
   kind, t: 0, hp: maxHp, maxHp, mp: save.mp, maxMp: save.mp, inv: 0.6,
   x: 150, y: 294, tx: 150, ty: 294, face: 1, dir: 'E', walk: 0, castT: 0,
   selectedSkill: 'leaf', cdLeaf: 0, cdBlink: 0, cdRay: 0,
   wave: 1, maxWaves: kind === 'warden' ? 3 : 2,
   enemies: [], shots: [], hazards: [], beams: [], afterimages: [], pops: [], lamps: [], pickups: [],
   combo: 0, hitstop: 0, hoveredEnemy: null,
   bannerUntil: 0, shieldHintShown: false, bossPhase: 1, bossBarrier: false, done: false
  };
  state.battle = b;

  if (kind === 'imps') {
   $('battleTitle').textContent = '霜影小搗蛋鬼';
   $('bossBarWrap').hidden = true;
   spawnImpWave(b, 1);
   setBattleBanner('點敵人或按空白鍵施放「星葉微擊」，雙擊地面「星步瞬移」閃避雪球！', 5);
  } else if (kind === 'armors') {
   $('battleTitle').textContent = '失控的舊儀仗盔甲';
   $('bossBarWrap').hidden = true;
   spawnArmorWave(b, 1);
   setBattleBanner('先用「引光術」（2/E）融化寒霧護盾，再以「星葉微擊」擊退盔甲！', 5.5);
  } else if (kind === 'warden') {
   $('battleTitle').textContent = '極光碼頭｜霜鐘守衛';
   $('bossBarWrap').hidden = false;
   $('bossBarLabel').textContent = '霜鐘守衛（第一階段：破霧）';
   b.lamps = [{ id: 'lampL', x: 170, y: 248, lit: true }, { id: 'lampR', x: 470, y: 248, lit: true }];
   spawnWardenBoss(b);
   setBattleBanner('躲開霜斬紅區並用「星葉微擊」削弱守衛；燈滅時用「引光術」重燃碼頭燈！', 5.5);
  }
  updateBattleHud();
 }

 function setBattleBanner(text, dur = 3.2) {
  if (!state.battle) return;
  state.battle.bannerUntil = state.battle.t + dur;
  $('battleBanner').textContent = text;
  $('battleBanner').style.opacity = '1';
 }

 function spawnImpWave(b, wave) {
  b.wave = wave;
  const count = wave === 1 ? 2 : 3;
  const spdMul = save.easyMode ? 0.72 : 1;
  for (let i = 0; i < count; i++) {
   b.enemies.push({
    type: 'imp', x: 420 + (i % 2) * 84, y: 256 + i * 26,
    homeX: 430 + (i % 2) * 70, homeY: 258 + i * 24,
    hp: 3, maxHp: 3, r: 22, face: -1, walk: Math.random() * 4,
    atkCd: (1.5 + i * 0.75) / spdMul, hitFlash: 0, stun: 0, shield: false
   });
  }
 }

 function spawnArmorWave(b, wave) {
  b.wave = wave;
  const spdMul = save.easyMode ? 0.72 : 1;
  if (wave === 1) {
   b.enemies.push({
    type: 'shield', x: 458, y: 286, hp: 5, maxHp: 5, r: 28, face: -1, walk: 0,
    atkCd: 2.2 / spdMul, windup: 0, dashT: 0, dashDx: 0, dashDy: 0,
    hitFlash: 0, stun: 0, shield: true, shieldRegen: 0
   });
  } else {
   b.enemies.push(
    {
     type: 'shield', x: 426, y: 266, hp: 4, maxHp: 4, r: 27, face: -1, walk: 0,
     atkCd: 2.3 / spdMul, windup: 0, dashT: 0, dashDx: 0, dashDy: 0,
     hitFlash: 0, stun: 0, shield: true, shieldRegen: 0
    },
    {
     type: 'lance', x: 504, y: 306, hp: 4, maxHp: 4, r: 26, face: -1, walk: 1,
     atkCd: 1.8 / spdMul, windup: 0, dashT: 0, dashDx: 0, dashDy: 0,
     hitFlash: 0, stun: 0, shield: false, shieldRegen: 0
    }
   );
  }
 }

 function spawnWardenBoss(b) {
  const spdMul = save.easyMode ? 0.72 : 1;
  b.enemies.push({
   type: 'warden', boss: true, x: 472, y: 288, hp: 18, maxHp: 18, r: 34, face: -1, walk: 0,
   atkCd: 1.9 / spdMul, windup: 0, hitFlash: 0, stun: 0, shield: false
  });
  spawnFrostBirds(b, 1);
 }

 function spawnFrostBirds(b, count) {
  const spdMul = save.easyMode ? 0.72 : 1;
  for (let i = 0; i < count; i++) {
   b.enemies.push({
    type: 'bird', x: 520 - i * 44, y: 244 + i * 32, hp: 2, maxHp: 2, r: 19, face: -1, walk: i * 1.3,
    atkCd: (2.2 + i * 0.9) / spdMul, hitFlash: 0, stun: 0, shield: false
   });
  }
 }

 function addBattlePop(x, y, text, col = '#ffe99a') {
  if (!state.battle) return;
  state.battle.pops.push({ x, y, text, col, t: 0, dur: 0.95 });
 }

 function spawnBurst(x, y, col = '#a6f6ff', n = 10) {
  for (let i = 0; i < n; i++) {
   const ang = (PI * 2 * i) / n + Math.random() * 0.4;
   const spd = 28 + Math.random() * 68;
   state.particles.push({
    x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 12,
    col, r: Math.random() < 0.45 ? 3 : 2, t: 0, dur: 0.42 + Math.random() * 0.25
   });
  }
 }

 function castLeaf(targetX, targetY) {
  const b = state.battle;
  if (!b || b.done || b.cdLeaf > 0) return;
  let tx = targetX, ty = targetY;
  if (tx == null) {
   const alive = b.enemies.filter(e => e.hp > 0);
   if (!alive.length) return;
   alive.sort((a, c) => dist(b.x, b.y, a.x, a.y) - dist(b.x, b.y, c.x, c.y));
   tx = alive[0].x; ty = alive[0].y - 16;
  }
  const dx = tx - b.x, dy = ty - (b.y - 18);
  const len = Math.max(1, Math.hypot(dx, dy));
  b.face = dx >= 0 ? 1 : -1;
  b.dir = dir8(dx, dy, b.dir);
  const power = b.combo >= 4;
  b.castT = 0.22;
  b.cdLeaf = power ? 0.34 : 0.38;
  earnTech('leaf');
  b.shots.push({
   x: b.x + b.face * 12, y: b.y - 18,
   vx: (dx / len) * (power ? 375 : 330), vy: (dy / len) * (power ? 375 : 330),
   life: 1.5, rot: 0, power
  });
  SFX.leaf();
 }

 function castBlink(tx, ty) {
  const b = state.battle;
  if (!b || b.done) return;
  if (b.cdBlink > 0) return addBattlePop(b.x, b.y - 44, '瞬移冷卻中', '#b6dcff');
  if (b.mp < 1) return addBattlePop(b.x, b.y - 44, '魔力不足', '#b6dcff');
  const sc = currentScene();
  if (tx == null) {
   let mx = (state.keys.ArrowRight || state.keys.KeyD ? 1 : 0) - (state.keys.ArrowLeft || state.keys.KeyA ? 1 : 0);
   let my = (state.keys.ArrowDown || state.keys.KeyS ? 1 : 0) - (state.keys.ArrowUp || state.keys.KeyW ? 1 : 0);
   if (!mx && !my) {
    const threat = b.hazards[0] || b.enemies.find(e => e.hp > 0);
    if (threat) { mx = b.x - threat.x; my = b.y - threat.y; } else mx = -b.face;
   }
   const l = Math.max(1, Math.hypot(mx, my));
   tx = b.x + (mx / l) * 125;
   ty = b.y + (my / l) * 70;
  }
  const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy), maxD = 145;
  const nx = clamp(d > maxD ? b.x + (dx / d) * maxD : tx, sc.walkBounds.minX, sc.walkBounds.maxX);
  const ny = clamp(d > maxD ? b.y + (dy / d) * maxD : ty, sc.walkBounds.minY, sc.walkBounds.maxY);

  for (let i = 0; i < 6; i++) {
   const f = i / 6;
   b.afterimages.push({ x: b.x + (nx - b.x) * f, y: b.y + (ny - b.y) * f, face: nx >= b.x ? 1 : -1, dir: dir8(nx - b.x, ny - b.y, b.dir), t: 0, dur: 0.42 + i * 0.04 });
  }
  b.x = b.tx = nx; b.y = b.ty = ny;
  b.mp = Math.max(0, b.mp - 1);
  b.cdBlink = 1.5;
  b.inv = Math.max(b.inv, 0.48);
  b.selectedSkill = 'leaf';
  earnTech('blink');
  spawnBurst(nx, ny - 16, '#84ecff', 10);
  SFX.blink();
 }

 function castRay(clickX, clickY) {
  const b = state.battle;
  if (!b || b.done) return;
  if (b.cdRay > 0) return addBattlePop(b.x, b.y - 44, '引光冷卻中', '#ffe79e');
  if (b.mp < 1) return addBattlePop(b.x, b.y - 44, '魔力不足', '#ffe79e');

  let target = null, targetKind = 'enemy';
  const unlitLamps = b.lamps.filter(lp => !lp.lit);
  if (unlitLamps.length) {
   unlitLamps.sort((a, c) => dist(clickX ?? b.x, clickY ?? b.y, a.x, a.y) - dist(clickX ?? b.x, clickY ?? b.y, c.x, c.y));
   target = unlitLamps[0]; targetKind = 'lamp';
  } else {
   const shielded = b.enemies.filter(e => e.hp > 0 && e.shield);
   const pool = shielded.length ? shielded : b.enemies.filter(e => e.hp > 0);
   if (!pool.length) return;
   pool.sort((a, c) => dist(clickX ?? b.x, clickY ?? b.y, a.x, a.y - 16) - dist(clickX ?? b.x, clickY ?? b.y, c.x, c.y - 16));
   target = pool[0];
  }

  b.mp = Math.max(0, b.mp - 1);
  b.cdRay = 1.1;
  b.castT = 0.34;
  b.face = target.x >= b.x ? 1 : -1;
  b.selectedSkill = 'leaf';
  earnTech('ray');
  b.beams.push({ x1: b.x + b.face * 10, y1: b.y - 24, x2: target.x, y2: targetKind === 'lamp' ? target.y - 18 : target.y - 22, t: 0, dur: 0.55 });
  SFX.ray();

  if (targetKind === 'lamp') {
   target.lit = true;
   spawnBurst(target.x, target.y - 18, '#ffe07a', 16);
   addBattlePop(target.x, target.y - 42, '✦ 碼頭燈點亮！', '#ffe68c');
   if (b.lamps.every(lp => lp.lit) && b.bossBarrier) {
    const boss = b.enemies.find(e => e.boss && e.hp > 0);
    if (boss) {
     b.bossBarrier = false; boss.shield = false; boss.stun = 4.2; boss.hitFlash = 0.4;
     b.beams.push(
      { x1: b.lamps[0].x, y1: b.lamps[0].y - 20, x2: boss.x, y2: boss.y - 24, t: 0, dur: 0.85 },
      { x1: b.lamps[1].x, y1: b.lamps[1].y - 20, x2: boss.x, y2: boss.y - 24, t: 0, dur: 0.85 }
     );
     state.flashAlpha = 0.38; state.flashCol = '#ffe99a'; state.screenShake = 0.25;
     SFX.breakShield();
     addBattlePop(boss.x, boss.y - 54, '寒霜結界瓦解！', '#ffe994');
     setBattleBanner('雙燈齊亮，寒霜結界碎裂！快趁現在用「星葉微擊」攻擊守衛！', 4.2);
     $('bossBarLabel').textContent = '霜鐘守衛（破防！快攻擊）';
    }
   } else {
    setBattleBanner('亮起一盞了！快用「引光術」點亮另一盞熄滅的燈柱！', 3.4);
   }
  } else if (target.shield) {
   target.shield = false; target.stun = 3.6; target.hitFlash = 0.35; target.shieldRegen = 7.5;
   spawnBurst(target.x, target.y - 20, '#ffe68a', 16);
   SFX.breakShield();
   addBattlePop(target.x, target.y - 48, '✦ 破除寒霧盾！', '#ffe98f');
   setBattleBanner('莉亞｜漂亮！寒霧盾融化了，快用「星葉微擊」追擊！', 3);
  } else {
   damageEnemy(b, target, 1, '#ffe694', '引光 -1');
   target.stun = Math.max(target.stun, 1.1);
  }
 }

 function damageEnemy(b, e, dmg, col = '#a9ffbf', label = null) {
  e.hp = Math.max(0, e.hp - dmg);
  e.hitFlash = 0.22;
  b.combo = (b.combo || 0) + 1;
  b.hitstop = Math.max(b.hitstop || 0, e.hp <= 0 ? 0.055 : 0.028);
  state.screenShake = Math.max(state.screenShake, e.hp <= 0 ? 0.12 : 0.055);
  // Physical knockback impulse for small enemies so hits feel punchy!
  if (e.type === 'imp' || e.type === 'bird') {
   const kDir = e.x >= b.x ? 1 : -1;
   e.x = clamp(e.x + kDir * 16, 120, 588);
   e.hopV = 72;
  }
  spawnBurst(e.x, e.y - 18, col, e.hp <= 0 ? 15 : 9);
  addBattlePop(e.x, e.y - 38, label || ('-' + dmg), col);
  SFX.hit();

  if (e.boss && e.hp > 0) {
   if (b.bossPhase === 1 && e.hp <= 10) {
    b.bossPhase = 2; b.bossBarrier = true; e.shield = true; e.windup = 0; b.hazards = [];
    b.lamps.forEach(lp => { lp.lit = false; });
    state.screenShake = 0.28; state.flashAlpha = 0.3; state.flashCol = '#9ee8ff';
    $('bossBarLabel').textContent = '霜鐘守衛（第二階段：寒霜結界）';
    setBattleBanner('兩盞碼頭燈被吹熄了！用「引光術」（2/E 或點燈柱）重燃雙燈破除結界！', 6);
   } else if (b.bossPhase === 2 && !b.bossBarrier && e.hp <= 5) {
    b.bossPhase = 3; spawnFrostBirds(b, 1);
    $('bossBarLabel').textContent = '霜鐘守衛（最終階段：冬夜收尾）';
    setBattleBanner('伊諾｜守衛快停下來了！避開環狀霜波，再來幾記星葉微擊！', 4.5);
   }
  }
  if (e.hp <= 0) {
   spawnBurst(e.x, e.y - 20, '#ffe394', 18);
   // Drop glowing collectible pickup (橘子金幣 / 星光糖) for instant reward loop!
   if (!e.boss) {
    const pKind = b.hp < b.maxHp ? 'hp' : 'mp';
    b.pickups.push({ x: e.x, y: clamp(e.y, 248, 326), kind: pKind, t: 0, dur: 9.5 });
   }
   checkBattleProgress(b);
  }
 }

 function damagePlayer(b, msg) {
  if (b.inv > 0 || b.done) return;
  b.hp = Math.max(0, b.hp - 1);
  b.combo = 0;
  b.inv = 1.25;
  state.screenShake = 0.24; state.flashAlpha = 0.26; state.flashCol = '#ff7b8e';
  SFX.hurt();
  addBattlePop(b.x, b.y - 44, '-1 ♥', '#ff8e9e');
  if (msg) setBattleBanner(msg, 2.8);
  if (b.hp <= 0) { b.done = true; showBattleRetry(b.kind); }
 }

 function checkBattleProgress(b) {
  const remaining = b.enemies.filter(e => e.hp > 0);
  if (b.kind === 'imps') {
   if (!remaining.length) {
    if (b.wave === 1) { setBattleBanner('奪回第一批常青枝！最後幾隻小搗蛋鬼跑出來了！', 3.4); spawnImpWave(b, 2); }
    else winBattle(b);
   }
  } else if (b.kind === 'armors') {
   if (!remaining.length) {
    if (b.wave === 1) { setBattleBanner('第一副盔甲停下了！盾衛與長槍衛一起步出紅地毯！', 3.6); spawnArmorWave(b, 2); }
    else winBattle(b);
   }
  } else if (b.kind === 'warden') {
   const boss = b.enemies.find(e => e.boss);
   if (boss && boss.hp <= 0) { b.enemies.forEach(e => { e.hp = 0; }); winBattle(b); }
  }
 }

 function showBattleRetry(kind) {
  battleHudEl.hidden = true;
  state.mode = 'modal';
  modalEl.className = '';
  modalEl.innerHTML = `
   <div class="panel" style="max-width:28em;text-align:center">
    <h2>先退回安全線喘口氣！</h2>
    <p>伊諾與洛恩拉住你的袖子，Bes 立刻貼到你腳邊蹭了蹭。不用擔心，重來一次體力和魔力都會補滿！</p>
    <div class="menuRow" style="justify-content:center;margin-top:.85em">
     <button class="main" id="retryNow">立刻重試這場戰鬥</button>
     <button id="retryEasy">${save.easyMode ? '目前為輕鬆模式 ♥×8' : '切換輕鬆模式（♥×8、敵速減慢）'}</button>
     <button id="retryBack">先回場景整理一下</button>
    </div>
   </div>
  `;
  $('retryNow').onclick = () => { SFX.click(); startBattle(kind); };
  $('retryEasy').onclick = () => { SFX.click(); save.easyMode = true; persist(); startBattle(kind); };
  $('retryBack').onclick = () => { SFX.click(); state.battle = null; resumeExplore(); };
 }

 function winBattle(b) {
  b.done = true;
  SFX.win();
  state.flashAlpha = 0.42; state.flashCol = '#ffe9a8';
  setTimeout(() => {
   const kind = b.kind;
   state.battle = null;
   battleHudEl.hidden = true;
   if (kind === 'imps') {
    lightLamp(0); unlockCodex('evergreen'); grantKeepsake('twig');
    addMemory('從紅歪帽小搗蛋鬼手裡奪回常青枝與《冬夜紅袍誌》第一頁，點亮中庭第一盞冬夜燈。');
    say([
     { focus: 'tree', zoom: 1.9, cast: true, flash: '#ffe9a8', text: '歪帽小搗蛋鬼丟下滿懷冷杉枝與小蠟燭，一溜煙鑽回雪堆不見了！你舉起法杖，替中庭冷杉點亮整樹暖金星燈！' },
     { focus: 'ron', hop: 'ron', bubble: ['ron', 'star'], speaker: '洛恩', text: '常青枝亮起來了，第一頁書頁也拿回來了。無論是古羅馬農神節、北歐耶魯節，還是今天的聖誕夜，人們把綠色與燭光帶進隆冬，都是在約定春天一定會回來。' },
     { focus: 'bes', zoom: 2.0, bubble: ['bes', 'heart'], speaker: '伊諾', text: '連 Bes 都在樹燈下搖尾巴啦！右邊通往「星光大廳」的拱門敞開了，去找莉亞看看第二頁吧！' }
    ]);
   } else if (kind === 'armors') {
    lightLamp(1); unlockCodex('dec25'); grantKeepsake('prismPin');
    addMemory('用引光術融化大廳儀仗盔甲的寒霧盾，收齊《冬夜紅袍誌》第二頁並認識十二月二十五日的星光由來。');
    say([
     { focus: 'orrery', zoom: 1.9, cast: true, flash: '#ffe9a8', text: '暖金星光流過大廳，兩副儀仗盔甲緩緩收劍行禮退回柱旁。星辰儀重新轉動，一束明亮的伯利恆星光自穹頂灑落在舊曆書上！' },
     { focus: 'lia', hop: 'lia', bubble: ['lia', 'star'], speaker: '莉亞', text: '第二頁找回來了！即使古書沒留下精確生日，西元四世紀大家仍選在冬至後的十二月二十五日，把回歸的太陽與星光化作彼此守望的記號。' },
     { focus: 'ino', hop: 'ino', bubble: ['ino', 'note'], speaker: '伊諾', text: '聞到奶油蔬菜湯的香味了嗎？柚婆在右邊的「暖爐廚房」等我們呢——聖誕老人真正的主角故事就在那裡！' }
    ]);
   } else if (kind === 'warden') {
    lightLamp(3); unlockCodex('fourlamps'); grantKeepsake('boatFlag');
    addMemory('在極光冬湖碼頭重燃雙燈平息霜鐘守衛，集齊四頁《冬夜紅袍誌》，點亮留給晚歸者的第四盞冬夜燈。');
    save.cleared = true; persist();
    say([
     { focus: 'beacon', zoom: 1.85, cast: true, flash: '#ffe9a8', text: '溫暖的金光沿著左右碼頭星燈匯聚到守冬燈柱上！霜鐘守衛手中的寒霜徹底融解，向湖面微微頷首後化作安靜飄散的雪光。' },
     { focus: 'wide', zoom: 1.0, text: '碼頭盡頭的第四盞燈轟然點亮，與對岸星穹城堡和極光交相輝映，替所有晚歸的船照出清晰航道。' },
     { focus: 'ron', bubble: ['ron', 'star'], speaker: '洛恩', text: '冬至常青枝、十二月二十五日的星光、聖尼古拉放進壁爐長襪的匿名金幣，還有今晚這盞留給晚歸者的燈……《冬夜紅袍誌》的四頁全都拼回來了。' },
     { focus: 'lia', bubble: ['lia', 'heart'], speaker: '莉亞', text: '原來聖誕節從來不是單一時代的規定，而是跨越一千六百年，大家在最冷的夜裡層層疊上的溫柔。' },
     { focus: 'ino', hop: 'ino', bubble: ['ino', 'note'], speaker: '伊諾', text: '這麼說來，只要願意在寒夜替別人留一盞燈、悄悄分享一點暖意——我們每個人都能是那位紅袍送禮人呢！' },
     { focus: 'player', zoom: 2.05, move: ['bes', state.player.x - 22, state.player.y + 4], sock: true, bubble: ['bes', 'heart'], text: 'Bes 慢吞吞從碼頭木棚的乾屋簷下走過來，把那隻暖烘烘的舊毛線襪輕輕推到你的鞋尖旁，尾巴軟軟搭上你的鞋面。' }
    ], () => showEnding());
   }
  }, 650);
 }

 // ---- Battle Update ----
 function updateBattle(dt) {
  const b = state.battle;
  if (!b || b.done) return;
  const sc = currentScene();
  const spdMul = save.easyMode ? 0.72 : 1;

  b.t += dt;
  b.inv = Math.max(0, b.inv - dt);
  b.castT = Math.max(0, b.castT - dt);
  b.cdLeaf = Math.max(0, b.cdLeaf - dt);
  b.cdBlink = Math.max(0, b.cdBlink - dt);
  b.cdRay = Math.max(0, b.cdRay - dt);
  b.mp = Math.min(b.maxMp, b.mp + dt * 0.95);
  if (b.t > b.bannerUntil) $('battleBanner').style.opacity = '0.86';

  // Hold Space for effortless rapid-fire auto-aim!
  if (state.keys.Space && b.cdLeaf <= 0) castLeaf();

  // Brief hitstop freeze-frame on impacts for crunchy combat feel
  if (b.hitstop > 0) {
   b.hitstop = Math.max(0, b.hitstop - dt);
   for (let i = b.pops.length - 1; i >= 0; i--) { b.pops[i].t += dt; if (b.pops[i].t >= b.pops[i].dur) b.pops.splice(i, 1); }
   updateBattleHud();
   return;
  }

  const kx = (state.keys.ArrowRight || state.keys.KeyD ? 1 : 0) - (state.keys.ArrowLeft || state.keys.KeyA ? 1 : 0);
  const ky = (state.keys.ArrowDown || state.keys.KeyS ? 1 : 0) - (state.keys.ArrowUp || state.keys.KeyW ? 1 : 0);
  const pSpd = 148;
  if (kx || ky) {
   const l = Math.hypot(kx, ky);
   b.x = clamp(b.x + (kx / l) * pSpd * dt, sc.walkBounds.minX, sc.walkBounds.maxX);
   b.y = clamp(b.y + (ky / l) * (pSpd * 0.72) * dt, sc.walkBounds.minY, sc.walkBounds.maxY);
   b.tx = b.x; b.ty = b.y;
   if (kx) b.face = kx > 0 ? 1 : -1;
   b.dir = dir8(kx, ky, b.dir);
   b.walk += dt * 7;
  } else {
   const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy);
   if (d > 4) {
    const step = Math.min(d, pSpd * dt);
    b.x = clamp(b.x + (dx / d) * step, sc.walkBounds.minX, sc.walkBounds.maxX);
    b.y = clamp(b.y + (dy / d) * step, sc.walkBounds.minY, sc.walkBounds.maxY);
    if (Math.abs(dx) > 2) b.face = dx > 0 ? 1 : -1;
    b.dir = dir8(dx, dy, b.dir);
    b.walk += dt * 7;
   } else b.walk = 0;
  }

  for (let i = b.shots.length - 1; i >= 0; i--) {
   const s = b.shots[i];
   s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; s.rot += dt * 14;
   let hit = false;
   for (const e of b.enemies) {
    if (e.hp <= 0) continue;
    if (dist(s.x, s.y, e.x, e.y - 18) < e.r + 10) {
     hit = true;
     if (e.shield) {
      SFX.clink(); spawnBurst(s.x, s.y, '#9be8ff', 6);
      addBattlePop(e.x, e.y - 44, '寒霧盾彈開！', '#9ee8ff');
      if (e.boss && b.bossBarrier) setBattleBanner('結界擋住了星葉！先對熄滅的碼頭燈柱施放「引光術」（2/E）！', 4);
      else if (!b.shieldHintShown) { b.shieldHintShown = true; setBattleBanner('莉亞｜盾面太冷會彈開星葉！先按「引光術」（2/E 或點右下金燈）照暖破盾！', 4.5); }
     } else {
      const base = s.power ? 2 : 1;
      const dmg = e.stun > 0 ? base + 1 : base;
      const col = e.stun > 0 || s.power ? '#ffe988' : '#a8ffbf';
      const lbl = e.stun > 0 ? `破防 -${dmg}!` : (s.power ? `★星葉 -${dmg}!` : `-${dmg}`);
      damageEnemy(b, e, dmg, col, lbl);
     }
     break;
    }
   }
   if (hit || s.life <= 0 || s.x < -20 || s.x > W + 20 || s.y < -20 || s.y > H + 20) b.shots.splice(i, 1);
  }

  for (const e of b.enemies) {
   if (e.hp <= 0) continue;
   e.hitFlash = Math.max(0, e.hitFlash - dt);
   e.walk += dt * 4.5;
   if (e.stun > 0) { e.stun = Math.max(0, e.stun - dt); continue; }

   if (e.type === 'imp') {
    // Grounded, bouncy running + crouching wind-up + throwing state machine (zero floating!)
    e.hopZ = e.hopZ || 0;
    e.hopV = e.hopV || 0;
    if (e.hopZ > 0 || e.hopV > 0) {
     e.hopZ = Math.max(0, e.hopZ + e.hopV * dt);
     e.hopV -= 360 * dt;
     if (e.hopZ === 0) e.hopV = 0;
    }
    if (e.windup > 0) {
     // Crouch & hold snowball overhead before hurling!
     e.windup -= dt;
     e.face = b.x >= e.x ? 1 : -1;
     if (e.windup <= 0) {
      e.hopV = 95; // Spring upward on throw!
      e.throwT = 0.28;
      e.wpX = clamp(250 + Math.random() * 310, 230, 575);
      e.wpY = clamp(256 + Math.random() * 68, 254, 326);
      b.hazards.push({ kind: 'snowball', sx: e.x, sy: e.y - 26, x: clamp(b.x + (Math.random() - 0.5) * 30, 60, 580), y: clamp(b.y + (Math.random() - 0.5) * 16, 252, 330), r: 28, t: 0, dur: 1.05 / spdMul, triggered: false });
      SFX.click();
     }
    } else {
     e.throwT = Math.max(0, (e.throwT || 0) - dt);
     if (!e.wpX || dist(e.x, e.y, e.wpX, e.wpY) < 12) {
      e.wpX = clamp(240 + Math.random() * 320, 230, 575);
      e.wpY = clamp(254 + Math.random() * 70, 252, 326);
     }
     const dx = e.wpX - e.x, dy = e.wpY - e.y, d = Math.max(1, Math.hypot(dx, dy));
     const runSpd = 92 * spdMul;
     e.x = clamp(e.x + (dx / d) * runSpd * dt, 180, 585);
     e.y = clamp(e.y + (dy / d) * (runSpd * 0.65) * dt, 250, 328);
     e.face = Math.abs(dx) > 4 ? (dx >= 0 ? 1 : -1) : (b.x >= e.x ? 1 : -1);
     e.walk += dt * 7.5; // Fast energetic running stride!
     // Footstep snow dust puffs when hitting the ground!
     if (e.hopZ === 0 && Math.random() < dt * 8) {
      state.particles.push({ x: e.x - e.face * 6, y: e.y - 1, vx: -e.face * (14 + Math.random() * 14), vy: -14 - Math.random() * 10, col: '#e8f5ff', r: 2, t: 0, dur: 0.28 });
     }
     e.atkCd -= dt;
     if (e.atkCd <= 0) {
      e.atkCd = (2.1 + Math.random() * 0.85) / spdMul;
      e.windup = 0.45 / spdMul;
     }
    }
   } else if (e.type === 'shield' || e.type === 'lance') {
    if (e.shieldRegen > 0) {
     e.shieldRegen -= dt;
     if (e.shieldRegen <= 0 && e.type === 'shield') { e.shield = true; addBattlePop(e.x, e.y - 44, '寒霧護盾重聚', '#9de8ff'); }
    }
    if (e.dashT > 0) {
     e.dashT -= dt;
     e.x = clamp(e.x + e.dashDx * dt, sc.walkBounds.minX, sc.walkBounds.maxX);
     e.y = clamp(e.y + e.dashDy * dt, sc.walkBounds.minY, sc.walkBounds.maxY);
     if (dist(e.x, e.y, b.x, b.y) < e.r + 14) damagePlayer(b, '莉亞｜紅光路線出現時，雙擊地面瞬移就能閃過！');
    } else if (e.windup > 0) {
     e.windup -= dt;
     if (e.windup <= 0) { e.dashT = 0.42; SFX.click(); }
    } else {
     const dx = b.x - e.x, dy = b.y - e.y, d = Math.max(1, Math.hypot(dx, dy));
     e.face = dx >= 0 ? 1 : -1;
     if (d > 110) { e.x += (dx / d) * 36 * spdMul * dt; e.y += (dy / d) * 26 * spdMul * dt; }
     e.atkCd -= dt;
     if (e.atkCd <= 0) {
      e.atkCd = (e.type === 'lance' ? 2.5 : 3.1) / spdMul;
      e.windup = 0.85 / spdMul;
      const spd = (e.type === 'lance' ? 290 : 210) * spdMul;
      e.dashDx = (dx / d) * spd; e.dashDy = (dy / d) * (spd * 0.55);
      b.hazards.push({ kind: 'line', x1: e.x, y1: e.y, x2: clamp(e.x + e.dashDx * 0.44, 52, 588), y2: clamp(e.y + e.dashDy * 0.44, 240, 334), t: 0, dur: e.windup, triggered: false });
     }
    }
   } else if (e.type === 'bird') {
    const ox = clamp(b.x + Math.cos(b.t * 1.9 + e.walk) * 115, 70, 575);
    const oy = clamp(252 + Math.sin(b.t * 2.3) * 32, 236, 314);
    e.x += (ox - e.x) * dt * 2.1 * spdMul; e.y += (oy - e.y) * dt * 2.1 * spdMul;
    e.face = b.x >= e.x ? 1 : -1;
    e.atkCd -= dt;
    if (e.atkCd <= 0) {
     e.atkCd = 2.8 / spdMul;
     b.hazards.push({ kind: 'snowball', sx: e.x, sy: e.y - 16, x: clamp(b.x, 60, 580), y: clamp(b.y, 256, 332), r: 25, t: 0, dur: 1.0 / spdMul, triggered: false });
    }
   } else if (e.type === 'warden') {
    e.face = b.x >= e.x ? 1 : -1;
    const ax = b.bossBarrier ? 320 : clamp(b.x + (b.x < 320 ? 130 : -130), 110, 530);
    e.x += (ax - e.x) * dt * 0.85 * spdMul;
    e.y += (286 - e.y) * dt * 0.85 * spdMul;
    e.atkCd -= dt;
    if (e.atkCd <= 0) {
     if (b.bossPhase === 3 && Math.random() < 0.55) {
      e.atkCd = 2.6 / spdMul;
      b.hazards.push({ kind: 'ring', x: e.x, y: e.y, r: 20, maxR: 155, t: 0, dur: 1.45 / spdMul, triggered: false });
     } else {
      e.atkCd = (b.bossBarrier ? 2.5 : 2.1) / spdMul;
      const count = b.bossPhase >= 2 ? 2 : 1;
      for (let k = 0; k < count; k++) {
       b.hazards.push({ kind: 'snowball', sx: e.x, sy: e.y - 30, x: clamp(b.x + (k ? (Math.random() - 0.5) * 95 : 0), 62, 578), y: clamp(b.y + (k ? (Math.random() - 0.5) * 38 : 0), 258, 332), r: 33, t: 0, dur: 1.15 / spdMul, triggered: false });
      }
     }
    }
   }
  }

  for (let i = b.hazards.length - 1; i >= 0; i--) {
   const hz = b.hazards[i];
   hz.t += dt;
   if (hz.kind === 'snowball' && hz.t >= hz.dur && !hz.triggered) {
    hz.triggered = true;
    spawnBurst(hz.x, hz.y, '#c4f0ff', 10);
    if (dist(b.x, b.y, hz.x, hz.y) < hz.r) damagePlayer(b, '伊諾｜小心紅圈！提早走開或雙擊地面瞬移！');
   } else if (hz.kind === 'ring') {
    const p = hz.t / hz.dur, curR = 24 + (hz.maxR - 24) * p;
    if (p > 0.22 && Math.abs(dist(b.x, b.y, hz.x, hz.y) - curR) < 13) damagePlayer(b, '洛恩｜霜波擴開時，雙擊地面瞬移穿過去！');
   }
   if (hz.t >= hz.dur + 0.16) b.hazards.splice(i, 1);
  }

  // Collectible pickups (magnetic pull when player approaches)
  for (let i = b.pickups.length - 1; i >= 0; i--) {
   const pk = b.pickups[i];
   pk.t += dt;
   const d = dist(pk.x, pk.y, b.x, b.y);
   if (d < 56) {
    const pull = 180 * dt;
    pk.x += ((b.x - pk.x) / Math.max(1, d)) * pull;
    pk.y += ((b.y - pk.y) / Math.max(1, d)) * pull;
   }
   if (d < 20) {
    if (pk.kind === 'hp') {
     b.hp = Math.min(b.maxHp, b.hp + 1);
     addBattlePop(b.x, b.y - 42, '🍊 +1 ♥', '#ffbe70');
     spawnBurst(b.x, b.y - 18, '#ffbe70', 10);
    } else {
     b.mp = Math.min(b.maxMp, b.mp + 3);
     addBattlePop(b.x, b.y - 42, '✦ 魔力 +3', '#8ce8ff');
     spawnBurst(b.x, b.y - 18, '#8ce8ff', 10);
    }
    SFX.win ? SFX.click() : null;
    b.pickups.splice(i, 1);
   } else if (pk.t >= pk.dur) {
    b.pickups.splice(i, 1);
   }
  }

  for (let i = b.beams.length - 1; i >= 0; i--) { b.beams[i].t += dt; if (b.beams[i].t >= b.beams[i].dur) b.beams.splice(i, 1); }
  for (let i = b.afterimages.length - 1; i >= 0; i--) { b.afterimages[i].t += dt; if (b.afterimages[i].t >= b.afterimages[i].dur) b.afterimages.splice(i, 1); }
  for (let i = b.pops.length - 1; i >= 0; i--) { b.pops[i].t += dt; if (b.pops[i].t >= b.pops[i].dur) b.pops.splice(i, 1); }
  updateBattleHud();
 }

 function updateBattleHud() {
  const b = state.battle;
  if (!b) return;
  $('battleHp').textContent = '♥'.repeat(b.hp) + '♡'.repeat(Math.max(0, b.maxHp - b.hp));
  $('battleMp').textContent = '✦ ' + Math.floor(b.mp);
  if (b.kind === 'warden') {
   const boss = b.enemies.find(e => e.boss);
   $('bossBarFill').style.width = (boss ? clamp((boss.hp / boss.maxHp) * 100, 0, 100) : 0) + '%';
   const litCnt = b.lamps.filter(l => l.lit).length;
   $('battleProg').textContent = b.bossBarrier ? `點亮碼頭燈 ${litCnt}/2` : `階段 ${b.bossPhase}/3`;
  } else {
   $('battleProg').textContent = `波次 ${b.wave}/${b.maxWaves} · 剩 ${b.enemies.filter(e => e.hp > 0).length}`;
  }
  const comboEl = $('battleCombo');
  if (comboEl) {
   if ((b.combo || 0) >= 2) {
    comboEl.hidden = false;
    comboEl.textContent = b.combo >= 4 ? `★ 星光連擊 ×${b.combo}` : `連擊 ×${b.combo}`;
   } else {
    comboEl.hidden = true;
   }
  }
  const setBtn = (id, key, cd) => {
   const el = $(id);
   el.classList.toggle('selected', b.selectedSkill === key);
   el.classList.toggle('cooling', cd > 0);
   $('cd_' + key).textContent = cd > 0.05 ? cd.toFixed(1) : '';
  };
  setBtn('sk_leaf', 'leaf', b.cdLeaf);
  setBtn('sk_blink', 'blink', b.cdBlink);
  setBtn('sk_ray', 'ray', b.cdRay);
 }

 // ---- Menu & Ending ----
 function openMenu() {
  const inBattle = !!state.battle;
  state.mode = 'modal';
  hudEl.hidden = true;
  labelsEl.hidden = true;
  if (inBattle) battleHudEl.hidden = true;
  modalEl.className = '';
  modalEl.innerHTML = `
   <div class="panel menuPopup" style="width:min(76%,34em)">
    <button class="closeX" id="mnClose" aria-label="關閉">×</button>
    <h2>${inBattle ? '戰鬥暫停' : '旅途選單'}</h2>
    <div class="hr"></div>
    <div class="menuRow" style="justify-content:center">
     <button class="main" id="mnResume">${inBattle ? '繼續戰鬥' : '繼續探索'}</button>
     ${inBattle ? `<button id="mnRetryBattle">重試本場戰鬥</button>` : `<button id="mnBag">打開我的背包 (J)</button><button id="mnReplayIntro">重看開場劇情</button><button id="mnWheelTour">右下按鈕引導</button>`}
     <button id="mnEasy">${save.easyMode ? '輕鬆模式：開 ♥×8' : '輕鬆模式：關 ♥×5'}</button>
     <button id="mnTags">${save.tags ? '僅移過顯示名稱' : '顯示所有物件名稱'}</button>
     <button id="mnMute">${muted ? '♫ 音樂關閉' : '♫ 音樂開啟'}</button>
     <button id="mnFull">切換全螢幕</button>
    </div>
    <hr class="hr">
    <h3>快速前往場景／重玩戰鬥</h3>
    <div class="menuRow" style="justify-content:center">
     ${DATA.scenes.map((sc, i) => `<button class="smallBtn" data-sc="${i}">${sc.title}</button>`).join('')}
    </div>
    <div class="menuRow" style="justify-content:center">
     <button class="smallBtn" data-bt="imps">戰鬥① 霜影小搗蛋鬼</button>
     <button class="smallBtn" data-bt="armors">戰鬥② 失控舊儀仗盔甲</button>
     <button class="smallBtn" data-bt="warden">戰鬥③ 霜鐘守衛</button>
    </div>
    <hr class="hr">
    <div class="menuRow" style="justify-content:center">
     <button class="smallBtn" id="mnTitle">存檔並回首頁</button>
     <button class="smallBtn" id="mnReset">清除存檔重玩</button>
    </div>
    <small>WASD / 方向鍵移動 · E 互動 · M 星光指引 · B 陪 Bes · J 背包 · 戰鬥雙擊地面瞬移</small>
   </div>
  `;
  const resumeFn = () => {
   SFX.click();
   if (inBattle) { closeModal(); battleHudEl.hidden = false; state.mode = 'battle'; }
   else resumeExplore();
  };
  modalEl.onclick = e => { if (e.target === modalEl) resumeFn(); };
  $('mnClose').onclick = resumeFn;
  $('mnResume').onclick = resumeFn;
  if ($('mnRetryBattle')) $('mnRetryBattle').onclick = () => { SFX.click(); startBattle(state.battle.kind); };
  if ($('mnBag')) $('mnBag').onclick = () => { SFX.click(); openJournal('codex'); };
  if ($('mnReplayIntro')) $('mnReplayIntro').onclick = () => { SFX.click(); enterScene(0, false); startOpeningCutscene(); };
  if ($('mnWheelTour')) $('mnWheelTour').onclick = () => { SFX.click(); startWheelTour(); };
  $('mnEasy').onclick = () => {
   SFX.click(); save.easyMode = !save.easyMode; persist();
   if (state.battle) { state.battle.maxHp = save.easyMode ? 8 : 5; state.battle.hp = Math.min(state.battle.maxHp, state.battle.hp + (save.easyMode ? 3 : 0)); }
   openMenu();
  };
  $('mnTags').onclick = () => { SFX.click(); save.tags = !save.tags; persist(); openMenu(); };
  $('mnMute').onclick = () => { muted = !muted; if (!muted) ensureAudio(); openMenu(); };
  $('mnFull').onclick = () => {
   SFX.click();
   if (document.fullscreenElement) document.exitFullscreen?.();
   else $('stage').requestFullscreen?.();
   resumeFn();
  };
  modalEl.querySelectorAll('[data-sc]').forEach(btn => { btn.onclick = () => { SFX.click(); enterScene(Number(btn.dataset.sc), false); }; });
  modalEl.querySelectorAll('[data-bt]').forEach(btn => {
   btn.onclick = () => {
    SFX.click(); const k = btn.dataset.bt;
    save.sceneIdx = k === 'imps' ? 0 : k === 'armors' ? 1 : 3;
    persist(); startBattle(k);
   };
  });
  $('mnTitle').onclick = () => { SFX.click(); persist(); showTitle(); };
  $('mnReset').onclick = () => { SFX.click(); localStorage.removeItem(SAVE_KEY); localStorage.removeItem('afterglow_xmas_v1'); save = defaultSave(); showTitle(); };
 }

 function showEnding() {
  state.mode = 'ending';
  hudEl.hidden = true; labelsEl.hidden = true; battleHudEl.hidden = true;
  modalEl.className = '';
  const heroPortrait = save.gender === 'girl' ? 'assets/portrait_girl.png' : 'assets/portrait_boy.png';
  modalEl.innerHTML = `
   <div class="panel">
    <div class="endingRow" style="justify-content:space-between">
     <div>
      <small>餘光之城 · 聖誕番外通關紀念</small>
      <h2>冬夜的四盞燈，全都亮起來了</h2>
     </div>
     <div class="endingPortraits">
      <img src="${heroPortrait}" alt="主角">
      <img src="assets/portrait_bes.png" alt="Bes">
      <img src="assets/portrait_ino.png" alt="伊諾">
      <img src="assets/portrait_lia.png" alt="莉亞">
      <img src="assets/portrait_ron.png" alt="洛恩">
      <img src="assets/portrait_chef.png" alt="柚婆">
     </div>
    </div>
    <div class="notePreview">
     <strong>你放進壁爐毛線襪的小禮「${escapeHtml(save.stockingGift || '金黃小橘子')}」與祝福${save.blessingTo ? `（給 ${escapeHtml(save.blessingTo)}）` : ''}：</strong><br>
     「${escapeHtml(save.blessingText)}」
    </div>
    <div class="codexGrid">
     ${DATA.codex.map(entry => `
      <div class="codexCard">
       <span class="era">${entry.era}</span>
       <h3>${entry.title}</h3>
       <p>${entry.summary}</p>
      </div>
     `).join('')}
    </div>
    <div class="menuRow" style="justify-content:flex-end;margin-top:.72em">
     <button id="endExplore">繼續在碼頭陪 Bes 散步</button>
     <button id="endMenu">選擇戰鬥重玩</button>
     <button class="main" id="endTitle">回首頁</button>
    </div>
   </div>
  `;
  $('endExplore').onclick = () => { SFX.click(); resumeExplore(); };
  $('endMenu').onclick = () => { SFX.click(); openMenu(); };
  $('endTitle').onclick = () => { SFX.click(); showTitle(); };
 }

 // ---- Pixel-Art Canvas Rendering ----
 const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

 function box(x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(round(x), round(y), round(w), round(h)); }
 function edge(x, y, w, h, col) { box(x - 1, y - 1, w + 2, h + 2, ink); box(x, y, w, h, col); }

 function bayerGlow(x, y, r, col = '#ffb848', alpha = 0.2, step = 3) {
  x = round(x); y = round(y); r = round(r);
  ctx.save(); ctx.fillStyle = col;
  for (let dy = -r; dy <= r; dy += step) {
   for (let dx = -r; dx <= r; dx += step) {
    const d = Math.hypot(dx, dy) / r;
    if (d >= 1) continue;
    const k = (1 - d) * (1 - d);
    const b = (BAYER4[((y + dy) & 3) * 4 + ((x + dx) & 3)] + 0.5) / 16;
    if (k > b * 0.85) { ctx.globalAlpha = alpha * (k > 0.55 ? 1.15 : 0.72); ctx.fillRect(x + dx, y + dy, step, step); }
   }
  }
  ctx.restore();
 }

 function softPool(x, y, rx, ry, col, alpha = 0.16) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha; ctx.translate(round(x), round(y)); ctx.scale(1, ry / rx);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, PI * 2); ctx.fill();
  ctx.restore();
 }

 function shadow(x, y, rx = 11, ry = 3.5) {
  ctx.save(); ctx.fillStyle = '#070b1d70';
  ctx.beginPath(); ctx.ellipse(round(x), round(y), rx, ry, 0, 0, PI * 2); ctx.fill();
  ctx.restore();
 }

 function pixelStar(x, y, k = 2, col = '#ffebba') {
  x = round(x); y = round(y);
  ctx.fillStyle = col; ctx.fillRect(x - k, y, k * 2 + 1, 1); ctx.fillRect(x, y - k, 1, k * 2 + 1);
  ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 1, 1);
 }

 // Ported pixel speech expression bubbles from 04_遊戲/art.js!
 function drawBubble(x, y, kind = 'heart', alpha = 1) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  const bx = round(x), by = round(y);
  edge(bx - 8, by - 13, 16, 12, '#fff8e6');
  box(bx - 7, by - 14, 14, 1, ink); box(bx - 7, by, 14, 1, ink);
  box(bx - 2, by - 1, 4, 2, '#fff8e6'); box(bx - 3, by, 1, 1, ink); box(bx + 2, by, 1, 1, ink); box(bx - 1, by + 1, 2, 1, ink);
  if (kind === 'heart') {
   const col = '#ee4f6c';
   box(bx - 4, by - 10, 3, 2, col); box(bx + 1, by - 10, 3, 2, col);
   box(bx - 5, by - 9, 10, 2, col); box(bx - 4, by - 7, 8, 1, col);
   box(bx - 3, by - 6, 6, 1, col); box(bx - 2, by - 5, 4, 1, col); box(bx - 1, by - 4, 2, 1, col);
   box(bx - 3, by - 10, 1, 1, '#ff9db0');
  } else if (kind === 'note') {
   const col = '#e69828';
   box(bx - 2, by - 11, 5, 2, col); box(bx - 2, by - 9, 1, 5, col); box(bx + 2, by - 9, 1, 4, col);
   box(bx - 4, by - 5, 3, 2, col); box(bx, by - 6, 3, 2, col);
  } else if (kind === 'zzz') {
   const col = '#5a8ce0';
   box(bx - 4, by - 10, 4, 1, col); box(bx - 2, by - 9, 1, 1, col); box(bx - 3, by - 8, 1, 1, col); box(bx - 4, by - 7, 4, 1, col);
   box(bx + 1, by - 11, 3, 1, col); box(bx + 2, by - 10, 1, 1, col); box(bx + 1, by - 9, 3, 1, col);
  } else if (kind === 'paw') {
   const col = '#a66a46';
   box(bx - 2, by - 7, 4, 3, col);
   box(bx - 4, by - 10, 2, 2, col); box(bx - 1, by - 11, 2, 2, col); box(bx + 2, by - 10, 2, 2, col);
  } else if (kind === 'think') {
   const col = '#4e8ad4';
   box(bx - 4, by - 7, 2, 2, col); box(bx - 1, by - 7, 2, 2, col); box(bx + 2, by - 7, 2, 2, col);
  } else if (kind === 'idea') {
   const col = '#e69b24';
   box(bx - 1, by - 11, 2, 5, col); box(bx - 1, by - 5, 2, 2, col);
   box(bx - 3, by - 9, 1, 1, '#ffd764'); box(bx + 2, by - 9, 1, 1, '#ffd764');
  } else {
   pixelStar(bx, by - 7, 3, '#ebb032');
  }
  ctx.restore();
 }

 function drawPropSprite(key, x, y, w, h, shadowRx = 0, hover = false) {
  const im = imgs[key];
  if (!im || !im.naturalWidth) return false;
  if (shadowRx > 0) shadow(x, y + 1, shadowRx, Math.max(3, shadowRx * 0.22));
  if (hover) softPool(x, y - h * 0.45, Math.max(22, w * 0.65), Math.max(18, h * 0.55), '#64d2ff', 0.34);
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, round(x - w / 2), round(y - h), round(w), round(h));
  ctx.restore();
  return true;
 }

 function drawAnimStrip(key, frames, x, y, w, h, fps = 5) {
  const im = imgs[key];
  if (!im || !im.naturalWidth) return false;
  const fw = im.naturalWidth / frames, fh = im.naturalHeight;
  const fi = Math.floor(state.time * fps) % frames;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, fi * fw, 0, fw, fh, round(x - w / 2), round(y - h), round(w), round(h));
  ctx.restore();
  return true;
 }

 function drawSceneBackground() {
  const sc = currentScene();
  ctx.imageSmoothingEnabled = false;
  if (sc.bg.atlas) {
   const im = imgs[sc.bg.atlas];
   if (im && im.naturalWidth) {
    const qw = im.naturalWidth / 2, qh = im.naturalHeight / 2;
    ctx.drawImage(im, sc.bg.qx * qw, sc.bg.qy * qh, qw, qh, 0, 0, W, H);
   } else box(0, 0, W, H, '#152342');
  } else if (sc.bg.image) {
   const im = imgs[sc.bg.image];
   if (im && im.naturalWidth) ctx.drawImage(im, 0, 0, W, H);
   else box(0, 0, W, H, '#16223e');
  }

  const t = state.time;
  if (sc.id === 'courtyard') {
   softPool(565, 195, 76, 68, '#ffbe58', 0.16 + Math.sin(t * 3) * 0.02);
   // Local-AI pixel Christmas wreath on the stone archway + swaying warm lantern!
   drawPropSprite('xmas_wreath', 530, 212, 34, 34, 0, state.hoveredId === 'wreath');
   drawAnimStrip('sp_lantern_sway', 4, 492, 238, 22, 22, 4);
   softPool(492, 226, 22, 22, '#ffcb62', 0.2);
   // Local-AI snow-dusted Christmas fir tree + teal gift box + evergreen bundle!
   drawPropSprite('xmas_tree_lit', 454, 268, 62, 92, 22, state.hoveredId === 'tree');
   drawPropSprite('prop_crate_pastry', 482, 268, 22, 22, 9, false);
   drawPropSprite('prop_twig_branch', 424, 270, 22, 22, 8, false);
   if (save.lamps[0]) {
    const lights = [[454, 198], [442, 216], [464, 222], [435, 240], [456, 244], [472, 238]];
    for (let i = 0; i < lights.length; i++) {
     const [lx, ly] = lights[i], pulse = 0.65 + 0.35 * Math.sin(t * 4.2 + i * 1.1);
     softPool(lx, ly, 16, 16, i % 2 ? '#ffe07a' : '#ff9860', 0.24 * pulse);
     pixelStar(lx, ly, i === 0 ? 3 : 2, i % 2 ? '#fff4be' : '#ffd57a');
    }
    pixelStar(454, 180, 4, '#fff4b8');
    softPool(454, 180, 30, 30, '#ffe07a', 0.26);
   }
  } else if (sc.id === 'hall') {
   const p = Math.sin(t * 6.5) * 0.03;
   softPool(42, 225, 62, 48, '#ff9c42', 0.24 + p);
   softPool(598, 225, 62, 48, '#ff9c42', 0.24 - p);
   // Cozy crimson starlight rug in front of the left fireplace for Bes!
   drawPropSprite('prop_rug_red', 86, 286, 54, 34, 0, false);
   // Ornate desk + antique almanac book stack next to Lia!
   drawPropSprite('prop_desk', 208, 270, 62, 42, 24, state.hoveredId === 'almanac');
   drawPropSprite('prop_ledger_pair', 208, 250, 26, 26, 0, false);
   // Animated 4-frame flickering floating candles!
   for (let i = 0; i < 8; i++) {
    const cx = 116 + i * 58, cy = 78 + Math.sin(t * 1.8 + i) * 5 + (i % 2) * 14;
    drawAnimStrip('sp_candle_flicker', 4, cx, cy, 18, 18, 6);
    softPool(cx, cy - 10, 14, 14, '#ffd06e', 0.16);
   }
   if (save.lamps[1]) {
    softPool(320, 126, 95, 95, '#ffe58c', 0.26 + Math.sin(t * 2.5) * 0.04);
    pixelStar(320, 92, 6, '#fff8d4');
    bayerGlow(320, 128, 52, '#ffe07d', 0.2, 3);
   }
  } else if (sc.id === 'kitchen') {
   const p = Math.sin(t * 5.8) * 0.03;
   softPool(320, 210, 92, 66, '#ff9f46', 0.25 + p);
   // Cozy crimson rug for Bes by the warm hearth stone!
   drawPropSprite('prop_rug_red', 320, 290, 56, 36, 0, false);
   // Local-AI knitted Christmas stockings hanging on the stone fireplace mantel!
   if (!drawPropSprite('xmas_stockings', 320, 146, 68, 46, 0, state.hoveredId === 'stocking')) {
    drawPixelStockings(296, 108);
   }
   if (save.lamps[2]) {
    softPool(320, 122, 36, 24, '#ffe07a', 0.24);
    pixelStar(320, 114, 2, '#fff5be');
   }
   // Writing desk + Christmas card + pencil + steaming soup & buttered toast!
   drawPropSprite('prop_desk', 172, 294, 58, 38, 22, state.hoveredId === 'cardTable');
   drawPropSprite('prop_paper_letter', 166, 272, 18, 14, 0, false);
   drawPropSprite('prop_blue_pencil', 184, 276, 18, 18, 0, false);
   drawPropSprite('prop_soup_bowl', 274, 274, 22, 22, 8, false);
   drawPropSprite('prop_toast_plate', 416, 286, 22, 22, 8, false);
   for (let i = 0; i < 6; i++) {
    const sy = 198 - ((t * 14 + i * 9) % 34), sx = 320 + Math.sin(t * 2 + i) * 7;
    box(sx, sy, 3, 3, 'rgba(255,244,220,0.22)');
   }
  } else if (sc.id === 'pier') {
   const ap = 0.08 + 0.04 * Math.sin(t * 1.4);
   softPool(260, 68, 150, 42, '#6effc8', ap);
   softPool(420, 82, 130, 38, '#7cd8ff', ap);
   // Animated winter fireflies drifting over the aurora lake!
   for (let i = 0; i < 4; i++) {
    const fx = 160 + i * 110 + Math.sin(t * 1.2 + i * 2) * 26;
    const fy = 188 + Math.cos(t * 1.5 + i) * 14;
    drawAnimStrip('sp_firefly_glow', 4, fx, fy, 14, 14, 6);
   }
   const battleLamps = state.battle && state.battle.kind === 'warden' ? state.battle.lamps : null;
   const lampList = battleLamps || [{ x: 170, y: 248, lit: save.lamps[3] }, { x: 470, y: 248, lit: save.lamps[3] }];
   for (const lp of lampList) drawPierLamp(lp.x, lp.y, lp.lit, 1, !!battleLamps);
   drawPierLamp(522, 244, save.lamps[3], 1.25, false);
   // Retro brass tripod camera ready for the commemorative photo once Lamp 4 is lit!
   if (save.lamps[3] && !state.battle) {
    drawPropSprite('prop_camera_retro', 468, 304, 34, 34, 12, state.hoveredId === 'finalePhoto');
   }
  }
 }

 function drawPixelStockings(x, y) {
  const colors = ['#c93b42', '#2f7a57', '#d49a3a'];
  for (let i = 0; i < 3; i++) {
   const sx = x + i * 16, sway = Math.round(Math.sin(state.time * 1.8 + i) * 0.6);
   box(sx, y, 8, 3, '#fff5dc');
   box(sx + 1, y + 3, 6, 9, colors[i]);
   box(sx + 1 + sway, y + 10, 9, 4, colors[i]);
   if (save.lamps[2] && i === 1) {
    box(sx + 2, y - 3, 4, 3, '#ffcb52');
    pixelStar(sx + 4, y - 5, 1, '#fff3b5');
   }
  }
 }

 function drawPierLamp(x, y, lit, sc = 1, interactive = false) {
  const lampIm = imgs.prop_lamp;
  ctx.save(); ctx.translate(round(x), round(y)); ctx.scale(sc, sc);
  if (lampIm && lampIm.naturalWidth) {
   ctx.imageSmoothingEnabled = false;
   if (!lit) ctx.filter = 'saturate(0.35) brightness(0.72)';
   ctx.drawImage(lampIm, -9, -56, 18, 56);
   ctx.filter = 'none';
  } else {
   box(-3, -44, 6, 44, '#1b243b'); box(-4, -43, 8, 9, lit ? '#ffea9c' : '#5e88b5');
  }
  if (!lit && interactive && state.battle && state.battle.bossBarrier) {
   const pulse = 0.55 + 0.45 * Math.sin(state.time * 7);
   ctx.strokeStyle = `rgba(255,226,120,${pulse})`; ctx.lineWidth = 2;
   ctx.beginPath(); ctx.arc(0, -44, 15 + pulse * 4, 0, PI * 2); ctx.stroke();
  }
  ctx.restore();
  if (lit) {
   softPool(x, y - 44 * sc, 42 * sc, 36 * sc, '#ffcf66', 0.28);
   bayerGlow(x, y - 44 * sc, 24 * sc, '#ffcf66', 0.22, 3);
   pixelStar(x, y - 44 * sc, 2, '#fff9d6');
  }
 }

 function drawBench(x, y, hover = false) {
  const im = imgs.prop_bench;
  shadow(x, y + 2, 28, 5);
  if (hover) softPool(x, y - 14, 38, 22, '#60ccff', 0.3);
  if (im && im.naturalWidth) {
   ctx.save(); ctx.imageSmoothingEnabled = false;
   ctx.drawImage(im, round(x - im.naturalWidth / 2), round(y - im.naturalHeight + 4));
   ctx.restore();
  }
 }

 function hopOffset(id) {
  const end = state.actorHop[id];
  if (!end || state.time >= end) return 0;
  return -Math.round(Math.abs(Math.sin((end - state.time) * 14)) * 5);
 }

 function drawPlayerSprite(x, y, face, dir, walk, castT, pose = null, alpha = 1) {
  const prefix = save.gender === 'girl' ? 'sp_girl_' : 'sp_boy_';
  const [dirKey, flip] = mapDir8(dir, face, false);
  const isCast = castT > 0 || pose === 'cast';
  const isSit = pose === 'sit';
  const isFloor = pose === 'floor';
  const isPet = pose === 'pet';
  const hop = isSit || isFloor ? 0 : hopOffset('player');

  let sheetKey = isCast ? (prefix + 'cast') : isFloor ? (prefix + 'floor') : isSit ? (prefix + 'sit') : (walk > 0 ? (prefix + dirKey) : (imgs[prefix + 'idle_' + dirKey]?.naturalWidth ? (prefix + 'idle_' + dirKey) : (prefix + 'idle')));
  const sheet = imgs[sheetKey] || imgs[prefix + 'idle'];
  const drawFlip = (isCast || isSit || isFloor) ? (face < 0 ? -1 : 1) : flip;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = false;
  if (alpha >= 0.9 && !isSit) shadow(x, y + 1, isFloor ? 13 : 10, 3.5);
  ctx.translate(round(x), round(y + hop));
  ctx.scale(drawFlip * 0.94, 0.94);

  const isBack = (dir === 'N' || dir === 'NE' || dir === 'NW');
  const drawHeld = () => {
   const sp = imgs.sp_bes_hold;
   if (!sp || !sp.naturalWidth) return;
   ctx.save();
   ctx.translate(isBack ? 2 : 5, isFloor ? -14 : isSit ? -15 : -18);
   ctx.scale(0.68, 0.68);
   ctx.drawImage(sp, 0, 0, 64, 64, -32, -46, 64, 64);
   ctx.restore();
  };

  if (save.hold && !state.battle && isBack) drawHeld();

  if (sheet && sheet.naturalWidth) {
   const isStrip = sheet.naturalWidth > 64;
   const frames = isStrip ? Math.max(1, Math.round(sheet.naturalWidth / 64)) : 1;
   const fi = (isStrip && walk > 0) ? (Math.floor(walk * 1.45) % frames) : 0;
   const breath = (!walk && !isCast && !isPet && Math.sin(state.time * 2.5) > 0.35) ? -1 : 0;
   ctx.drawImage(sheet, fi * 64, 0, 64, 64, -32, (isSit ? -55 : isPet ? -57 : -59) + breath, 64, 64);
   if (isCast) {
    softPool(15, -34, 14, 14, '#9beeff', 0.34);
    pixelStar(15, -35, 2, '#fff7c6');
   }
  }

  if (save.hold && !state.battle && !isBack) drawHeld();
  ctx.restore();
 }

 function drawBesSprite(x, y, face, dir, walk, asleep = false, hover = false) {
  const [dirKey, flip] = mapDir8(dir, face, false);
  const sp = asleep ? imgs.sp_bes_hold : (walk > 0 ? (imgs['sp_bes_' + dirKey] || imgs.sp_bes_e) : (imgs['sp_bes_idle_' + dirKey] || imgs.sp_bes_idle));
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (!asleep) shadow(x, y + 1, 9, 3);
  if (hover) softPool(x, y - 14, 24, 18, '#66d0ff', 0.34);
  const hop = asleep ? 0 : hopOffset('bes');
  ctx.translate(round(x), round(y + hop));
  ctx.scale((asleep ? (face < 0 ? -1 : 1) : flip) * 0.84, 0.84);
  if (sp && sp.naturalWidth) {
   const isStrip = sp.naturalWidth > 64;
   const frames = isStrip ? Math.max(1, Math.round(sp.naturalWidth / 64)) : 1;
   const fi = (isStrip && walk > 0) ? (Math.floor(walk * 1.5) % frames) : 0;
   const breath = (!walk && !asleep && Math.sin(state.time * 2.6 + 1.2) > 0.32) ? -1 : 0;
   ctx.drawImage(sp, fi * 64, 0, 64, 64, -32, -55 + breath, 64, 64);
  }
  ctx.restore();
 }

 function drawNpc(npc, hover = false) {
  const v = state.benchVisit && state.benchVisit.id === npc.id ? state.benchVisit : null;
  const x = v ? v.x : npc.x, y = v ? v.y : npc.y;
  const face = v ? v.face : npc.face;
  const walk = v ? v.walk : 0;
  const hdWalk = walk > 0 ? imgs['sp_hd_' + npc.id + '_walk'] : null;
  const im = imgs['npc_' + npc.id];
  const breath = (!walk && Math.sin(state.time * 2.3 + x * 0.05) > 0.3) ? -1 : 0;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  shadow(x, y + 1, 11, 3.5);
  if (hover) softPool(x, y - 24, 26, 30, '#66d0ff', 0.32);
  const hop = hopOffset(npc.id);
  ctx.translate(round(x), round(y + hop));
  const nat = npc.id === 'lia' ? -1 : 1;
  ctx.scale((face * nat) * 0.96, 0.96);
  if (hdWalk && hdWalk.naturalWidth) {
   const fw = hdWalk.naturalWidth / 4, fh = hdWalk.naturalHeight;
   const fi = Math.floor(walk * 2) % 4;
   ctx.drawImage(hdWalk, fi * fw, 0, fw, fh, -32, -60, 64, 64);
  } else if (im && im.naturalWidth) {
   ctx.drawImage(im, -32, -59 + breath, 64, 64);
  }
  ctx.restore();
 }

 function drawEnemy(e) {
  const hasNewImp = imgs.xmas_imp_action && imgs.xmas_imp_action.naturalWidth;
  let key = 'sp_imp_run', nat = 1, drawSize = 54;
  if (e.type === 'imp') { key = hasNewImp ? 'xmas_imp_action' : 'sp_imp_run'; nat = 1; drawSize = hasNewImp ? 52 : 48; }
  else if (e.type === 'shield') { key = e.dashT > 0 ? 'sp_armor_shield_dash' : 'sp_armor_shield_walk'; nat = 1; drawSize = 68; }
  else if (e.type === 'lance') { key = (e.dashT > 0 || e.windup > 0) ? 'sp_armor_lance_attack' : 'sp_armor_lance_walk'; nat = -1; drawSize = 70; }
  else if (e.type === 'bird') { key = 'sp_clock_bird'; nat = 1; drawSize = 46; }
  else if (e.type === 'warden') { key = (e.atkCd < 0.65 || e.windup > 0) ? 'sp_armor_warden_attack' : 'sp_armor_warden_walk'; nat = -1; drawSize = 86; }

  const im = imgs[key];
  // Grounded physical running bounce + anticipation squash/stretch for Imps (no floating!)
  let bounceY = 0, sx = 1, sy = 1, tilt = 0;
  if (e.type === 'imp') {
   const runBounce = e.windup > 0 ? 0 : Math.abs(Math.sin(e.walk * 1.6)) * 6;
   bounceY = -(runBounce + (e.hopZ || 0));
   if (e.windup > 0) { sx = 1.12; sy = 0.86; }
   else if ((e.throwT || 0) > 0) { sx = 0.9; sy = 1.14; }
   else { tilt = Math.sin(e.walk * 1.6) * 0.08 * e.face; }
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  shadow(e.x, e.y + 2, Math.max(8, e.r * 0.72 - Math.abs(bounceY) * 0.35), 4.5);
  if (e.shield) {
   const pulse = 0.6 + 0.35 * Math.sin(state.time * 6);
   softPool(e.x, e.y - drawSize * 0.42, e.r + 14, e.r + 12, '#7ce8ff', 0.34 * pulse);
   if (imgs.fx_crystal_aura && imgs.fx_crystal_aura.naturalWidth) {
    ctx.save(); ctx.globalAlpha = 0.68 * pulse;
    ctx.drawImage(imgs.fx_crystal_aura, round(e.x - e.r - 8), round(e.y - drawSize * 0.42 - e.r - 8), (e.r + 8) * 2, (e.r + 8) * 2);
    ctx.restore();
   }
   ctx.strokeStyle = `rgba(148,238,255,${0.75 * pulse})`; ctx.lineWidth = 2;
   ctx.beginPath(); ctx.arc(round(e.x), round(e.y - drawSize * 0.42), e.r + 6, 0, PI * 2); ctx.stroke();
  }
  ctx.translate(round(e.x), round(e.y + bounceY));
  if (e.stun > 0) ctx.translate(Math.sin(state.time * 28) * 1.5, 0);
  if (tilt) ctx.rotate(tilt);
  ctx.scale((e.face < 0 ? -1 : 1) * nat * sx, sy);
  if (e.hitFlash > 0) ctx.filter = 'brightness(2.2)';
  if (im && im.naturalWidth) {
   const fw = im.naturalWidth / 4, fh = im.naturalHeight;
   ctx.drawImage(im, (Math.floor(e.walk) % 4) * fw, 0, fw, fh, -drawSize / 2, -drawSize + 6, drawSize, drawSize);
  }
  ctx.restore();

  // Snowball held overhead during Imp wind-up anticipation!
  if (e.type === 'imp' && e.windup > 0) {
   const sbx = round(e.x + e.face * 4), sby = round(e.y - drawSize + 4);
   box(sbx - 4, sby - 4, 8, 8, '#dff5ff'); box(sbx - 2, sby - 2, 4, 4, '#fff');
   pixelStar(sbx, sby - 7, 2, '#ff8e9e');
  }

  if (!e.boss) {
   const bw = 32, bx = round(e.x - bw / 2), by = round(e.y - drawSize + 2);
   box(bx - 1, by - 1, bw + 2, 5, '#091124cc');
   box(bx, by, round(bw * (e.hp / e.maxHp)), 3, e.shield ? '#7ee4ff' : '#ff8c7a');
  }
  if (e.stun > 0) {
   for (let i = 0; i < 3; i++) {
    const a = state.time * 5 + i * 2.1;
    pixelStar(e.x + Math.cos(a) * 14, e.y - drawSize + 6 + Math.sin(a) * 4, 2, '#ffe88c');
   }
  }
 }

 function drawBattleEntities() {
  const b = state.battle;
  if (!b) return;
  for (const hz of b.hazards) {
   const p = clamp(hz.t / hz.dur, 0, 1);
   if (hz.kind === 'snowball') {
    ctx.save();
    ctx.fillStyle = `rgba(255,86,108,${0.14 + p * 0.24})`;
    ctx.strokeStyle = `rgba(255,134,148,${0.65 + p * 0.35})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(round(hz.x), round(hz.y), hz.r, hz.r * 0.44, 0, 0, PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(round(hz.x), round(hz.y), hz.r * p, hz.r * 0.44 * p, 0, 0, PI * 2); ctx.strokeStyle = '#ffd6dc'; ctx.stroke();
    ctx.restore();
    if (p < 1) {
     const bx = hz.sx + (hz.x - hz.sx) * p, by = hz.sy + (hz.y - hz.sy) * p - Math.sin(p * PI) * 58;
     box(bx - 4, by - 4, 8, 8, '#e8f8ff'); box(bx - 2, by - 2, 4, 4, '#fff');
    }
   } else if (hz.kind === 'line') {
    ctx.save(); ctx.strokeStyle = `rgba(255,96,118,${0.32 + p * 0.55})`; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hz.x1, hz.y1); ctx.lineTo(hz.x2, hz.y2); ctx.stroke();
    ctx.strokeStyle = '#ffdce2'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
   } else if (hz.kind === 'ring') {
    const curR = 24 + (hz.maxR - 24) * p;
    ctx.save(); ctx.strokeStyle = `rgba(130,228,255,${0.95 - p * 0.45})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(round(hz.x), round(hz.y), curR, curR * 0.45, 0, 0, PI * 2); ctx.stroke(); ctx.restore();
   }
  }

  for (const af of b.afterimages) {
   drawPlayerSprite(af.x, af.y, af.face, af.dir, 0, 0, null, Math.max(0, 0.48 * (1 - af.t / af.dur)));
  }

  const sc = currentScene();
  const drawables = [
   { y: sc.besSpot.y, fn: () => drawBesSprite(sc.besSpot.x, sc.besSpot.y, 1, 'SE', 0, false, false) },
   { y: b.y, fn: () => drawPlayerSprite(b.x, b.y, b.face, b.dir, b.walk, b.castT, null, b.inv > 0 && Math.floor(b.t * 16) % 2 === 0 ? 0.45 : 1) }
  ];
  for (const e of b.enemies) if (e.hp > 0) drawables.push({ y: e.y, fn: () => drawEnemy(e) });
  drawables.sort((a, c) => a.y - c.y);
  // Collectible pickups (glowing bobbing orange coin / star candy)
  for (const pk of b.pickups || []) {
   const bob = Math.sin(state.time * 6 + pk.x) * 3;
   const col = pk.kind === 'hp' ? '#ffae42' : '#7ae8ff';
   softPool(pk.x, pk.y - 8 + bob, 14, 10, col, 0.42);
   shadow(pk.x, pk.y + 2, 6, 3);
   if (pk.kind === 'hp') {
    box(round(pk.x - 4), round(pk.y - 12 + bob), 8, 8, '#ff9a2e');
    box(round(pk.x - 2), round(pk.y - 10 + bob), 4, 4, '#ffe194');
    box(round(pk.x - 1), round(pk.y - 14 + bob), 2, 2, '#62d478');
   } else {
    pixelStar(round(pk.x), round(pk.y - 8 + bob), 4, '#8cf0ff');
    pixelStar(round(pk.x), round(pk.y - 8 + bob), 2, '#fff');
   }
  }

  for (const d of drawables) d.fn();

  // Golden target reticle under hovered enemy for crisp click feedback
  if (b.hoveredEnemy && b.hoveredEnemy.hp > 0) {
   const he = b.hoveredEnemy;
   ctx.save();
   ctx.strokeStyle = '#ffe68c';
   ctx.lineWidth = 2;
   ctx.setLineDash([4, 3]);
   ctx.beginPath();
   ctx.ellipse(round(he.x), round(he.y + 2), he.r + 6, (he.r + 6) * 0.4, state.time * 2.5, 0, PI * 2);
   ctx.stroke();
   ctx.restore();
  }

  // Pulsing in-world "按 E 引光！" callouts over shielded enemies & unlit pier lamps
  const pulseY = Math.sin(state.time * 5.5) * 2.5;
  ctx.save();
  ctx.font = 'bold 10px "Noto Sans TC",system-ui,sans-serif';
  ctx.textAlign = 'center';
  for (const en of b.enemies) {
   if (en.hp > 0 && en.shield && !b.bossBarrier) {
    const cx = round(en.x), cy = round(en.y - (en.boss ? 78 : 66) + pulseY);
    box(cx - 29, cy - 10, 58, 14, 'rgba(9,18,38,0.9)');
    ctx.strokeStyle = '#ffe082'; ctx.lineWidth = 1; ctx.strokeRect(cx - 29, cy - 10, 58, 14);
    ctx.fillStyle = '#ffe896'; ctx.fillText('按 E 引光!', cx, cy);
   }
  }
  for (const lp of b.lamps || []) {
   if (!lp.lit) {
    const cx = round(lp.x), cy = round(lp.y - 52 + pulseY);
    box(cx - 32, cy - 10, 64, 14, 'rgba(9,18,38,0.92)');
    ctx.strokeStyle = '#80e8ff'; ctx.lineWidth = 1; ctx.strokeRect(cx - 32, cy - 10, 64, 14);
    ctx.fillStyle = '#aef4ff'; ctx.fillText('點此/E 引光', cx, cy);
   }
  }
  ctx.restore();

  for (const s of b.shots) {
   ctx.save(); ctx.translate(round(s.x), round(s.y)); ctx.rotate(s.rot);
   if (s.power) {
    box(-7, -3, 14, 6, '#ffbe42'); box(-3, -7, 6, 14, '#fff29c'); box(-2, -2, 4, 4, '#fff');
   } else {
    box(-5, -2, 10, 4, '#5ee8a0'); box(-2, -5, 4, 10, '#ffe994'); box(-1, -1, 2, 2, '#fff');
   }
   ctx.restore();
   softPool(s.x, s.y, s.power ? 20 : 13, s.power ? 20 : 13, s.power ? '#ffd970' : '#8dffbf', s.power ? 0.42 : 0.25);
  }
  for (const bm of b.beams) {
   const a = Math.max(0, 1 - bm.t / bm.dur);
   ctx.save(); ctx.globalCompositeOperation = 'lighter';
   ctx.strokeStyle = `rgba(255,226,120,${a * 0.85})`; ctx.lineWidth = 10 * a + 2; ctx.lineCap = 'round';
   ctx.beginPath(); ctx.moveTo(bm.x1, bm.y1); ctx.lineTo(bm.x2, bm.y2); ctx.stroke();
   ctx.strokeStyle = `rgba(255,252,226,${a})`; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
   softPool(bm.x2, bm.y2, 34 * a + 8, 34 * a + 8, '#ffe68c', 0.4 * a);
  }
  for (const pop of b.pops) {
   const p = pop.t / pop.dur;
   ctx.save(); ctx.globalAlpha = Math.max(0, 1 - p);
   ctx.font = 'bold 12px "Noto Sans TC",system-ui,sans-serif'; ctx.textAlign = 'center';
   ctx.fillStyle = '#070c1c'; ctx.fillText(pop.text, round(pop.x) + 1, round(pop.y - p * 22) + 1);
   ctx.fillStyle = pop.col; ctx.fillText(pop.text, round(pop.x), round(pop.y - p * 22));
   ctx.restore();
  }
 }

 function drawPortal(pt, hover = false) {
  const t = state.time;
  const col = pt.color || '#7ce8ff';
  const pulse = 0.8 + 0.2 * Math.sin(t * 4.2);

  // Rotating rune ring flat on the ground
  ctx.save();
  ctx.translate(round(pt.x), round(pt.y + 4));
  ctx.scale(1, 0.42);
  ctx.rotate(t * 0.9);
  ctx.globalAlpha = hover ? 0.95 : 0.72;
  if (imgs.fx_rune_circle && imgs.fx_rune_circle.naturalWidth) {
   ctx.drawImage(imgs.fx_rune_circle, -32, -32, 64, 64);
  }
  ctx.restore();

  // Soft vertical aura + swirling portal core
  softPool(pt.x, pt.y - 24, hover ? 40 : 32, hover ? 52 : 44, col, hover ? 0.45 : 0.28 * pulse);
  if (imgs.fx_portal_glow && imgs.fx_portal_glow.naturalWidth) {
   ctx.save();
   ctx.globalCompositeOperation = 'lighter';
   ctx.globalAlpha = hover ? 0.96 : 0.82 * pulse;
   const sz = round((hover ? 66 : 58) + Math.sin(t * 5) * 3);
   ctx.drawImage(imgs.fx_portal_glow, round(pt.x - sz / 2), round(pt.y - sz + 4), sz, sz);
   ctx.restore();
  }
  // Rising portal sparkles
  for (let i = 0; i < 4; i++) {
   const p = ((t * 0.9 + i * 0.25) % 1);
   const sx = pt.x + Math.sin(t * 3 + i * 1.9) * 14;
   const sy = pt.y - 4 - p * 48;
   pixelStar(sx, sy, i % 2 ? 1 : 2, '#fff9d8');
  }
 }

 function drawExploreEntities() {
  const sc = currentScene();
  const guideActive = state.guideUntil > state.time;
  const [goalId] = currentGoal();

  // Starlight sense (M) twilight tint + blue/gold interaction rings!
  if (guideActive) {
   box(0, 0, W, H, 'rgba(9,16,34,0.34)');
   for (const hs of visibleHotspots()) {
    const isTarget = hs.id === goalId;
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 6);
    softPool(hs.x, hs.y - 20, isTarget ? 34 : 26, isTarget ? 28 : 22, isTarget ? '#ffd974' : '#64d2ff', 0.32 * pulse);
    if (isTarget) pixelStar(hs.x, hs.y - 38, 3, '#fff0ad');
   }
  }

  const drawables = [];
  // Magic Portals for switching maps (forward & return!)
  for (const pt of visiblePortals()) {
   drawables.push({ y: pt.y - 6, fn: () => drawPortal(pt, state.hoveredId === pt.id) });
  }
  if (sc.bench) {
   drawables.push({ y: sc.bench.y, fn: () => drawBench(sc.bench.x, sc.bench.y, state.hoveredId === 'bench') });
  }
  for (const npc of sc.npcs) {
   const hsMatch = visibleHotspots().find(h => h.id === npc.id || (h.kind === 'npc' && dist(h.x, h.y, npc.x, npc.y) < 36));
   const isHov = hsMatch && state.hoveredId === hsMatch.id;
   const ny = (state.benchVisit && state.benchVisit.id === npc.id) ? state.benchVisit.y : npc.y;
   drawables.push({ y: ny, fn: () => drawNpc(npc, isHov) });
  }

  const p = state.player;
  const pPose = state.sitting ? 'sit' : state.floorSit ? 'floor' : (state.castUntil > state.time ? 'cast' : (state.besAct?.type === 'pet' ? 'pet' : null));
  // Guaranteed strictly above bench when sitting!
  const pSortY = state.sitting ? state.sitting.y + 12 : p.y;
  drawables.push({ y: pSortY, fn: () => drawPlayerSprite(p.x, p.y, p.face, p.dir, p.walk, 0, pPose) });

  if (!save.hold) {
   const asleep = !!state.sitting || (state.floorSit && state.floorSit.besState === 'rest');
   const cSortY = state.sitting ? state.sitting.y + 13 : state.cat.y;
   drawables.push({
    y: cSortY,
    fn: () => drawBesSprite(state.cat.x, state.cat.y, state.cat.face, state.cat.dir, state.cat.walk, asleep, state.hoveredId === 'bes')
   });
  }

  // Cutscene preview enemies (imps / armors / warden) during pre-battle dialogue!
  for (const sp of state.stageProps) {
   drawables.push({
    y: sp.y,
    fn: () => drawEnemy({ type: sp.type, x: sp.x, y: sp.y, face: sp.face, walk: sp.walk, r: 26, hp: 1, maxHp: 1, shield: sp.shield, stun: 0, hitFlash: 0, boss: true, atkCd: 2, windup: 0, dashT: 0 })
   });
  }

  // Bes's warm old wool sock at the pier finale!
  if (state.showSockAtFeet && sc.id === 'pier') {
   drawables.push({
    y: p.y + 4,
    fn: () => {
     const sx = round(p.x - 10), sy = round(p.y - 3);
     box(sx, sy, 6, 3, '#fff5dc');
     box(sx + 1, sy + 2, 7, 4, '#c93b42');
     pixelStar(sx + 4, sy - 3, 1, '#ffe994');
    }
   });
  }

  drawables.sort((a, c) => a.y - c.y);
  for (const d of drawables) d.fn();

  // Floating Starlight Guiding Wisp (real pixel fx_wisp.png!)
  if (state.wisp) {
   const w = state.wisp;
   const t = clamp(w.t / w.dur, 0, 1);
   const ease = t * t * (3 - 2 * t);
   const wx = w.sx + (w.tx - w.sx) * ease;
   const wy = w.sy + (w.ty - w.sy) * ease - Math.sin(t * PI) * 44;
   softPool(wx, wy, 24, 24, '#ffe48a', 0.46 * (1 - t * 0.35));
   if (imgs.fx_wisp && imgs.fx_wisp.naturalWidth) {
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(imgs.fx_wisp, round(wx - 14), round(wy - 14), 28, 28);
    ctx.restore();
   } else pixelStar(wx, wy, 3, '#fff9d6');
  }

  // Pixel Expression Bubbles
  for (const b of state.bubbles) {
   const pr = b.t / b.dur;
   const a = pr < 0.18 ? (pr / 0.18) : pr > 0.72 ? (1 - (pr - 0.72) / 0.28) : 1;
   let ax = p.x, ay = p.y - 62;
   if (b.target === 'bes') { ax = state.cat.x; ay = state.cat.y - 38; }
   else if (b.target !== 'player') {
    const v = state.benchVisit && state.benchVisit.id === b.target ? state.benchVisit : sc.npcs.find(n => n.id === b.target);
    if (v) { ax = v.x; ay = v.y - 62; }
   }
   drawBubble(ax + b.ox, ay - round(pr * 8) + b.oy, b.kind, a);
  }
 }

 function drawSnowAndParticles(dt) {
  const sc = currentScene();
  if (sc.snow) {
   ctx.fillStyle = '#edf6ff';
   for (const fl of state.snow) {
    fl.y += fl.vy * dt;
    fl.x += (fl.vx + Math.sin(state.time * 1.4 + fl.phase) * 8) * dt;
    if (fl.y > H + 4) { fl.y = -4; fl.x = Math.random() * W; }
    if (fl.x < -4) fl.x = W + 4;
    if (fl.x > W + 4) fl.x = -4;
    ctx.globalAlpha = fl.r > 1 ? 0.85 : 0.55;
    ctx.fillRect(round(fl.x), round(fl.y), fl.r, fl.r);
   }
   ctx.globalAlpha = 1;
  }
  for (let i = state.particles.length - 1; i >= 0; i--) {
   const pt = state.particles[i];
   pt.t += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 45 * dt;
   ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.dur);
   ctx.fillStyle = pt.col; ctx.fillRect(round(pt.x), round(pt.y), pt.r, pt.r);
   if (pt.t >= pt.dur) state.particles.splice(i, 1);
  }
  ctx.globalAlpha = 1;
 }

 // ---- Explore Update (8-dir walk, Bes follower, Floor-Sit AI, Bench Visitor, Near E prompt) ----
 function updateExplore(dt) {
  const sc = currentScene();
  const p = state.player;
  const spd = 128;

  // Portal cooldown & automatic step-in warp!
  state.portalCooldown = Math.max(0, state.portalCooldown - dt);
  if (!state.warping && state.portalCooldown <= 0 && !state.sitting && !state.floorSit) {
   for (const pt of visiblePortals()) {
    if (dist(p.x, p.y, pt.x, pt.y) < 26) {
     usePortal(pt);
     return;
    }
   }
  }

  // Slow MP regen
  if (save.mpCur < save.mp) {
   const prev = Math.floor(save.mpCur);
   save.mpCur = Math.min(save.mp, save.mpCur + dt * 0.4);
   if (Math.floor(save.mpCur) !== prev) renderHud();
  }

  const kx = (state.keys.ArrowRight || state.keys.KeyD ? 1 : 0) - (state.keys.ArrowLeft || state.keys.KeyA ? 1 : 0);
  const ky = (state.keys.ArrowDown || state.keys.KeyS ? 1 : 0) - (state.keys.ArrowUp || state.keys.KeyW ? 1 : 0);

  if (kx || ky) {
   standUp();
   state.pendingAction = null;
   const l = Math.hypot(kx, ky);
   const vx = (kx / l) * spd * dt, vy = (ky / l) * (spd * 0.74) * dt;
   const nx = clamp(p.x + vx, sc.walkBounds.minX, sc.walkBounds.maxX);
   const ny = clamp(p.y + vy, sc.walkBounds.minY, sc.walkBounds.maxY);
   if (!isBlockedByBench(nx, p.y)) p.x = nx;
   if (!isBlockedByBench(p.x, ny)) p.y = ny;
   p.tx = p.x; p.ty = p.y;
   if (kx) p.face = kx > 0 ? 1 : -1;
   p.dir = dir8(kx, ky, p.dir);
   p.walk += dt * 6.5;
  } else if (state.sitting || state.floorSit) {
   p.walk = 0;
  } else {
   const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
   if (d > 4) {
    const step = Math.min(d, spd * dt);
    const nx = clamp(p.x + (dx / d) * step, sc.walkBounds.minX, sc.walkBounds.maxX);
    const ny = clamp(p.y + (dy / d) * step, sc.walkBounds.minY, sc.walkBounds.maxY);
    if (!isBlockedByBench(nx, ny)) {
     p.x = nx; p.y = ny;
    } else if (!isBlockedByBench(nx, p.y)) {
     p.x = nx;
    } else if (!isBlockedByBench(p.x, ny)) {
     p.y = ny;
    } else {
     p.y = clamp(p.y + 42 * dt, sc.walkBounds.minY, sc.walkBounds.maxY);
    }
    if (Math.abs(dx) > 2) p.face = dx > 0 ? 1 : -1;
    p.dir = dir8(dx, dy, p.dir);
    p.walk += dt * 6.5;
   } else {
    p.walk = 0;
    if (state.pendingAction) {
     const hs = state.pendingAction;
     state.pendingAction = null;
     p.face = hs.x >= p.x ? 1 : -1;
     p.dir = dir8(hs.x - p.x, hs.y - p.y, p.dir);
     runHotspot(hs);
     return;
    }
   }
  }

  // Bes companion movement & Floor-Sit autonomous AI!
  if (!save.hold && !state.sitting) {
   if (state.floorSit) {
    const fs = state.floorSit;
    fs.besTimer -= dt;
    fs.bubbleTimer -= dt;
    if (fs.besState === 'walk' && fs.besTarget) {
     const dx = fs.besTarget.x - state.cat.x, dy = fs.besTarget.y - state.cat.y, d = Math.hypot(dx, dy);
     if (d < 3) {
      state.cat.walk = 0; fs.besTarget = null;
      fs.besState = Math.random() < 0.58 ? 'rest' : 'idle';
      fs.besTimer = 2.2 + Math.random() * 2.4;
      if (fs.besState === 'rest') addBubble('bes', 'zzz', 2.0);
     } else {
      const step = Math.min(d, 42 * dt);
      state.cat.x += (dx / d) * step; state.cat.y += (dy / d) * step;
      state.cat.face = dx >= 0 ? 1 : -1; state.cat.dir = dir8(dx, dy, state.cat.dir);
      state.cat.walk += dt * 5;
     }
    } else if (fs.besTimer <= 0) {
     state.cat.walk = 0;
     if (Math.random() < 0.52) {
      const ang = Math.random() * PI * 2, rad = 18 + Math.random() * 22;
      fs.besTarget = {
       x: clamp(fs.x + Math.cos(ang) * rad, sc.walkBounds.minX, sc.walkBounds.maxX),
       y: clamp(fs.y + Math.sin(ang) * rad * 0.65, sc.walkBounds.minY, sc.walkBounds.maxY)
      };
      fs.besState = 'walk'; fs.besTimer = 3.6;
      addBubble('bes', 'paw', 1.3);
     } else {
      fs.besState = Math.random() < 0.65 ? 'rest' : 'idle';
      fs.besTimer = 2.2 + Math.random() * 2.5;
     }
    }
    if (fs.bubbleTimer <= 0) {
     fs.bubbleTimer = 2.1 + Math.random() * 1.6;
     const pool = fs.besState === 'rest' ? ['zzz', 'heart', 'note'] : ['heart', 'note', 'paw', 'star'];
     addBubble(Math.random() < 0.72 ? 'bes' : 'player', pool[Math.floor(Math.random() * pool.length)], 1.8);
    }
   } else {
    // Follow player faithfully at gentle distance
    const dx = p.x - state.cat.x, dy = p.y - state.cat.y, d = Math.hypot(dx, dy);
    if (d > 34) {
     const step = Math.min(d - 28, 108 * dt);
     state.cat.x = clamp(state.cat.x + (dx / d) * step, sc.walkBounds.minX, sc.walkBounds.maxX);
     state.cat.y = clamp(state.cat.y + (dy / d) * step, sc.walkBounds.minY, sc.walkBounds.maxY);
     state.cat.face = dx >= 0 ? 1 : -1;
     state.cat.dir = dir8(dx, dy, state.cat.dir);
     state.cat.walk += dt * 6;
    } else {
     state.cat.walk = 0;
     state.cat.face = p.x >= state.cat.x ? 1 : -1;
    }
   }
  }

  // Bes action timers (think -> idea)
  if (state.besAct) {
   if (state.besAct.type === 'think' && state.besAct.stage === 0 && state.time >= state.besAct.until - 1.2) {
    state.besAct.stage = 1;
    addBubble('player', 'idea', 1.5);
   }
   if (state.time >= state.besAct.until) state.besAct = null;
  }

  // Bench Visitor Companion Logic
  if (state.benchVisit) {
   const v = state.benchVisit;
   if (v.state === 'waiting') {
    v.timer -= dt;
    if (v.timer <= 0) { v.state = 'approaching'; addBubble(v.id, 'note', 1.4); }
   } else if (v.state === 'approaching') {
    const dx = v.tx - v.x, dy = v.ty - v.y, d = Math.hypot(dx, dy);
    if (d < 4) {
     v.walk = 0; v.face = -1; v.state = 'chatted';
     save.flags[v.flag] = true; persist();
     addBubble(v.id, 'heart', 1.5);
     say(v.lines);
    } else {
     const step = Math.min(d, 64 * dt);
     v.x += (dx / d) * step; v.y += (dy / d) * step;
     v.face = dx >= 0 ? 1 : -1; v.walk += dt * 5;
    }
   } else if (v.state === 'returning') {
    const dx = v.homeX - v.x, dy = v.homeY - v.y, d = Math.hypot(dx, dy);
    if (d < 4) { v.walk = 0; state.benchVisit = null; }
    else {
     const step = Math.min(d, 58 * dt);
     v.x += (dx / d) * step; v.y += (dy / d) * step;
     v.face = dx >= 0 ? 1 : -1; v.walk += dt * 5;
    }
   }
  }

  // Update Wisp & Bubbles
  if (state.wisp) {
   state.wisp.t += dt;
   if (state.wisp.t >= state.wisp.dur) state.wisp = null;
  }
  for (let i = state.bubbles.length - 1; i >= 0; i--) {
   state.bubbles[i].t += dt;
   if (state.bubbles[i].t >= state.bubbles[i].dur) state.bubbles.splice(i, 1);
  }

  // Nearest hotspot for bottom-center `E` prompt
  const nearest = visibleHotspots()
   .filter(h => dist(h.x, h.y, p.x, p.y) < 58)
   .sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0] || null;
  if (nearest !== state.near) {
   state.near = nearest;
   renderHud();
  } else {
   updateHoverLabels();
  }
 }

 // ---- Hit Testing & Pointer / Keyboard Input ----
 function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: ((e.clientX - rect.left) / rect.width) * W, y: ((e.clientY - rect.top) / rect.height) * H };
 }

 function hitTestExplore(x, y) {
  const sc = currentScene();
  // Prioritize bench when clicking directly on the wooden seat!
  if (sc.bench && !state.sitting) {
   const bHs = visibleHotspots().find(h => h.kind === 'bench');
   if (bHs && Math.abs(bHs.x - x) <= 38 && y <= bHs.y + 12 && y >= bHs.y - 40) return bHs;
  }
  if (!save.hold && !state.sitting && dist(x, y + 8, state.cat.x, state.cat.y) < 20) return 'bes';
  const hits = visibleHotspots().filter(hs => {
   const isPortal = hs.kind === 'portal';
   const rx = isPortal ? 42 : hs.kind === 'bench' ? 38 : hs.kind === 'trigger' ? 38 : 28;
   const h = isPortal ? 62 : hs.kind === 'bench' ? 38 : (hs.h || 50);
   return Math.abs(hs.x - x) <= rx && y <= hs.y + 14 && y >= hs.y - h - 12;
  }).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
  return hits[0] || null;
 }

 canvas.addEventListener('pointermove', e => {
  const pos = canvasPos(e);
  if (state.mode === 'battle' && state.battle && !state.battle.done) {
   const b = state.battle;
   const target = b.enemies.find(en => en.hp > 0 && dist(pos.x, pos.y, en.x, en.y - 22) < en.r + 34) || null;
   b.hoveredEnemy = target;
   const overLamp = b.lamps.some(lp => !lp.lit && dist(pos.x, pos.y, lp.x, lp.y - 26) < 44);
   canvas.style.cursor = (target || overLamp) ? 'crosshair' : 'default';
   return;
  }
  if (state.mode !== 'explore') {
   if (state.hoveredId) { state.hoveredId = null; canvas.style.cursor = 'default'; }
   return;
  }
  const hit = hitTestExplore(pos.x, pos.y);
  const id = hit === 'bes' ? 'bes' : (hit ? hit.id : null);
  if (id !== state.hoveredId) {
   state.hoveredId = id;
   canvas.style.cursor = id ? 'pointer' : 'default';
   updateHoverLabels();
  }
 });

 canvas.addEventListener('pointerleave', () => {
  state.hoveredId = null;
  canvas.style.cursor = 'default';
  updateHoverLabels();
 });

 canvas.addEventListener('pointerdown', e => {
  ensureAudio();
  const pos = canvasPos(e);

  if (state.mode === 'explore') {
   const hit = hitTestExplore(pos.x, pos.y);
   if ((state.sitting || state.floorSit) && !hit) {
    standUp();
    toast('你拍拍衣角站了起來。', 1.8);
    renderHud();
    return;
   }
   if (hit === 'bes') return petBes();
   if (hit) return walkToAndInteract(hit);
   standUp();
   const sc = currentScene();
   state.pendingAction = null;
   state.player.tx = clamp(pos.x, sc.walkBounds.minX, sc.walkBounds.maxX);
   state.player.ty = clamp(pos.y, sc.walkBounds.minY, sc.walkBounds.maxY);
   spawnBurst(state.player.tx, state.player.ty, '#ffe7a6', 5);
   return;
  }

  if (state.mode === 'battle' && state.battle && !state.battle.done) {
   const b = state.battle;
   if (e.button === 2) return castBlink(pos.x, pos.y);
   if (b.selectedSkill === 'blink') return castBlink(pos.x, pos.y);
   if (b.selectedSkill === 'ray') return castRay(pos.x, pos.y);

   // Click unlit pier lamp -> auto cast 引光術 (generous 44px radius!)
   for (const lp of b.lamps) {
    if (!lp.lit && dist(pos.x, pos.y, lp.x, lp.y - 26) < 44) return castRay(lp.x, lp.y);
   }
   // Click enemy -> 星葉微擊 (generous r + 34px radius!)
   for (const en of b.enemies) {
    if (en.hp > 0 && dist(pos.x, pos.y, en.x, en.y - 22) < en.r + 34) return castLeaf(en.x, en.y - 18);
   }
   // Double-click / Double-tap walkable floor -> 星步瞬移! (ported from 04_遊戲!)
   const now = performance.now();
   if (now - state.lastFloorTap.t < 330 && dist(pos.x, pos.y, state.lastFloorTap.x, state.lastFloorTap.y) < 55) {
    state.lastFloorTap.t = 0;
    return castBlink(pos.x, pos.y);
   }
   state.lastFloorTap = { t: now, x: pos.x, y: pos.y };

   const sc = currentScene();
   b.tx = clamp(pos.x, sc.walkBounds.minX, sc.walkBounds.maxX);
   b.ty = clamp(pos.y, sc.walkBounds.minY, sc.walkBounds.maxY);
   spawnBurst(b.tx, b.ty, '#b5ebff', 4);
  }
 });

 canvas.addEventListener('contextmenu', e => e.preventDefault());

 window.addEventListener('keydown', e => {
  // Don't hijack typing inside blessing card input
  if (document.activeElement && document.activeElement.tagName === 'INPUT') {
   if (e.code === 'Escape') document.activeElement.blur();
   return;
  }
  state.keys[e.code] = true;

  if (state.mode === 'intro' && (e.code === 'Space' || e.code === 'Enter')) {
   e.preventDefault(); SFX.click(); state.introIdx++; renderIntroBeat();
   return;
  }
  if (state.mode === 'intro' && e.code === 'Escape') {
   e.preventDefault(); SFX.click(); finishOpeningCutscene();
   return;
  }
  if (state.mode === 'talk' && (e.code === 'Space' || e.code === 'Enter')) {
   if (!state.talkChoices || state.talkQueue.length > 0) {
    e.preventDefault(); SFX.click(); renderNextLine();
   }
   return;
  }
  if (state.mode === 'modal' && e.code === 'Escape') {
   e.preventDefault(); SFX.click();
   if (state.battle) { closeModal(); battleHudEl.hidden = false; state.mode = 'battle'; }
   else resumeExplore();
   return;
  }
  if (state.mode === 'explore') {
   if (e.code === 'KeyM') { e.preventDefault(); castStarlight(); }
   else if (e.code === 'KeyJ') { e.preventDefault(); SFX.click(); openJournal('codex'); }
   else if (e.code === 'KeyB') { e.preventDefault(); SFX.click(); openBesWheel(); }
   else if (e.code === 'KeyE' && state.near && !state.sitting && !state.floorSit) { e.preventDefault(); SFX.click(); runHotspot(state.near); }
   else if (e.code === 'Escape') { e.preventDefault(); SFX.click(); openMenu(); }
   return;
  }
  if (state.mode === 'battle' && state.battle && !state.battle.done) {
   if (e.code === 'Space') { e.preventDefault(); castLeaf(); }
   else if (e.code === 'Digit1' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') { e.preventDefault(); castBlink(); }
   else if (e.code === 'Digit2' || e.code === 'KeyE') { e.preventDefault(); castRay(); }
   else if (e.code === 'Escape') { e.preventDefault(); openMenu(); }
  }
 });

 window.addEventListener('keyup', e => { state.keys[e.code] = false; });

 // Battle HUD Controls
 $('battlePause').onclick = () => { ensureAudio(); SFX.click(); openMenu(); };
 $('sk_leaf').onclick = () => { ensureAudio(); if (state.battle) { state.battle.selectedSkill = 'leaf'; castLeaf(); } };
 $('sk_blink').onclick = () => {
  ensureAudio();
  if (!state.battle) return;
  if (state.battle.selectedSkill === 'blink') castBlink();
  else { state.battle.selectedSkill = 'blink'; setBattleBanner('點一下地面落點即可瞬移，或直接雙擊地面瞬移！', 2.2); }
 };
 $('sk_ray').onclick = () => { ensureAudio(); if (state.battle) castRay(); };

 // ---- Main Loop ----
 const camBuf = document.createElement('canvas');
 camBuf.width = W; camBuf.height = H;
 const camCtx = camBuf.getContext('2d');

 function updateTalkActing(dt) {
  for (let i = state.bubbles.length - 1; i >= 0; i--) {
   state.bubbles[i].t += dt;
   if (state.bubbles[i].t >= state.bubbles[i].dur) state.bubbles.splice(i, 1);
  }
  for (const sp of state.stageProps) sp.walk += dt * 5;
  for (let i = state.actorWalks.length - 1; i >= 0; i--) {
   const aw = state.actorWalks[i];
   const target = aw.id === 'bes' ? state.cat : (aw.id === 'player' ? state.player : null);
   if (!target) { state.actorWalks.splice(i, 1); continue; }
   const dx = aw.tx - target.x, dy = aw.ty - target.y, d = Math.hypot(dx, dy);
   if (d < 3) {
    target.walk = 0;
    state.actorWalks.splice(i, 1);
   } else {
    const step = Math.min(d, aw.spd * dt);
    target.x += (dx / d) * step; target.y += (dy / d) * step;
    target.face = dx >= 0 ? 1 : -1;
    target.dir = dir8(dx, dy, target.dir);
    target.walk += dt * 6;
   }
  }
 }

 let lastTs = performance.now();
 function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  state.time += dt;
  tickBgm(dt);

  if (state.toastUntil && state.time > state.toastUntil) { toastEl.style.opacity = '0'; state.toastUntil = 0; }
  if (state.receiptUntil && state.time > state.receiptUntil) { receiptEl.hidden = true; state.receiptUntil = 0; }
  state.screenShake = Math.max(0, state.screenShake - dt);
  state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.4);

  if (state.mode === 'explore') updateExplore(dt);
  else if (state.mode === 'battle') updateBattle(dt);
  else if (state.mode === 'talk' || state.mode === 'intro') updateTalkActing(dt);

  // Smooth camera interpolation for cinematic opening zoom-in/out & pan
  const cam = state.camera;
  const lerp = 1 - Math.exp(-dt * 4.4);
  cam.x += (cam.tx - cam.x) * lerp;
  cam.y += (cam.ty - cam.y) * lerp;
  cam.z += (cam.tz - cam.z) * lerp;

  ctx.save();
  if (state.screenShake > 0) {
   const mag = state.screenShake * 12;
   ctx.translate(round((Math.random() - 0.5) * mag), round((Math.random() - 0.5) * mag));
  }

  drawSceneBackground();
  if (state.battle) drawBattleEntities();
  else drawExploreEntities();
  drawSnowAndParticles(dt);

  box(0, 0, W, 6, 'rgba(5,9,22,0.18)');
  box(0, H - 6, W, 6, 'rgba(5,9,22,0.18)');

  if (state.flashAlpha > 0) {
   ctx.fillStyle = state.flashCol; ctx.globalAlpha = state.flashAlpha;
   ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Apply crisp HD-2D camera zoom & focus framing during opening cutscene
  if (cam.z > 1.008) {
   camCtx.imageSmoothingEnabled = false;
   camCtx.clearRect(0, 0, W, H);
   camCtx.drawImage(canvas, 0, 0);
   const vw = W / cam.z, vh = H / cam.z;
   const cx = clamp(cam.x, vw / 2, W - vw / 2);
   const cy = clamp(cam.y, vh / 2, H - vh / 2);
   ctx.save();
   ctx.imageSmoothingEnabled = false;
   ctx.clearRect(0, 0, W, H);
   ctx.drawImage(camBuf, cx - vw / 2, cy - vh / 2, vw, vh, 0, 0, W, H);
   ctx.restore();
  }

  requestAnimationFrame(frame);
 }

 showTitle();
 requestAnimationFrame(frame);
})();
