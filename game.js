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
 const toastEl = $('toast');

 const W = 640, H = 360, PI = Math.PI;
 const round = Math.round;
 const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
 const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
 const SAVE_KEY = 'afterglow_xmas_v1';

 // ---- Asset Preloader ----
 const ASSET_NAMES = [
  'winter_atlas', 'hall',
  'portrait_boy', 'portrait_girl', 'portrait_bes', 'portrait_ino', 'portrait_lia', 'portrait_ron', 'portrait_chef',
  'sp_boy_idle', 'sp_boy_idle_e', 'sp_boy_idle_s', 'sp_boy_e', 'sp_boy_cast',
  'sp_girl_idle', 'sp_girl_idle_e', 'sp_girl_idle_s', 'sp_girl_e', 'sp_girl_cast',
  'sp_hd_bes_walk', 'sp_bes_idle', 'sp_bes_hold',
  'sp_hd_ino_walk', 'sp_hd_lia_walk', 'sp_hd_ron_walk',
  'npc_ino', 'npc_lia', 'npc_ron', 'npc_chef', 'sp_npc_chef_walk',
  'sp_imp_run', 'sp_armor_shield_walk', 'sp_armor_shield_dash', 'sp_armor_lance_walk', 'sp_armor_lance_attack',
  'sp_armor_warden_walk', 'sp_armor_warden_attack', 'sp_clock_bird',
  'fx_spell_burst', 'fx_floating_candles', 'fx_wisp', 'fx_rune_circle', 'fx_crystal_aura',
  'prop_lantern_warm', 'prop_soup_bowl', 'prop_lamp'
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

 function tone(freq, dur = 0.12, vol = 0.04, type = 'triangle', slideTo = null) {
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
 }

 const SFX = {
  click() { tone(520, 0.06, 0.025, 'sine', 660); },
  talk() { tone(420 + Math.random() * 80, 0.045, 0.015, 'triangle'); },
  leaf() { tone(620, 0.11, 0.032, 'triangle', 980); },
  blink() { tone(440, 0.14, 0.036, 'sine', 880); setTimeout(() => tone(990, 0.1, 0.024, 'sine'), 45); },
  ray() { tone(523.25, 0.24, 0.04, 'sine', 784); setTimeout(() => tone(1046.5, 0.28, 0.032, 'triangle'), 65); },
  hit() { tone(240, 0.1, 0.04, 'square', 130); },
  clink() { tone(920, 0.09, 0.03, 'square', 640); },
  breakShield() { tone(587, 0.14, 0.045, 'triangle', 1174); setTimeout(() => tone(880, 0.2, 0.035, 'sine'), 70); },
  hurt() { tone(165, 0.2, 0.05, 'sawtooth', 92); },
  purr() { tone(135, 0.24, 0.022, 'sine', 120); },
  lamp() {
   [523.25, 659.25, 783.99, 1046.5].forEach((n, i) =>
    setTimeout(() => tone(n, 0.26, 0.036, 'triangle'), i * 85)
   );
  },
  win() {
   [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((n, i) =>
    setTimeout(() => tone(n, 0.34, 0.04, 'triangle'), i * 105)
   );
  }
 };

 // Gentle winter music-box loop
 const MELODY_CALM = [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 392.00, 440.00, 523.25, 659.25, 587.33, 523.25, 0, 392.00, 0];
 const MELODY_FIGHT = [523.25, 587.33, 659.25, 783.99, 659.25, 783.99, 880.00, 783.99, 659.25, 587.33, 523.25, 659.25, 587.33, 493.88, 523.25, 0];

 function tickBgm(dt) {
  if (muted || !audioCtx || audioCtx.state !== 'running') return;
  if (state.mode === 'title') return;
  const tempo = state.mode === 'battle' ? 0.34 : 0.62;
  bgmTimer += dt;
  if (bgmTimer >= tempo) {
   bgmTimer -= tempo;
   const seq = state.mode === 'battle' ? MELODY_FIGHT : MELODY_CALM;
   const note = seq[bgmStep % seq.length];
   bgmStep++;
   if (note > 0) tone(note, tempo * 0.88, state.mode === 'battle' ? 0.015 : 0.012, 'sine');
  }
 }

 // ---- Save & State ----
 function defaultSave() {
  return {
   gender: 'boy',
   sceneIdx: 0,
   easyMode: false,
   blessingTo: '',
   blessingText: '願今夜走在雪裡的人，都能看見一盞替自己留著的燈。',
   flags: {},
   codex: [],
   lamps: [false, false, false, false],
   cleared: false
  };
 }

 function loadSave() {
  try {
   const raw = localStorage.getItem(SAVE_KEY);
   if (!raw) return defaultSave();
   const parsed = JSON.parse(raw);
   return Object.assign(defaultSave(), parsed, {
    flags: Object.assign({}, parsed.flags || {}),
    codex: Array.isArray(parsed.codex) ? parsed.codex : [],
    lamps: Array.isArray(parsed.lamps) && parsed.lamps.length === 4 ? parsed.lamps : [false, false, false, false]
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
  mode: 'title', // title | explore | talk | battle | modal | ending
  time: 0,
  toastUntil: 0,
  keys: {},
  hoveredHotspot: null,
  player: { x: 130, y: 294, tx: 130, ty: 294, face: 1, walk: 0, castT: 0 },
  bes: { x: 96, y: 300, tx: 96, ty: 300, face: 1, walk: 0, heartT: 0 },
  pendingAction: null,
  talkQueue: [],
  talkDone: null,
  talkChoices: null,
  battle: null,
  particles: [],
  snow: Array.from({ length: 68 }, () => ({
   x: Math.random() * W,
   y: Math.random() * H,
   r: Math.random() < 0.35 ? 2 : 1,
   vy: 14 + Math.random() * 22,
   vx: -6 + Math.random() * 14,
   phase: Math.random() * PI * 2
  })),
  screenShake: 0,
  flashAlpha: 0,
  flashCol: '#fff2c2'
 };

 // ---- Helpers ----
 function currentScene() {
  return DATA.scenes[save.sceneIdx] || DATA.scenes[0];
 }

 function toast(msg, sec = 2.6) {
  toastEl.textContent = msg;
  toastEl.style.opacity = '1';
  state.toastUntil = state.time + sec;
 }

 function unlockCodex(id) {
  if (!save.codex.includes(id)) {
   save.codex.push(id);
   const entry = DATA.codex.find(c => c.id === id);
   if (entry) toast('冬夜手札新增：' + entry.title, 3.2);
   persist();
   refreshHud();
  }
 }

 function lightLamp(idx) {
  if (!save.lamps[idx]) {
   save.lamps[idx] = true;
   SFX.lamp();
   persist();
   refreshHud();
  }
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

 // ---- Modal & Dialogue System ----
 function closeModal() {
  modalEl.innerHTML = '';
  modalEl.className = '';
 }

 function say(lines, onDone = null, choices = null) {
  state.mode = 'talk';
  state.talkQueue = lines.slice();
  state.talkDone = onDone;
  state.talkChoices = choices;
  renderNextLine();
 }

 function renderNextLine() {
  if (!state.talkQueue.length) {
   closeModal();
   const cb = state.talkDone;
   state.talkDone = null;
   state.talkChoices = null;
   if (state.battle) {
    state.mode = 'battle';
    battleHudEl.hidden = false;
   } else if (state.mode === 'talk') {
    state.mode = 'explore';
   }
   refreshHud();
   if (cb) cb();
   return;
  }
  const raw = state.talkQueue.shift();
  let speaker = '', text = raw;
  const bar = raw.indexOf('｜');
  if (bar > 0 && bar <= 10) {
   speaker = raw.slice(0, bar);
   text = raw.slice(bar + 1);
  }
  const portrait = speakerPortrait(speaker);
  const isLast = state.talkQueue.length === 0;
  const hasChoices = isLast && state.talkChoices && state.talkChoices.length;
  modalEl.className = 'talk';
  modalEl.innerHTML = `
   <div class="dialog${portrait ? ' hasPortrait' : ''}" id="dlgBox">
    ${portrait ? `<img class="dlgPortrait" src="${portrait}" alt="${speaker}">` : ''}
    ${speaker ? `<h3>${speaker}</h3>` : ''}
    <p>${escapeHtml(text)}</p>
    ${hasChoices
     ? `<div class="choices">${state.talkChoices.map((ch, i) => `<button data-ch="${i}" class="${ch.main ? 'main' : ''}">${escapeHtml(ch.label)}</button>`).join('')}</div>`
     : `<span class="more">點擊繼續 ▾</span>`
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
     else {
      state.mode = 'explore';
      refreshHud();
     }
    };
   });
  } else {
   $('dlgBox').onclick = () => {
    SFX.click();
    renderNextLine();
   };
  }
 }

 function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
 }

 // ---- Title Screen ----
 function showTitle() {
  state.mode = 'title';
  state.battle = null;
  hudEl.hidden = true;
  labelsEl.hidden = true;
  battleHudEl.hidden = true;
  const hasProgress = save.lamps.some(Boolean) || Object.keys(save.flags).length > 0;
  modalEl.className = 'title';
  modalEl.innerHTML = `
   <div class="intro">
    <div class="badge">餘光之城 · 聖誕特別番外</div>
    <h1>冬夜的四盞燈</h1>
    <div class="subtitle">與短腳貓 Bes 一起尋回聖誕節的起源星光</div>
    <p class="lead">大雪落下星穹魔法學院的冬假前夜。和伊諾、莉亞、洛恩、柚婆與 Bes 走過四處暖燈，在輕快的像素小戰鬥裡，拼出聖誕節跨越千年的起源故事（約 10 分鐘）。</p>
    <div class="genderPick">
     <button class="genderBtn ${save.gender === 'boy' ? 'selected' : ''}" id="pickBoy">
      <img src="assets/portrait_boy.png" alt="男主角"> 紅圍巾學徒（男）
     </button>
     <button class="genderBtn ${save.gender === 'girl' ? 'selected' : ''}" id="pickGirl">
      <img src="assets/portrait_girl.png" alt="女主角"> 紅圍巾學徒（女）
     </button>
    </div>
    <div class="actions">
     ${hasProgress ? `<button class="main" id="btnContinue">繼續冬夜旅程</button>` : ''}
     <button class="${hasProgress ? '' : 'main'}" id="btnNew">${hasProgress ? '重新開始' : '踏入雪夜中庭'}</button>
     <button id="btnEasy">${save.easyMode ? '輕鬆模式：開 ♥×8' : '標準模式 ♥×5'}</button>
    </div>
    <div class="foot">僅使用學院既有術法：星葉微擊 · 瞬移 · 引光術　｜　支援鍵盤、滑鼠與手機觸控</div>
   </div>
  `;
  $('pickBoy').onclick = () => { ensureAudio(); SFX.click(); save.gender = 'boy'; persist(); showTitle(); };
  $('pickGirl').onclick = () => { ensureAudio(); SFX.click(); save.gender = 'girl'; persist(); showTitle(); };
  $('btnEasy').onclick = () => { ensureAudio(); SFX.click(); save.easyMode = !save.easyMode; persist(); showTitle(); };
  if ($('btnContinue')) {
   $('btnContinue').onclick = () => {
    ensureAudio(); SFX.click();
    enterScene(save.sceneIdx, false);
   };
  }
  $('btnNew').onclick = () => {
   ensureAudio(); SFX.click();
   const keepGender = save.gender;
   const keepEasy = save.easyMode;
   save = defaultSave();
   save.gender = keepGender;
   save.easyMode = keepEasy;
   persist();
   enterScene(0, true);
  };
 }

 // ---- Scene Management ----
 function enterScene(idx, showOpening = false) {
  save.sceneIdx = clamp(idx, 0, DATA.scenes.length - 1);
  persist();
  const sc = currentScene();
  state.battle = null;
  state.pendingAction = null;
  state.player.x = state.player.tx = sc.spawn.x;
  state.player.y = state.player.ty = sc.spawn.y;
  state.player.face = 1;
  state.bes.x = state.bes.tx = sc.besSpot.x;
  state.bes.y = state.bes.ty = sc.besSpot.y;
  state.bes.face = 1;
  closeModal();
  battleHudEl.hidden = true;
  hudEl.hidden = false;
  labelsEl.hidden = false;
  state.mode = 'explore';
  refreshHud();

  if (showOpening && idx === 0 && !save.flags.openedIntro) {
   save.flags.openedIntro = true;
   persist();
   say([
    '冬假前夜的第一場雪，輕輕落滿星穹魔法學院的石砌中庭。',
    'Bes 把短腿縮進掃乾淨的石階乾處，抖了抖耳朵上的雪粒。',
    '伊諾｜喂——你總算來了！洛恩正把冷杉枝綁上拱門，但剛才雪堆裡好像有紅帽子在偷看！',
    '洛恩｜別喊那麼大聲，先過來看看花環吧。今晚有四盞冬夜燈要點亮。'
   ], () => refreshHud());
  } else if (idx === 1 && !save.flags.enteredHall) {
   save.flags.enteredHall = true;
   persist();
   say([
    '推開拱門，星光大廳兩側的壁爐劈啪燃燒，空氣裡飄著松木與舊紙頁的香氣。',
    'Bes 幾乎一進門就筆直走向左邊壁爐前的紅地毯，把自己團成一顆圓滾滾的灰白毛球。',
    '莉亞｜你來得正好。我把晴硯借我的舊曆書攤開了——我一直想知道，十二月二十五日這個日子究竟是怎麼訂下來的。'
   ], () => refreshHud());
  } else if (idx === 2 && !save.flags.enteredKitchen) {
   save.flags.enteredKitchen = true;
   persist();
   say([
    '暖爐廚房裡熱氣騰騰，大鍋裡翻滾著濃郁的蔬菜奶油湯。壁爐邊晾著一排五顏六色的毛線襪。',
    '柚婆｜哎喲，剛從雪地進來吧？先站到爐火旁烤烤手，湯馬上盛給你們！',
    'Bes 熟門熟路地趴到柚婆留好的暖石上，尾巴輕輕勾著一隻有點眼熟的舊毛線襪。'
   ], () => refreshHud());
  } else if (idx === 3 && !save.flags.enteredPier) {
   save.flags.enteredPier = true;
   persist();
   say([
    '夜空掛著淡綠與金黃交織的極光，對岸的星穹城堡倒映在冬湖上。',
    'Bes 拒絕踏上結霜的木板，穩穩窩在碼頭木棚的乾屋簷下，只露出一雙大眼睛盯著你。',
    '洛恩｜前頭那盞替晚歸船隻指引的守冬燈柱結霜了……而且，有東西把路擋住了。'
   ], () => refreshHud());
  }
 }

 function refreshHud() {
  const sc = currentScene();
  $('sceneTitle').textContent = sc.title;
  const lampDone = save.lamps[save.sceneIdx];
  let goalText = sc.goalBefore;
  if (lampDone) goalText = sc.goalAfter;
  else if (
   (sc.id === 'courtyard' && save.flags.talkedRon) ||
   (sc.id === 'hall' && save.flags.talkedLia) ||
   (sc.id === 'kitchen' && save.flags.talkedChef) ||
   (sc.id === 'pier' && save.flags.talkedPier)
  ) {
   goalText = sc.goalReady;
  }
  $('sceneGoal').textContent = goalText;
  $('codexCount').textContent = save.codex.length + '/4';
  $('muteBtn').textContent = muted ? '♫ 關' : '♫ 開';
  document.querySelectorAll('.lampDot').forEach((dot, i) => {
   dot.classList.toggle('lit', !!save.lamps[i]);
  });
  renderHotspots();
 }

 function renderHotspots() {
  labelsEl.innerHTML = '';
  if (state.mode !== 'explore') return;
  const sc = currentScene();
  for (const hs of sc.hotspots) {
   if (hs.showWhen) {
    const idx = Number(hs.showWhen.replace('lamp', ''));
    if (!save.lamps[idx]) continue;
   }
   const el = document.createElement('button');
   el.className = 'tag';
   el.textContent = hs.label;
   const isDone = hs.targetUntil && save.flags[hs.targetUntil];
   const isTarget =
    (hs.targetUntil && !save.flags[hs.targetUntil]) ||
    (hs.targetAfter && save.flags[hs.targetAfter] && !save.lamps[save.sceneIdx]) ||
    (hs.kind === 'exit');
   if (isDone) el.classList.add('done');
   else if (isTarget) el.classList.add('target');
   el.style.left = (hs.x / W * 100) + '%';
   el.style.top = ((hs.y - 36) / H * 100) + '%';
   el.onmouseenter = () => { state.hoveredHotspot = hs.id; };
   el.onmouseleave = () => { if (state.hoveredHotspot === hs.id) state.hoveredHotspot = null; };
   el.onclick = e => {
    e.stopPropagation();
    ensureAudio();
    SFX.click();
    walkToAndInteract(hs);
   };
   labelsEl.appendChild(el);
  }
 }

 function walkToAndInteract(hs) {
  const sc = currentScene();
  const tx = clamp(hs.x + (state.player.x < hs.x ? -34 : 34), sc.walkBounds.minX, sc.walkBounds.maxX);
  const ty = clamp(hs.y + 8, sc.walkBounds.minY, sc.walkBounds.maxY);
  state.player.tx = tx;
  state.player.ty = ty;
  state.pendingAction = hs;
 }

 // ---- Scene Interactions (Implicit Christmas Origin Storytelling) ----
 function runHotspot(hs) {
  const id = hs.id;
  if (id === 'bes') {
   SFX.purr();
   state.bes.heartT = 1.6;
   const sc = currentScene();
   const lines = [
    sc.besSpot.dryNote,
    '你蹲下來輕輕搔了搔 Bes 的下巴。牠發出一陣低沉的呼嚕聲，慢吞吞把尾巴搭上你的鞋尖。'
   ];
   if (sc.id === 'kitchen') {
    lines.push('Bes 護著那隻偷藏了好久的舊毛線襪，看起來完全不打算現在還你。');
   }
   say(lines);
   return;
  }

  // ---- Scene 1: Courtyard (Saturnalia / Yule / Evergreen) ----
  if (id === 'wreath') {
   save.flags.seenWreath = true;
   persist();
   say([
    '拱門上掛著剛編好的冷杉與紅果冬青花環，還帶著森林的松脂清香。',
    '花環旁夾著一張晴硯工整的小字條：「在『聖誕節』出現以前，古羅馬人在十二月過農神節（Saturnalia），互相送蠟燭和小禮；北歐人在白晝最短的冬至過耶魯節（Yule），點燃粗木柴、把冬天仍綠著的冷杉帶進屋裡。」',
    '字條底下用細筆補了一句：「那是人類對寒冬說的一句話——太陽還會回來的。」'
   ], () => refreshHud());
   return;
  }
  if (id === 'ron') {
   save.flags.talkedRon = true;
   persist();
   say([
    '洛恩｜我從北林邊撿了風吹落的冷杉枝。冬天大多數葉子都掉光了，只有常青樹還留著一點綠。',
    '我｜所以大家才會把常青樹搬進家裡、掛上燈嗎？',
    '洛恩｜嗯。古時候北歐的耶魯節和羅馬的農神節，都在冬至前後點燈掛常青枝。後來過聖誕節的人，把這份『熬過最長黑夜』的習俗也留了下來。',
    '洛恩｜中庭那棵冷杉還差最後幾束枝條和燈火——等會兒一起去掛上吧。'
   ], () => refreshHud());
   return;
  }
  if (id === 'ino') {
   save.flags.talkedIno = true;
   persist();
   say([
    '伊諾｜聽說古羅馬過農神節的時候，連平常最嚴肅的大人都會和大家同桌吃點心、互送蠟燭。真希望學院每天都這樣。',
    '伊諾｜對了，剛才我瞄到雪堆後面有幾頂紅色的歪帽子在晃——八成是迎新晚宴偷餐包那群小搗蛋鬼！',
    '伊諾｜要是牠們敢來搶常青枝，記得用「星葉微擊」點牠們，紅圈亮起來就先閃開或「瞬移」！'
   ], () => refreshHud());
   return;
  }
  if (id === 'tree') {
   if (save.lamps[0]) {
    say(['中庭的冷杉樹亮著溫柔的暖金燈火，積雪在燈下閃閃發光。'], null, [
     { label: '重玩「霜影小搗蛋鬼」戰鬥', action: () => startBattle('imps') },
     { label: '繼續探索', main: true }
    ]);
    return;
   }
   say([
    '你剛把最後一束常青枝舉高，雪堆忽然「噗噗」炸開！',
    '三隻戴著紅歪帽的小搗蛋鬼一溜煙竄出來，抱起裝著常青枝與蠟燭的小籃子就往中庭亂跑！',
    '洛恩｜牠們把常青枝和蠟燭都搶走了！',
    '伊諾｜別急，別急！Bes 你先待在乾石階上別踩雪！我們把常青枝拿回來——點敵人施放「星葉微擊」，看到地上的紅圈就走開或「瞬移」！'
   ], () => startBattle('imps'));
   return;
  }
  if (id === 'toHall') {
   enterScene(1);
   return;
  }

  // ---- Scene 2: Hall (Dec 25 / Sol Invictus / Star of Bethlehem) ----
  if (id === 'almanac') {
   save.flags.seenAlmanac = true;
   persist();
   say([
    '桌上攤著一本泛黃的舊曆書抄本，十二月二十五日那一格被莉亞用鉛筆輕輕圈了起來。',
    '頁邊註記著：「西元 336 年羅馬年曆首次記下 12 月 25 日紀念耶穌誕生。古書並未寫明耶穌確切的出生月日，這一天恰好接在冬至與古羅馬『無敵太陽神節（Sol Invictus）』之後。」',
    '另一行小字寫道：「Christ\'s Mass（基督的彌撒）後來慢慢唸成了 Christmas——人們把伯利恆之星與新生的光，疊進了一年最冷的夜裡。」'
   ], () => refreshHud());
   return;
  }
  if (id === 'lia') {
   save.flags.talkedLia = true;
   persist();
   say([
    '莉亞｜我翻了三遍年表才敢確認——原來十二月二十五日並不是古籍裡查到的生日數字，而是西元四世紀時，大家選在冬至後的『太陽回歸之日』一起紀念耶穌誕生。',
    '莉亞｜原本慶祝太陽回來的日子、指引旅人的伯利恆之星，還有『光進到長夜裡』的祝願，全都在這一天合在一起了。',
    '莉亞｜對了，星辰儀底座好像結了一層薄霜，等會兒我們用「引光術」把燈引上去，看看能不能讓它重新轉動？'
   ], () => refreshHud());
   return;
  }
  if (id === 'inoHall') {
   save.flags.talkedInoHall = true;
   persist();
   say([
    '伊諾坐在長椅邊，輕輕轉著那只稍微走音的小琴盒，流出一段緩慢溫柔的旋律。',
    '伊諾｜聽起來有點像《平安夜》吧？晴硯說那首歌最初是十九世紀奧地利一間小教堂在管風琴壞掉那晚，拿吉他臨時寫出來的。',
    '伊諾｜樂器不完美、日子也不是精準算出來的——好像反而更像大家一起過節的樣子。'
   ], () => refreshHud());
   return;
  }
  if (id === 'orrery') {
   if (save.lamps[1]) {
    say(['星辰儀緩緩旋轉，穹頂灑下溫暖的伯利恆星光。'], null, [
     { label: '重玩「失控舊儀仗盔甲」戰鬥', action: () => startBattle('armors') },
     { label: '繼續探索', main: true }
    ]);
    return;
   }
   say([
    '你剛向星辰儀伸出手，底座發出一聲低沉的齒輪摩擦聲。',
    '兩副原本靜立在柱旁的古舊儀仗盔甲喀啦啦踏下石階，盾面浮出一層冰藍色的寒霧！',
    '莉亞｜糟了！冬夜寒氣讓舊守衛機制誤以為有人要搬走星曆架！',
    '莉亞｜它們盾上有寒霧護盾——如果直接用「星葉微擊」被彈開，試著先按「引光術」（2 或 E）把暖光照上去破盾！'
   ], () => startBattle('armors'));
   return;
  }
  if (id === 'toKitchen') {
   enterScene(2);
   return;
  }

  // ---- Scene 3: Kitchen (St. Nicholas / Stockings / Cozy Breather) ----
  if (id === 'stocking') {
   save.flags.seenStocking = true;
   persist();
   say([
    '壁爐邊掛著一排洗乾淨的厚毛線襪，散發著淡淡的橘皮與肉桂暖香。',
    '柚婆在襪口塞了幾顆金黃的小橘子——她說這習俗源自西元四世紀小亞細亞米拉城的主教「聖尼古拉（Saint Nicholas）」。',
    '相傳他得知貧苦人家籌不出女兒的嫁妝，便趁夜把裝金幣的小布袋從窗戶或煙囪投進屋裡，正好落進晾在壁爐邊烘乾的長襪裡！'
   ], () => refreshHud());
   return;
  }
  if (id === 'chef') {
   save.flags.talkedChef = true;
   persist();
   say([
    '柚婆｜來來來，每人一碗奶油蔬菜湯！沒喊餓的也多添半杓！',
    '我｜柚婆，為什麼壁爐邊的襪子裡要放橘子呀？',
    '柚婆｜哈哈，那是學以前米拉城那位聖尼古拉主教嘛！他趁夜把金幣偷偷丟進人家烘在壁爐邊的長襪裡，不留名字就走。後來大家沒金幣，就改放圓滾滾、像金幣一樣的橘子和小糖果。',
    '柚婆｜荷蘭人喊他 Sinterklaas，傳到遠方唸著唸著就成了 Santa Claus——也就是現在穿著紅白袍、駕馴鹿雪橇的聖誕老人啦！'
   ], () => refreshHud());
   return;
  }
  if (id === 'friendsKitchen') {
   save.flags.talkedKitchenFriends = true;
   persist();
   say([
    '莉亞捧著熱湯暖手：「原來『聖誕老人』不是一開始就穿紅白大衣的。從四世紀匿名送金幣的聖尼古拉，到十九世紀寫進詩裡的馴鹿雪橇，再到近代插畫定型，竟然經過了一千多年。」',
    '洛恩｜我倒覺得最重要的一直沒變——不問回報，悄悄替需要的人留一份暖意。',
    '柚婆｜說得好！桌上擺了空白的冬夜祝福小卡，寫完一張就出發去碼頭吧，最後一盞守冬燈還等著點呢！'
   ], () => refreshHud());
   return;
  }
  if (id === 'cardTable') {
   openBlessingCard();
   return;
  }
  if (id === 'toPier') {
   enterScene(3);
   return;
  }

  // ---- Scene 4: Pier (Final Boss + Lighting the 4th Lamp + Ending) ----
  if (id === 'pierTeam') {
   save.flags.talkedPier = true;
   persist();
   say([
    '伊諾｜風好冷！對岸城堡的燈都在閃，只有我們這頭的守冬號誌燈被霜封死了。',
    '莉亞｜一旦這盞燈熄著，夜裡回港的船就看不清靠岸位置。而且前面那尊「霜鐘守衛」把燈柱圍起來了。',
    '洛恩｜別慌，我們一起。Bes 在乾屋簷下看著呢——點選前方的守冬燈柱，準備好就上！'
   ], () => refreshHud());
   return;
  }
  if (id === 'beacon') {
   if (save.lamps[3]) {
    say(['碼頭的守冬燈火與兩側星燈溫暖明亮，照出一條通往湖心的金色水路。'], null, [
     { label: '重玩最終戰「霜鐘守衛」', action: () => startBattle('warden') },
     { label: '留下冬夜紀念合影', main: true, action: () => showEnding() }
    ]);
    return;
   }
   say([
    '你舉起法杖靠近結霜的燈柱，湖面捲起一陣刺骨白霧！',
    '一尊披著深藍斗篷、高舉長劍的「霜鐘守衛」踏步現身，身旁兩隻結霜的發條鳥拍動翅膀！',
    '伊諾｜牠把碼頭當成需要封鎖的禁區了！先閃開紅色的劍氣預警，用「星葉微擊」逼退牠！',
    '莉亞｜記住！如果牠舉起寒霜結界把左右兩盞碼頭燈吹熄，就快對熄滅的燈柱施放「引光術」——燈一亮起來，寒霜就會散開！'
   ], () => startBattle('warden'));
   return;
  }
  if (id === 'finalePhoto') {
   showEnding();
   return;
  }
 }

 function openBlessingCard() {
  state.mode = 'modal';
  modalEl.className = '';
  modalEl.innerHTML = `
   <div class="panel">
    <button class="panelClose" id="cardClose">×</button>
    <h2>冬夜祝福小卡</h2>
    <p class="fine">像聖尼古拉悄悄放進長襪的心意一樣，寫下你想送給誰的一句話吧（對象留白也可以，像《餘光之城》一樣不限誰收）。</p>
    <hr class="hr">
    <p><label>想留給誰（可留白）：<br><input id="inpTo" maxlength="16" placeholder="例如：家裡、朋友、晚歸的船員" value="${escapeHtml(save.blessingTo)}"></label></p>
    <p style="margin-top:.6em">選一句祝福（或直接送出）：</p>
    <div class="menuRow" id="presetMsgs">
     <button class="smallBtn" data-m="願今夜走在雪裡的人，都能看見一盞替自己留著的燈。">為雪夜行者留燈</button>
     <button class="smallBtn" data-m="黑夜再長，太陽和春天總會回來。冬夜平安。">冬至平安祝福</button>
     <button class="smallBtn" data-m="不用知道是誰放的，願你明天早晨在襪子裡發現好消息。">聖尼古拉的匿名心意</button>
    </div>
    <div class="notePreview" id="msgPreview">${escapeHtml(save.blessingText)}</div>
    <div class="menuRow" style="justify-content:flex-end;margin-top:.8em">
     <button class="main" id="cardSave">放進壁爐邊的毛線襪</button>
    </div>
   </div>
  `;
  $('cardClose').onclick = () => { SFX.click(); closeModal(); state.mode = 'explore'; refreshHud(); };
  let picked = save.blessingText;
  modalEl.querySelectorAll('#presetMsgs button').forEach(b => {
   b.onclick = () => {
    SFX.click();
    picked = b.dataset.m;
    $('msgPreview').textContent = picked;
   };
  });
  $('cardSave').onclick = () => {
   save.blessingTo = $('inpTo').value.trim();
   save.blessingText = picked;
   save.flags.wroteCard = true;
   lightLamp(2);
   unlockCodex('nicholas');
   persist();
   closeModal();
   say([
    `你把字條折好，輕輕塞進壁爐旁一隻暖呼呼的毛線襪裡${save.blessingTo ? `，紙角寫著給「${save.blessingTo}」` : ''}。`,
    '柚婆端來一碗剛盛好的熱湯。喝完後，全身的寒氣都散了，魔力與體力全都補滿！',
    '廚房壁爐的第三盞冬夜暖燈也點亮了。現在可以從右側門出發前往「極光冬湖碼頭」了！'
   ], () => refreshHud());
  };
 }

 // ---- Real-Time Pixel Action Combat System (3 Distinct Christmas Origin Battles) ----
 // Canon Spells ONLY: 星葉微擊 (0 MP), 瞬移 (1 MP), 引光術 (1 MP)
 function startBattle(kind) {
  closeModal();
  labelsEl.hidden = true;
  hudEl.hidden = true;
  battleHudEl.hidden = false;
  state.mode = 'battle';
  state.particles = [];

  const maxHp = save.easyMode ? 8 : 5;
  const b = {
   kind,
   t: 0,
   hp: maxHp,
   maxHp,
   mp: 6,
   maxMp: 6,
   inv: 0.6,
   x: 150,
   y: 294,
   tx: 150,
   ty: 294,
   face: 1,
   walk: 0,
   castT: 0,
   selectedSkill: 'leaf', // leaf | blink | ray
   cdLeaf: 0,
   cdBlink: 0,
   cdRay: 0,
   wave: 1,
   maxWaves: kind === 'warden' ? 3 : 2,
   enemies: [],
   shots: [],
   hazards: [],
   beams: [],
   afterimages: [],
   pops: [],
   lamps: [], // Used in warden phase 2
   banner: '',
   bannerUntil: 0,
   shieldHintShown: false,
   bossPhase: 1,
   bossBarrier: false,
   done: false
  };
  state.battle = b;

  if (kind === 'imps') {
   $('battleTitle').textContent = '霜影小搗蛋鬼';
   $('bossBarWrap').hidden = true;
   spawnImpWave(b, 1);
   setBattleBanner('點敵人或按空白鍵施放「星葉微擊」，走位／瞬移躲開雪球紅圈！', 5);
  } else if (kind === 'armors') {
   $('battleTitle').textContent = '失控的舊儀仗盔甲';
   $('bossBarWrap').hidden = true;
   spawnArmorWave(b, 1);
   setBattleBanner('先用「引光術」（2/E）融化寒霧護盾，再以「星葉微擊」擊退盔甲！', 5.5);
  } else if (kind === 'warden') {
   $('battleTitle').textContent = '極光碼頭｜霜鐘守衛';
   $('bossBarWrap').hidden = false;
   $('bossBarLabel').textContent = '霜鐘守衛（第一階段：破霧）';
   b.lamps = [
    { id: 'lampL', x: 170, y: 248, lit: true },
    { id: 'lampR', x: 470, y: 248, lit: true }
   ];
   spawnWardenBoss(b);
   setBattleBanner('躲開霜斬紅區並用「星葉微擊」削弱守衛；燈滅時用「引光術」重燃碼頭燈！', 5.5);
  }

  updateBattleHud();
 }

 function setBattleBanner(text, dur = 3.2) {
  if (!state.battle) return;
  state.battle.banner = text;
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
    type: 'imp',
    x: 420 + (i % 2) * 84,
    y: 256 + i * 26,
    homeX: 430 + (i % 2) * 70,
    homeY: 258 + i * 24,
    hp: 3,
    maxHp: 3,
    r: 22,
    face: -1,
    walk: Math.random() * 4,
    atkCd: (1.5 + i * 0.75) / spdMul,
    hitFlash: 0,
    stun: 0,
    shield: false
   });
  }
 }

 function spawnArmorWave(b, wave) {
  b.wave = wave;
  const spdMul = save.easyMode ? 0.72 : 1;
  if (wave === 1) {
   b.enemies.push({
    type: 'shield',
    x: 458, y: 286,
    hp: 5, maxHp: 5, r: 28, face: -1, walk: 0,
    atkCd: 2.2 / spdMul, windup: 0, dashT: 0, dashDx: 0, dashDy: 0,
    hitFlash: 0, stun: 0, shield: true, shieldRegen: 0
   });
  } else {
   b.enemies.push(
    {
     type: 'shield',
     x: 426, y: 266,
     hp: 4, maxHp: 4, r: 27, face: -1, walk: 0,
     atkCd: 2.3 / spdMul, windup: 0, dashT: 0, dashDx: 0, dashDy: 0,
     hitFlash: 0, stun: 0, shield: true, shieldRegen: 0
    },
    {
     type: 'lance',
     x: 504, y: 306,
     hp: 4, maxHp: 4, r: 26, face: -1, walk: 1,
     atkCd: 1.8 / spdMul, windup: 0, dashT: 0, dashDx: 0, dashDy: 0,
     hitFlash: 0, stun: 0, shield: false, shieldRegen: 0
    }
   );
  }
 }

 function spawnWardenBoss(b) {
  const spdMul = save.easyMode ? 0.72 : 1;
  b.enemies.push({
   type: 'warden',
   boss: true,
   x: 472, y: 288,
   hp: 18, maxHp: 18, r: 34, face: -1, walk: 0,
   atkCd: 1.9 / spdMul, windup: 0, atkKind: 'slash',
   hitFlash: 0, stun: 0, shield: false
  });
  spawnFrostBirds(b, 1);
 }

 function spawnFrostBirds(b, count) {
  const spdMul = save.easyMode ? 0.72 : 1;
  for (let i = 0; i < count; i++) {
   b.enemies.push({
    type: 'bird',
    x: 520 - i * 44,
    y: 244 + i * 32,
    hp: 2, maxHp: 2, r: 19, face: -1, walk: i * 1.3,
    atkCd: (2.2 + i * 0.9) / spdMul,
    hitFlash: 0, stun: 0, shield: false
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
   // Auto-aim nearest living enemy
   const alive = b.enemies.filter(e => e.hp > 0);
   if (!alive.length) return;
   alive.sort((a, c) => dist(b.x, b.y, a.x, a.y) - dist(b.x, b.y, c.x, c.y));
   tx = alive[0].x;
   ty = alive[0].y - 16;
  }
  const dx = tx - b.x;
  const dy = ty - (b.y - 18);
  const len = Math.max(1, Math.hypot(dx, dy));
  b.face = dx >= 0 ? 1 : -1;
  b.castT = 0.22;
  b.cdLeaf = 0.42;
  b.shots.push({
   x: b.x + b.face * 12,
   y: b.y - 18,
   vx: (dx / len) * 320,
   vy: (dy / len) * 320,
   life: 1.5,
   rot: 0
  });
  SFX.leaf();
 }

 function castBlink(tx, ty) {
  const b = state.battle;
  if (!b || b.done) return;
  if (b.cdBlink > 0) {
   addBattlePop(b.x, b.y - 44, '瞬移冷卻中', '#b6dcff');
   return;
  }
  if (b.mp < 1) {
   addBattlePop(b.x, b.y - 44, '魔力不足', '#b6dcff');
   return;
  }
  const sc = currentScene();
  if (tx == null) {
   // Directional blink from WASD or away from nearest hazard/enemy
   let mx = (state.keys.ArrowRight || state.keys.KeyD ? 1 : 0) - (state.keys.ArrowLeft || state.keys.KeyA ? 1 : 0);
   let my = (state.keys.ArrowDown || state.keys.KeyS ? 1 : 0) - (state.keys.ArrowUp || state.keys.KeyW ? 1 : 0);
   if (!mx && !my) {
    const threat = b.hazards[0] || b.enemies.find(e => e.hp > 0);
    if (threat) {
     mx = b.x - threat.x;
     my = b.y - threat.y;
    } else mx = -b.face;
   }
   const l = Math.max(1, Math.hypot(mx, my));
   tx = b.x + (mx / l) * 125;
   ty = b.y + (my / l) * 70;
  }
  const dx = tx - b.x, dy = ty - b.y;
  const d = Math.hypot(dx, dy);
  const maxD = 145;
  const nx = clamp(d > maxD ? b.x + (dx / d) * maxD : tx, sc.walkBounds.minX, sc.walkBounds.maxX);
  const ny = clamp(d > maxD ? b.y + (dy / d) * maxD : ty, sc.walkBounds.minY, sc.walkBounds.maxY);

  for (let i = 0; i < 6; i++) {
   const f = i / 6;
   b.afterimages.push({
    x: b.x + (nx - b.x) * f,
    y: b.y + (ny - b.y) * f,
    face: nx >= b.x ? 1 : -1,
    t: 0, dur: 0.42 + i * 0.04
   });
  }
  b.x = b.tx = nx;
  b.y = b.ty = ny;
  b.mp = Math.max(0, b.mp - 1);
  b.cdBlink = 1.5;
  b.inv = Math.max(b.inv, 0.45);
  b.selectedSkill = 'leaf';
  spawnBurst(nx, ny - 16, '#84ecff', 10);
  SFX.blink();
 }

 function castRay(clickX, clickY) {
  const b = state.battle;
  if (!b || b.done) return;
  if (b.cdRay > 0) {
   addBattlePop(b.x, b.y - 44, '引光冷卻中', '#ffe79e');
   return;
  }
  if (b.mp < 1) {
   addBattlePop(b.x, b.y - 44, '魔力不足', '#ffe79e');
   return;
  }

  // Priority target selection: 1) clicked/nearest unlit pier lamp, 2) clicked/nearest shielded enemy, 3) nearest enemy
  let target = null;
  let targetKind = 'enemy';

  const unlitLamps = b.lamps.filter(lp => !lp.lit);
  if (unlitLamps.length) {
   if (clickX != null) {
    unlitLamps.sort((a, c) => dist(clickX, clickY, a.x, a.y) - dist(clickX, clickY, c.x, c.y));
   } else {
    unlitLamps.sort((a, c) => dist(b.x, b.y, a.x, a.y) - dist(b.x, b.y, c.x, c.y));
   }
   target = unlitLamps[0];
   targetKind = 'lamp';
  } else {
   const shielded = b.enemies.filter(e => e.hp > 0 && e.shield);
   const pool = shielded.length ? shielded : b.enemies.filter(e => e.hp > 0);
   if (!pool.length) return;
   if (clickX != null) {
    pool.sort((a, c) => dist(clickX, clickY, a.x, a.y - 16) - dist(clickX, clickY, c.x, c.y - 16));
   } else {
    pool.sort((a, c) => dist(b.x, b.y, a.x, a.y) - dist(b.x, b.y, c.x, c.y));
   }
   target = pool[0];
  }

  b.mp = Math.max(0, b.mp - 1);
  b.cdRay = 1.1;
  b.castT = 0.34;
  b.face = target.x >= b.x ? 1 : -1;
  b.selectedSkill = 'leaf';
  b.beams.push({
   x1: b.x + b.face * 10,
   y1: b.y - 24,
   x2: target.x,
   y2: targetKind === 'lamp' ? target.y - 18 : target.y - 22,
   t: 0, dur: 0.55
  });
  SFX.ray();

  if (targetKind === 'lamp') {
   target.lit = true;
   spawnBurst(target.x, target.y - 18, '#ffe07a', 16);
   addBattlePop(target.x, target.y - 42, '✦ 碼頭燈點亮！', '#ffe68c');
   const allLit = b.lamps.every(lp => lp.lit);
   if (allLit && b.bossBarrier) {
    const boss = b.enemies.find(e => e.boss && e.hp > 0);
    if (boss) {
     b.bossBarrier = false;
     boss.shield = false;
     boss.stun = 4.2;
     boss.hitFlash = 0.4;
     b.beams.push(
      { x1: b.lamps[0].x, y1: b.lamps[0].y - 20, x2: boss.x, y2: boss.y - 24, t: 0, dur: 0.85 },
      { x1: b.lamps[1].x, y1: b.lamps[1].y - 20, x2: boss.x, y2: boss.y - 24, t: 0, dur: 0.85 }
     );
     state.flashAlpha = 0.38;
     state.flashCol = '#ffe99a';
     state.screenShake = 0.25;
     SFX.breakShield();
     addBattlePop(boss.x, boss.y - 54, '寒霜結界瓦解！', '#ffe994');
     setBattleBanner('雙燈齊亮，寒霜結界碎裂！快趁現在用「星葉微擊」攻擊守衛！', 4.2);
     $('bossBarLabel').textContent = '霜鐘守衛（破防！快攻擊）';
    }
   } else {
    setBattleBanner('亮起一盞了！快用「引光術」點亮另一盞熄滅的燈柱！', 3.4);
   }
  } else {
   if (target.shield) {
    target.shield = false;
    target.stun = 3.6;
    target.hitFlash = 0.35;
    target.shieldRegen = 7.5;
    spawnBurst(target.x, target.y - 20, '#ffe68a', 16);
    SFX.breakShield();
    addBattlePop(target.x, target.y - 48, '✦ 破除寒霧盾！', '#ffe98f');
    setBattleBanner('莉亞｜漂亮！寒霧盾融化了，快用「星葉微擊」追擊！', 3);
   } else {
    // Gentle light damage + brief stagger even on unshielded targets
    damageEnemy(b, target, 1, '#ffe694', '引光 -1');
    target.stun = Math.max(target.stun, 1.1);
   }
  }
 }

 function damageEnemy(b, e, dmg, col = '#a9ffbf', label = null) {
  e.hp = Math.max(0, e.hp - dmg);
  e.hitFlash = 0.22;
  spawnBurst(e.x, e.y - 18, col, 9);
  addBattlePop(e.x, e.y - 38, label || ('-' + dmg), col);
  SFX.hit();

  // Boss phase transitions
  if (e.boss && e.hp > 0) {
   if (b.bossPhase === 1 && e.hp <= 10) {
    b.bossPhase = 2;
    b.bossBarrier = true;
    e.shield = true;
    e.windup = 0;
    b.hazards = [];
    b.lamps.forEach(lp => { lp.lit = false; });
    state.screenShake = 0.28;
    state.flashAlpha = 0.3;
    state.flashCol = '#9ee8ff';
    $('bossBarLabel').textContent = '霜鐘守衛（第二階段：寒霜結界）';
    setBattleBanner('兩盞碼頭燈被吹熄了！用「引光術」（2/E 或點燈柱）重燃雙燈破除結界！', 6);
   } else if (b.bossPhase === 2 && !b.bossBarrier && e.hp <= 5) {
    b.bossPhase = 3;
    spawnFrostBirds(b, 1);
    $('bossBarLabel').textContent = '霜鐘守衛（最終階段：冬夜收尾）';
    setBattleBanner('伊諾｜守衛快停下來了！避開環狀霜波，再來幾記星葉微擊！', 4.5);
   }
  }

  if (e.hp <= 0) {
   spawnBurst(e.x, e.y - 20, '#ffe394', 18);
   checkBattleProgress(b);
  }
 }

 function damagePlayer(b, msg) {
  if (b.inv > 0 || b.done) return;
  b.hp = Math.max(0, b.hp - 1);
  b.inv = 1.25;
  state.screenShake = 0.24;
  state.flashAlpha = 0.26;
  state.flashCol = '#ff7b8e';
  SFX.hurt();
  addBattlePop(b.x, b.y - 44, '-1 ♥', '#ff8e9e');
  if (msg) setBattleBanner(msg, 2.8);
  if (b.hp <= 0) {
   b.done = true;
   showBattleRetry(b.kind);
  }
 }

 function checkBattleProgress(b) {
  const remaining = b.enemies.filter(e => e.hp > 0);
  if (b.kind === 'imps') {
   if (!remaining.length) {
    if (b.wave === 1) {
     setBattleBanner('奪回第一批常青枝！最後幾隻小搗蛋鬼跑出來了！', 3.4);
     spawnImpWave(b, 2);
    } else {
     winBattle(b);
    }
   }
  } else if (b.kind === 'armors') {
   if (!remaining.length) {
    if (b.wave === 1) {
     setBattleBanner('第一副盔甲停下了！盾衛與長槍衛一起步出紅地毯！', 3.6);
     spawnArmorWave(b, 2);
    } else {
     winBattle(b);
    }
   }
  } else if (b.kind === 'warden') {
   const boss = b.enemies.find(e => e.boss);
   if (boss && boss.hp <= 0) {
    b.enemies.forEach(e => { e.hp = 0; });
    winBattle(b);
   }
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
  $('retryEasy').onclick = () => {
   SFX.click();
   save.easyMode = true;
   persist();
   startBattle(kind);
  };
  $('retryBack').onclick = () => {
   SFX.click();
   state.battle = null;
   closeModal();
   hudEl.hidden = false;
   labelsEl.hidden = false;
   state.mode = 'explore';
   refreshHud();
  };
 }

 function winBattle(b) {
  b.done = true;
  SFX.win();
  state.flashAlpha = 0.42;
  state.flashCol = '#ffe9a8';

  setTimeout(() => {
   const kind = b.kind;
   state.battle = null;
   battleHudEl.hidden = true;
   hudEl.hidden = false;
   labelsEl.hidden = false;

   if (kind === 'imps') {
    lightLamp(0);
    unlockCodex('evergreen');
    say([
     '歪帽小搗蛋鬼丟下滿懷的冷杉枝與小蠟燭，一溜煙鑽回雪堆不見了！',
     '你和洛恩把常青枝掛上中庭冷杉樹，伊諾順手點亮了枝頭的星燈——暖金色的光灑滿雪夜中庭。',
     '洛恩｜常青枝亮起來了。不管是古老的農神節、耶魯節，還是今天的聖誕夜，人們把綠色和光帶進最冷的季節，都是在約定春天會回來。',
     'Bes 滿意地搖了搖尾巴。右邊通往「星光大廳」的拱門敞開了！'
    ], () => refreshHud());
   } else if (kind === 'armors') {
    lightLamp(1);
    unlockCodex('dec25');
    say([
     '隨著暖金星光流過大廳，兩副儀仗盔甲緩緩收劍行禮，安靜退回石柱旁。',
     '星辰儀重新轉動，一束明亮的星光自穹頂投下，映在舊曆書「十二月二十五日」那一頁上。',
     '莉亞｜原來如此……即使古人沒記下精確生日，西元四世紀大家還是選在冬至後的這一天，把『歸來的太陽』和『伯利恆之星』化作彼此守望的記號。',
     '伊諾｜走吧，聞到香味了嗎？柚婆在右邊的「暖爐廚房」煮好熱湯等我們了！'
    ], () => refreshHud());
   } else if (kind === 'warden') {
    lightLamp(3);
    unlockCodex('fourlamps');
    save.cleared = true;
    persist();
    say([
     '溫暖的金光沿著碼頭兩側星燈匯聚到守冬燈柱上！霜鐘守衛手中的寒霜徹底融解，向湖面點了點頭，化作一陣安靜飄散的雪光。',
     '碼頭盡頭的第四盞燈轟然點亮，倒映在極光下的冬湖上，替所有晚歸的船照出清晰航道。',
     '洛恩｜常青枝、十二月二十五日的星光、壁爐長襪裡的匿名心意，還有今晚這盞留給晚歸者的燈……',
     '伊諾｜原來聖誕節的起源不是某一個人的規定，是好幾個時代的人，在最冷的夜裡一起留給彼此的光啊。',
     'Bes 慢吞吞從乾屋簷下走出來，把那隻暖呼呼的舊毛線襪推到你的鞋邊，靠著你坐下。'
    ], () => {
     refreshHud();
     showEnding();
    });
   }
  }, 650);
 }

 // ---- Battle Update Loop ----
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
  b.mp = Math.min(b.maxMp, b.mp + dt * 0.9);

  if (b.t > b.bannerUntil) $('battleBanner').style.opacity = '0.86';

  // Player movement (WASD/Arrows override click-target)
  const kx = (state.keys.ArrowRight || state.keys.KeyD ? 1 : 0) - (state.keys.ArrowLeft || state.keys.KeyA ? 1 : 0);
  const ky = (state.keys.ArrowDown || state.keys.KeyS ? 1 : 0) - (state.keys.ArrowUp || state.keys.KeyW ? 1 : 0);
  const pSpd = 148;
  if (kx || ky) {
   const l = Math.hypot(kx, ky);
   b.x = clamp(b.x + (kx / l) * pSpd * dt, sc.walkBounds.minX, sc.walkBounds.maxX);
   b.y = clamp(b.y + (ky / l) * (pSpd * 0.72) * dt, sc.walkBounds.minY, sc.walkBounds.maxY);
   b.tx = b.x;
   b.ty = b.y;
   if (kx) b.face = kx > 0 ? 1 : -1;
   b.walk += dt * 7;
  } else {
   const dx = b.tx - b.x, dy = b.ty - b.y;
   const d = Math.hypot(dx, dy);
   if (d > 4) {
    const step = Math.min(d, pSpd * dt);
    b.x = clamp(b.x + (dx / d) * step, sc.walkBounds.minX, sc.walkBounds.maxX);
    b.y = clamp(b.y + (dy / d) * step, sc.walkBounds.minY, sc.walkBounds.maxY);
    if (Math.abs(dx) > 2) b.face = dx > 0 ? 1 : -1;
    b.walk += dt * 7;
   } else {
    b.walk = 0;
   }
  }

  // Update Shots (星葉微擊)
  for (let i = b.shots.length - 1; i >= 0; i--) {
   const s = b.shots[i];
   s.x += s.vx * dt;
   s.y += s.vy * dt;
   s.life -= dt;
   s.rot += dt * 14;
   let hit = false;
   for (const e of b.enemies) {
    if (e.hp <= 0) continue;
    if (dist(s.x, s.y, e.x, e.y - 18) < e.r + 10) {
     hit = true;
     if (e.shield) {
      SFX.clink();
      spawnBurst(s.x, s.y, '#9be8ff', 6);
      addBattlePop(e.x, e.y - 44, '寒霧盾彈開！', '#9ee8ff');
      if (e.boss && b.bossBarrier) {
       setBattleBanner('結界擋住了星葉！先對熄滅的碼頭燈柱施放「引光術」（2/E）！', 4);
      } else if (!b.shieldHintShown) {
       b.shieldHintShown = true;
       setBattleBanner('莉亞｜盾面太冷會彈開星葉！先按「引光術」（2/E 或點右下金燈）照暖破盾！', 4.5);
      }
     } else {
      const dmg = e.stun > 0 ? 2 : 1;
      damageEnemy(b, e, dmg, e.stun > 0 ? '#ffe988' : '#a8ffbf', e.stun > 0 ? '破防 -2!' : '-1');
     }
     break;
    }
   }
   if (hit || s.life <= 0 || s.x < -20 || s.x > W + 20 || s.y < -20 || s.y > H + 20) {
    b.shots.splice(i, 1);
   }
  }

  // Update Enemies
  for (const e of b.enemies) {
   if (e.hp <= 0) continue;
   e.hitFlash = Math.max(0, e.hitFlash - dt);
   e.walk += dt * 4.5;
   if (e.stun > 0) {
    e.stun = Math.max(0, e.stun - dt);
    continue;
   }

   if (e.type === 'imp') {
    // Scuttles playfully and lobs telegraphed snowballs
    const targetX = clamp(e.homeX + Math.sin(b.t * 1.4 + e.homeY) * 58, 220, 585);
    const targetY = clamp(e.homeY + Math.cos(b.t * 1.8 + e.homeX) * 26, 250, 326);
    const dx = targetX - e.x, dy = targetY - e.y;
    e.x += dx * dt * 1.8 * spdMul;
    e.y += dy * dt * 1.8 * spdMul;
    e.face = b.x >= e.x ? 1 : -1;
    e.atkCd -= dt;
    if (e.atkCd <= 0) {
     e.atkCd = (2.1 + Math.random() * 0.9) / spdMul;
     b.hazards.push({
      kind: 'snowball',
      sx: e.x, sy: e.y - 20,
      x: clamp(b.x + (Math.random() - 0.5) * 32, 60, 580),
      y: clamp(b.y + (Math.random() - 0.5) * 18, 252, 330),
      r: 28,
      t: 0,
      dur: 1.05 / spdMul,
      triggered: false
     });
    }
   } else if (e.type === 'shield' || e.type === 'lance') {
    if (e.shieldRegen > 0) {
     e.shieldRegen -= dt;
     if (e.shieldRegen <= 0 && e.type === 'shield') {
      e.shield = true;
      addBattlePop(e.x, e.y - 44, '寒霧護盾重聚', '#9de8ff');
     }
    }
    if (e.dashT > 0) {
     e.dashT -= dt;
     e.x = clamp(e.x + e.dashDx * dt, sc.walkBounds.minX, sc.walkBounds.maxX);
     e.y = clamp(e.y + e.dashDy * dt, sc.walkBounds.minY, sc.walkBounds.maxY);
     if (dist(e.x, e.y, b.x, b.y) < e.r + 14) {
      damagePlayer(b, '莉亞｜紅光路線出現時，往上下走開或按「瞬移」閃避！');
     }
    } else if (e.windup > 0) {
     e.windup -= dt;
     if (e.windup <= 0) {
      e.dashT = 0.42;
      SFX.click();
     }
    } else {
     const dx = b.x - e.x, dy = b.y - e.y;
     const d = Math.max(1, Math.hypot(dx, dy));
     e.face = dx >= 0 ? 1 : -1;
     if (d > 110) {
      e.x += (dx / d) * 36 * spdMul * dt;
      e.y += (dy / d) * 26 * spdMul * dt;
     }
     e.atkCd -= dt;
     if (e.atkCd <= 0) {
      e.atkCd = (e.type === 'lance' ? 2.5 : 3.1) / spdMul;
      e.windup = 0.85 / spdMul;
      const spd = (e.type === 'lance' ? 290 : 210) * spdMul;
      e.dashDx = (dx / d) * spd;
      e.dashDy = (dy / d) * (spd * 0.55);
      b.hazards.push({
       kind: 'line',
       x1: e.x, y1: e.y,
       x2: clamp(e.x + e.dashDx * 0.44, 52, 588),
       y2: clamp(e.y + e.dashDy * 0.44, 240, 334),
       t: 0, dur: e.windup,
       triggered: false
      });
     }
    }
   } else if (e.type === 'bird') {
    const orbitX = clamp(b.x + Math.cos(b.t * 1.9 + e.walk) * 115, 70, 575);
    const orbitY = clamp(252 + Math.sin(b.t * 2.3) * 32, 236, 314);
    e.x += (orbitX - e.x) * dt * 2.1 * spdMul;
    e.y += (orbitY - e.y) * dt * 2.1 * spdMul;
    e.face = b.x >= e.x ? 1 : -1;
    e.atkCd -= dt;
    if (e.atkCd <= 0) {
     e.atkCd = 2.8 / spdMul;
     b.hazards.push({
      kind: 'snowball',
      sx: e.x, sy: e.y - 16,
      x: clamp(b.x, 60, 580),
      y: clamp(b.y, 256, 332),
      r: 25,
      t: 0,
      dur: 1.0 / spdMul,
      triggered: false
     });
    }
   } else if (e.type === 'warden') {
    const dx = b.x - e.x, dy = b.y - e.y;
    const d = Math.max(1, Math.hypot(dx, dy));
    e.face = dx >= 0 ? 1 : -1;
    const anchorX = b.bossBarrier ? 320 : clamp(b.x + (b.x < 320 ? 130 : -130), 110, 530);
    const anchorY = 286;
    e.x += (anchorX - e.x) * dt * 0.85 * spdMul;
    e.y += (anchorY - e.y) * dt * 0.85 * spdMul;

    e.atkCd -= dt;
    if (e.atkCd <= 0) {
     if (b.bossPhase === 3 && Math.random() < 0.55) {
      e.atkCd = 2.6 / spdMul;
      b.hazards.push({
       kind: 'ring',
       x: e.x, y: e.y,
       r: 20, maxR: 155,
       t: 0, dur: 1.45 / spdMul,
       triggered: false
      });
     } else {
      e.atkCd = (b.bossBarrier ? 2.5 : 2.1) / spdMul;
      // Dual telegraphed frost bursts
      const count = b.bossPhase >= 2 ? 2 : 1;
      for (let k = 0; k < count; k++) {
       b.hazards.push({
        kind: 'snowball',
        sx: e.x, sy: e.y - 30,
        x: clamp(b.x + (k ? (Math.random() - 0.5) * 95 : 0), 62, 578),
        y: clamp(b.y + (k ? (Math.random() - 0.5) * 38 : 0), 258, 332),
        r: 33,
        t: 0,
        dur: 1.15 / spdMul,
        triggered: false
       });
      }
     }
    }
   }
  }

  // Update Hazards
  for (let i = b.hazards.length - 1; i >= 0; i--) {
   const hz = b.hazards[i];
   hz.t += dt;
   if (hz.kind === 'snowball' && hz.t >= hz.dur && !hz.triggered) {
    hz.triggered = true;
    spawnBurst(hz.x, hz.y, '#c4f0ff', 10);
    if (dist(b.x, b.y, hz.x, hz.y) < hz.r) {
     damagePlayer(b, '伊諾｜小心紅圈！提早走開或按「瞬移」就能閃過！');
    }
   } else if (hz.kind === 'ring') {
    const p = hz.t / hz.dur;
    const curR = 24 + (hz.maxR - 24) * p;
    const dd = dist(b.x, b.y, hz.x, hz.y);
    if (p > 0.22 && Math.abs(dd - curR) < 13) {
     damagePlayer(b, '洛恩｜霜波擴開時，朝中心或外側按「瞬移」穿過去！');
    }
   }
   if (hz.t >= hz.dur + 0.16) b.hazards.splice(i, 1);
  }

  // Update Beams & Afterimages & Pops
  for (let i = b.beams.length - 1; i >= 0; i--) {
   b.beams[i].t += dt;
   if (b.beams[i].t >= b.beams[i].dur) b.beams.splice(i, 1);
  }
  for (let i = b.afterimages.length - 1; i >= 0; i--) {
   b.afterimages[i].t += dt;
   if (b.afterimages[i].t >= b.afterimages[i].dur) b.afterimages.splice(i, 1);
  }
  for (let i = b.pops.length - 1; i >= 0; i--) {
   b.pops[i].t += dt;
   if (b.pops[i].t >= b.pops[i].dur) b.pops.splice(i, 1);
  }

  updateBattleHud();
 }

 function updateBattleHud() {
  const b = state.battle;
  if (!b) return;
  $('battleHp').textContent = '♥'.repeat(b.hp) + '♡'.repeat(Math.max(0, b.maxHp - b.hp));
  $('battleMp').textContent = '✦ ' + Math.floor(b.mp);
  if (b.kind === 'warden') {
   const boss = b.enemies.find(e => e.boss);
   const pct = boss ? clamp((boss.hp / boss.maxHp) * 100, 0, 100) : 0;
   $('bossBarFill').style.width = pct + '%';
   const litCnt = b.lamps.filter(l => l.lit).length;
   $('battleProg').textContent = b.bossBarrier ? `點亮碼頭燈 ${litCnt}/2` : `階段 ${b.bossPhase}/3`;
  } else {
   const alive = b.enemies.filter(e => e.hp > 0).length;
   $('battleProg').textContent = `波次 ${b.wave}/${b.maxWaves} · 剩 ${alive}`;
  }

  const updateBtn = (id, key, cd) => {
   const el = $(id);
   el.classList.toggle('selected', b.selectedSkill === key);
   el.classList.toggle('cooling', cd > 0);
   $('cd_' + key).textContent = cd > 0.05 ? cd.toFixed(1) : '';
  };
  updateBtn('sk_leaf', 'leaf', b.cdLeaf);
  updateBtn('sk_blink', 'blink', b.cdBlink);
  updateBtn('sk_ray', 'ray', b.cdRay);
 }

 // ---- Codex / Menu / Ending Modals ----
 function openCodex() {
  if (state.mode === 'battle') return;
  state.mode = 'modal';
  modalEl.className = '';
  modalEl.innerHTML = `
   <div class="panel">
    <button class="panelClose" id="cxClose">×</button>
    <h2>冬夜起源手札（${save.codex.length}/4）</h2>
    <p class="fine">隨著四盞冬夜燈火點亮，聖誕節跨越千年的起源故事會一一收錄在這裡。</p>
    <div class="codexGrid">
     ${DATA.codex.map(entry => {
      const unlocked = save.codex.includes(entry.id);
      return `
       <div class="codexCard ${unlocked ? '' : 'locked'}">
        <span class="era">${unlocked ? entry.era : '尚未點亮對應燈火'}</span>
        <h3>${unlocked ? entry.title : '？？？'}</h3>
        <p>${unlocked ? entry.summary : '繼續與同伴探索冬夜場景、點亮燈火後解鎖。'}</p>
       </div>
      `;
     }).join('')}
    </div>
   </div>
  `;
  $('cxClose').onclick = () => { SFX.click(); closeModal(); state.mode = 'explore'; refreshHud(); };
 }

 function openMenu() {
  const inBattle = !!state.battle;
  state.mode = 'modal';
  if (inBattle) battleHudEl.hidden = true;
  modalEl.className = '';
  modalEl.innerHTML = `
   <div class="panel" style="max-width:34em">
    <button class="panelClose" id="mnClose">×</button>
    <h2>${inBattle ? '戰鬥暫停' : '冬夜選單'}</h2>
    <div class="menuRow">
     <button class="main" id="mnResume">${inBattle ? '繼續戰鬥' : '繼續探索'}</button>
     ${inBattle ? `<button id="mnRetryBattle">重試本場戰鬥</button>` : ''}
     <button id="mnEasy">${save.easyMode ? '輕鬆模式：開（♥×8）' : '輕鬆模式：關（♥×5）'}</button>
     <button id="mnMute">${muted ? '音效：已靜音' : '音效：開啟中'}</button>
    </div>
    <hr class="hr">
    <h3>快速前往場景／重玩戰鬥</h3>
    <div class="menuRow">
     ${DATA.scenes.map((sc, i) => `<button class="smallBtn" data-sc="${i}">${sc.title}</button>`).join('')}
    </div>
    <div class="menuRow">
     <button class="smallBtn" data-bt="imps">戰鬥① 霜影小搗蛋鬼</button>
     <button class="smallBtn" data-bt="armors">戰鬥② 失控舊儀仗盔甲</button>
     <button class="smallBtn" data-bt="warden">戰鬥③ 霜鐘守衛</button>
    </div>
    <hr class="hr">
    <div class="menuRow">
     <button class="smallBtn" id="mnTitle">回標題畫面</button>
     <button class="smallBtn" id="mnReset">清除存檔重玩</button>
    </div>
   </div>
  `;
  const resumeFn = () => {
   SFX.click();
   closeModal();
   if (inBattle) {
    battleHudEl.hidden = false;
    state.mode = 'battle';
   } else {
    state.mode = 'explore';
    refreshHud();
   }
  };
  $('mnClose').onclick = resumeFn;
  $('mnResume').onclick = resumeFn;
  if ($('mnRetryBattle')) {
   $('mnRetryBattle').onclick = () => { SFX.click(); startBattle(state.battle.kind); };
  }
  $('mnEasy').onclick = () => {
   SFX.click();
   save.easyMode = !save.easyMode;
   persist();
   if (state.battle) {
    state.battle.maxHp = save.easyMode ? 8 : 5;
    state.battle.hp = Math.min(state.battle.maxHp, state.battle.hp + (save.easyMode ? 3 : 0));
   }
   openMenu();
  };
  $('mnMute').onclick = () => {
   muted = !muted;
   if (!muted) ensureAudio();
   openMenu();
  };
  modalEl.querySelectorAll('[data-sc]').forEach(btn => {
   btn.onclick = () => { SFX.click(); enterScene(Number(btn.dataset.sc), false); };
  });
  modalEl.querySelectorAll('[data-bt]').forEach(btn => {
   btn.onclick = () => {
    SFX.click();
    const k = btn.dataset.bt;
    save.sceneIdx = k === 'imps' ? 0 : k === 'armors' ? 1 : 3;
    persist();
    startBattle(k);
   };
  });
  $('mnTitle').onclick = () => { SFX.click(); showTitle(); };
  $('mnReset').onclick = () => {
   SFX.click();
   localStorage.removeItem(SAVE_KEY);
   save = defaultSave();
   showTitle();
  };
 }

 function showEnding() {
  state.mode = 'ending';
  hudEl.hidden = true;
  labelsEl.hidden = true;
  battleHudEl.hidden = true;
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
     <strong>你留在壁爐毛線襪裡的祝福${save.blessingTo ? `（給 ${escapeHtml(save.blessingTo)}）` : ''}：</strong><br>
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
    <div class="menuRow" style="justify-content:flex-end;margin-top:.85em">
     <button id="endExplore">繼續在碼頭散步</button>
     <button id="endMenu">選擇戰鬥重玩</button>
     <button class="main" id="endTitle">回標題畫面</button>
    </div>
   </div>
  `;
  $('endExplore').onclick = () => { SFX.click(); closeModal(); hudEl.hidden = false; labelsEl.hidden = false; state.mode = 'explore'; refreshHud(); };
  $('endMenu').onclick = () => { SFX.click(); openMenu(); };
  $('endTitle').onclick = () => { SFX.click(); showTitle(); };
 }

 // ---- Pixel-Art Canvas Rendering ----
 const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

 function bayerGlow(x, y, r, col = '#ffb848', alpha = 0.2, step = 3) {
  x = round(x); y = round(y); r = round(r);
  ctx.save();
  ctx.fillStyle = col;
  for (let dy = -r; dy <= r; dy += step) {
   for (let dx = -r; dx <= r; dx += step) {
    const d = Math.hypot(dx, dy) / r;
    if (d >= 1) continue;
    const k = (1 - d) * (1 - d);
    const b = (BAYER4[((y + dy) & 3) * 4 + ((x + dx) & 3)] + 0.5) / 16;
    if (k > b * 0.85) {
     ctx.globalAlpha = alpha * (k > 0.55 ? 1.15 : 0.72);
     ctx.fillRect(x + dx, y + dy, step, step);
    }
   }
  }
  ctx.restore();
 }

 function softPool(x, y, rx, ry, col, alpha = 0.16) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
  g.addColorStop(0, col);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.translate(round(x), round(y));
  ctx.scale(1, ry / rx);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, PI * 2);
  ctx.fill();
  ctx.restore();
 }

 function shadow(x, y, rx = 12, ry = 4) {
  ctx.save();
  ctx.fillStyle = '#070b1d70';
  ctx.beginPath();
  ctx.ellipse(round(x), round(y), rx, ry, 0, 0, PI * 2);
  ctx.fill();
  ctx.restore();
 }

 function pixelStar(x, y, k = 2, col = '#ffebba') {
  x = round(x); y = round(y);
  ctx.fillStyle = col;
  ctx.fillRect(x - k, y, k * 2 + 1, 1);
  ctx.fillRect(x, y - k, 1, k * 2 + 1);
  ctx.fillStyle = '#fff';
  ctx.fillRect(x, y, 1, 1);
 }

 function drawSceneBackground() {
  const sc = currentScene();
  ctx.imageSmoothingEnabled = false;

  if (sc.bg.atlas) {
   const im = imgs[sc.bg.atlas];
   if (im && im.naturalWidth) {
    const qw = im.naturalWidth / 2, qh = im.naturalHeight / 2;
    ctx.drawImage(im, sc.bg.qx * qw, sc.bg.qy * qh, qw, qh, 0, 0, W, H);
   } else {
    ctx.fillStyle = '#152342';
    ctx.fillRect(0, 0, W, H);
   }
  } else if (sc.bg.image) {
   const im = imgs[sc.bg.image];
   if (im && im.naturalWidth) ctx.drawImage(im, 0, 0, W, H);
   else {
    ctx.fillStyle = '#16223e';
    ctx.fillRect(0, 0, W, H);
   }
  }

  const t = state.time;
  // Scene-specific Christmas pixel atmosphere
  if (sc.id === 'courtyard') {
   // Warm archway glow + lit pine fairy lights once Lamp 0 is lit
   softPool(565, 195, 76, 68, '#ffbe58', 0.16 + Math.sin(t * 3) * 0.02);
   if (save.lamps[0]) {
    const lights = [
     [454, 180], [442, 200], [464, 204], [435, 222], [456, 226], [472, 222],
     [510, 196], [498, 214], [520, 216]
    ];
    for (let i = 0; i < lights.length; i++) {
     const [lx, ly] = lights[i];
     const pulse = 0.65 + 0.35 * Math.sin(t * 4.2 + i * 1.1);
     softPool(lx, ly, 15, 15, i % 2 ? '#ffe07a' : '#ff9860', 0.22 * pulse);
     pixelStar(lx, ly, i === 0 ? 3 : 2, i % 2 ? '#fff4be' : '#ffd57a');
    }
    pixelStar(454, 166, 4, '#fff4b8');
    softPool(454, 166, 28, 28, '#ffe07a', 0.24);
   }
  } else if (sc.id === 'hall') {
   // Crackling twin fireplaces
   const p = Math.sin(t * 6.5) * 0.03;
   softPool(42, 225, 62, 48, '#ff9c42', 0.24 + p);
   softPool(598, 225, 62, 48, '#ff9c42', 0.24 - p);
   // Floating candle sparkles
   for (let i = 0; i < 10; i++) {
    const cx = 110 + i * 48;
    const cy = 62 + Math.sin(t * 1.8 + i) * 6 + (i % 2) * 14;
    pixelStar(cx, cy, 1, '#ffeaad');
    softPool(cx, cy, 12, 12, '#ffd06e', 0.13);
   }
   // Bethlehem starlight ray once Lamp 1 is lit
   if (save.lamps[1]) {
    softPool(320, 126, 95, 95, '#ffe58c', 0.26 + Math.sin(t * 2.5) * 0.04);
    pixelStar(320, 92, 6, '#fff8d4');
    bayerGlow(320, 128, 52, '#ffe07d', 0.2, 3);
   }
  } else if (sc.id === 'kitchen') {
   // Hearth glow + hanging pixel Christmas stockings!
   const p = Math.sin(t * 5.8) * 0.03;
   softPool(320, 210, 92, 66, '#ff9f46', 0.25 + p);
   drawPixelStockings(296, 108);
   // Rising soup steam
   for (let i = 0; i < 6; i++) {
    const sy = 198 - ((t * 14 + i * 9) % 34);
    const sx = 320 + Math.sin(t * 2 + i) * 7;
    ctx.fillStyle = 'rgba(255,244,220,0.22)';
    ctx.fillRect(round(sx), round(sy), 3, 3);
   }
  } else if (sc.id === 'pier') {
   // Shimmering aurora accents
   const ap = 0.08 + 0.04 * Math.sin(t * 1.4);
   softPool(260, 68, 150, 42, '#6effc8', ap);
   softPool(420, 82, 130, 38, '#7cd8ff', ap);

   // Pier lamps (either battle interactive lamps or final lit state)
   const battleLamps = state.battle && state.battle.kind === 'warden' ? state.battle.lamps : null;
   const lampList = battleLamps || [
    { x: 170, y: 248, lit: save.lamps[3] },
    { x: 470, y: 248, lit: save.lamps[3] }
   ];
   for (const lp of lampList) {
    drawPierLamp(lp.x, lp.y, lp.lit, 1, !!battleLamps);
   }
   // Main pier beacon at right
   drawPierLamp(522, 244, save.lamps[3], 1.25, false);
  }
 }

 function drawPixelStockings(x, y) {
  const colors = ['#c93b42', '#2f7a57', '#d49a3a'];
  for (let i = 0; i < 3; i++) {
   const sx = x + i * 16;
   const sway = Math.round(Math.sin(state.time * 1.8 + i) * 0.6);
   ctx.fillStyle = '#fff5dc';
   ctx.fillRect(sx, y, 8, 3);
   ctx.fillStyle = colors[i];
   ctx.fillRect(sx + 1, y + 3, 6, 9);
   ctx.fillRect(sx + 1 + sway, y + 10, 9, 4);
   if (save.lamps[2] && i === 1) {
    // Glowing golden orange/card peeking out
    ctx.fillStyle = '#ffcb52';
    ctx.fillRect(sx + 2, y - 3, 4, 3);
    pixelStar(sx + 4, y - 5, 1, '#fff3b5');
   }
  }
 }

 function drawPierLamp(x, y, lit, sc = 1, interactive = false) {
  ctx.save();
  ctx.translate(round(x), round(y));
  ctx.scale(sc, sc);
  // Post
  ctx.fillStyle = '#1b243b';
  ctx.fillRect(-3, -44, 6, 44);
  ctx.fillStyle = '#53627f';
  ctx.fillRect(-2, -43, 2, 42);
  ctx.fillStyle = '#d4a65a';
  ctx.fillRect(-6, -46, 12, 3);
  ctx.fillRect(-5, -34, 10, 2);
  // Lantern glass
  ctx.fillStyle = lit ? '#ffea9c' : '#5e88b5';
  ctx.fillRect(-4, -43, 8, 9);
  if (lit) {
   ctx.fillStyle = '#fffdf0';
   ctx.fillRect(-2, -41, 4, 5);
  } else if (interactive && state.battle && state.battle.bossBarrier) {
   const pulse = 0.55 + 0.45 * Math.sin(state.time * 7);
   ctx.strokeStyle = `rgba(255,226,120,${pulse})`;
   ctx.lineWidth = 2;
   ctx.beginPath();
   ctx.arc(0, -39, 15 + pulse * 4, 0, PI * 2);
   ctx.stroke();
  }
  ctx.restore();
  if (lit) {
   softPool(x, y - 39 * sc, 42 * sc, 36 * sc, '#ffcf66', 0.28);
   bayerGlow(x, y - 39 * sc, 24 * sc, '#ffcf66', 0.22, 3);
   pixelStar(x, y - 39 * sc, 2, '#fff9d6');
  }
 }

 function drawPlayerSprite(x, y, face, walk, castT, alpha = 1) {
  const isGirl = save.gender === 'girl';
  const prefix = isGirl ? 'sp_girl_' : 'sp_boy_';
  const walkImg = imgs[prefix + 'e'];
  const idleImg = imgs[prefix + 'idle'];
  const castImg = imgs[prefix + 'cast'];

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = false;
  if (alpha >= 0.9) shadow(x, y + 1, 11, 3.5);
  ctx.translate(round(x), round(y));
  const flip = face < 0 ? -1 : 1;
  ctx.scale(flip * 0.95, 0.95);

  if (castT > 0 && castImg && castImg.naturalWidth) {
   ctx.drawImage(castImg, -32, -59, 64, 64);
   softPool(16, -34, 14, 14, '#9cf3ff', 0.32);
  } else if (walk > 0 && walkImg && walkImg.naturalWidth) {
   const frames = Math.max(1, Math.round(walkImg.naturalWidth / 64));
   const fi = Math.floor(walk * 1.4) % frames;
   ctx.drawImage(walkImg, fi * 64, 0, 64, 64, -32, -59, 64, 64);
  } else if (idleImg && idleImg.naturalWidth) {
   const breath = Math.sin(state.time * 2.6) > 0.35 ? -1 : 0;
   ctx.drawImage(idleImg, -32, -59 + breath, 64, 64);
  }
  ctx.restore();
 }

 function drawBes(x, y, face, walk) {
  const spWalk = imgs.sp_hd_bes_walk;
  const spIdle = imgs.sp_bes_idle;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  shadow(x, y + 1, 10, 3);
  ctx.translate(round(x), round(y));
  ctx.scale(face < 0 ? -1 : 1, 1);
  if (walk > 0 && spWalk && spWalk.naturalWidth) {
   const fw = spWalk.naturalWidth / 4, fh = spWalk.naturalHeight;
   const fi = Math.floor(walk * 2) % 4;
   ctx.drawImage(spWalk, fi * fw, 0, fw, fh, -22, -38, 44, 44);
  } else if (spIdle && spIdle.naturalWidth) {
   const breath = Math.sin(state.time * 2.4 + 1) > 0.3 ? -1 : 0;
   ctx.drawImage(spIdle, -24, -44 + breath, 48, 48);
  }
  ctx.restore();

  if (state.bes.heartT > 0) {
   const lift = (1.6 - state.bes.heartT) * 14;
   pixelStar(x, y - 34 - lift, 2, '#ffd4e5');
   ctx.fillStyle = '#ff98b6';
   ctx.font = 'bold 11px system-ui';
   ctx.textAlign = 'center';
   ctx.fillText('♥', round(x), round(y - 36 - lift));
  }
 }

 function drawNpc(npc) {
  const im = imgs['npc_' + npc.id];
  const breath = Math.sin(state.time * 2.3 + npc.x * 0.05) > 0.3 ? -1 : 0;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  shadow(npc.x, npc.y + 1, 11, 3.5);
  ctx.translate(round(npc.x), round(npc.y));
  // npc_lia naturally faces left, others face right/front
  const nat = npc.id === 'lia' ? -1 : 1;
  ctx.scale((npc.face * nat) * 0.96, 0.96);
  if (im && im.naturalWidth) {
   ctx.drawImage(im, -32, -59 + breath, 64, 64);
  }
  ctx.restore();
 }

 function drawEnemy(e) {
  let key = 'sp_imp_run';
  let nat = 1;
  let drawSize = 54;

  if (e.type === 'imp') {
   key = 'sp_imp_run'; nat = 1; drawSize = 48;
  } else if (e.type === 'shield') {
   key = e.dashT > 0 ? 'sp_armor_shield_dash' : 'sp_armor_shield_walk';
   nat = 1; drawSize = 68;
  } else if (e.type === 'lance') {
   key = (e.dashT > 0 || e.windup > 0) ? 'sp_armor_lance_attack' : 'sp_armor_lance_walk';
   nat = -1; drawSize = 70;
  } else if (e.type === 'bird') {
   key = 'sp_clock_bird'; nat = 1; drawSize = 46;
  } else if (e.type === 'warden') {
   key = (e.atkCd < 0.65 || e.windup > 0) ? 'sp_armor_warden_attack' : 'sp_armor_warden_walk';
   nat = -1; drawSize = 86;
  }

  const im = imgs[key];
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  shadow(e.x, e.y + 2, e.r * 0.72, 4.5);

  // Frost Shield Aura
  if (e.shield) {
   const pulse = 0.6 + 0.35 * Math.sin(state.time * 6);
   softPool(e.x, e.y - drawSize * 0.42, e.r + 14, e.r + 12, '#7ce8ff', 0.34 * pulse);
   ctx.strokeStyle = `rgba(148,238,255,${0.75 * pulse})`;
   ctx.lineWidth = 2;
   ctx.beginPath();
   ctx.arc(round(e.x), round(e.y - drawSize * 0.42), e.r + 6, 0, PI * 2);
   ctx.stroke();
  }

  ctx.translate(round(e.x), round(e.y));
  if (e.stun > 0) ctx.translate(Math.sin(state.time * 28) * 1.5, 0);
  const flip = (e.face < 0 ? -1 : 1) * nat;
  ctx.scale(flip, 1);
  if (e.hitFlash > 0) ctx.filter = 'brightness(2.2)';

  if (im && im.naturalWidth) {
   const fw = im.naturalWidth / 4, fh = im.naturalHeight;
   const fi = Math.floor(e.walk) % 4;
   ctx.drawImage(im, fi * fw, 0, fw, fh, -drawSize / 2, -drawSize + 6, drawSize, drawSize);
  }
  ctx.restore();

  // Enemy HP bar (for non-boss enemies)
  if (!e.boss) {
   const bw = 32, bx = round(e.x - bw / 2), by = round(e.y - drawSize + 2);
   ctx.fillStyle = '#091124cc';
   ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
   ctx.fillStyle = e.shield ? '#7ee4ff' : '#ff8c7a';
   ctx.fillRect(bx, by, round(bw * (e.hp / e.maxHp)), 3);
  }

  // Stun stars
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

  // Hazards (telegraphs rendered on ground first!)
  for (const hz of b.hazards) {
   const p = clamp(hz.t / hz.dur, 0, 1);
   if (hz.kind === 'snowball') {
    // Red telegraph circle
    ctx.save();
    ctx.fillStyle = `rgba(255,86,108,${0.14 + p * 0.24})`;
    ctx.strokeStyle = `rgba(255,134,148,${0.65 + p * 0.35})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(round(hz.x), round(hz.y), hz.r, hz.r * 0.44, 0, 0, PI * 2);
    ctx.fill();
    ctx.stroke();
    // Shrinking inner ring
    ctx.beginPath();
    ctx.ellipse(round(hz.x), round(hz.y), hz.r * p, hz.r * 0.44 * p, 0, 0, PI * 2);
    ctx.strokeStyle = '#ffd6dc';
    ctx.stroke();
    ctx.restore();

    // Arcing snowball in flight
    if (p < 1) {
     const bx = hz.sx + (hz.x - hz.sx) * p;
     const by = hz.sy + (hz.y - hz.sy) * p - Math.sin(p * PI) * 58;
     ctx.fillStyle = '#e8f8ff';
     ctx.fillRect(round(bx - 4), round(by - 4), 8, 8);
     ctx.fillStyle = '#ffffff';
     ctx.fillRect(round(bx - 2), round(by - 2), 4, 4);
    }
   } else if (hz.kind === 'line') {
    ctx.save();
    ctx.strokeStyle = `rgba(255,96,118,${0.32 + p * 0.55})`;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hz.x1, hz.y1);
    ctx.lineTo(hz.x2, hz.y2);
    ctx.stroke();
    ctx.strokeStyle = '#ffdce2';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
   } else if (hz.kind === 'ring') {
    const curR = 24 + (hz.maxR - 24) * p;
    ctx.save();
    ctx.strokeStyle = `rgba(130,228,255,${0.95 - p * 0.45})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(round(hz.x), round(hz.y), curR, curR * 0.45, 0, 0, PI * 2);
    ctx.stroke();
    ctx.restore();
   }
  }

  // Blink Afterimages
  for (const af of b.afterimages) {
   const a = Math.max(0, 0.48 * (1 - af.t / af.dur));
   drawPlayerSprite(af.x, af.y, af.face, 0, 0, a);
  }

  // Depth-sorted Bes + Player + Enemies
  const sc = currentScene();
  const drawables = [
   { y: sc.besSpot.y, fn: () => drawBes(sc.besSpot.x, sc.besSpot.y, 1, 0) },
   {
    y: b.y,
    fn: () => {
     const flicker = b.inv > 0 && Math.floor(b.t * 16) % 2 === 0 ? 0.45 : 1;
     drawPlayerSprite(b.x, b.y, b.face, b.walk, b.castT, flicker);
    }
   }
  ];
  for (const e of b.enemies) {
   if (e.hp > 0) drawables.push({ y: e.y, fn: () => drawEnemy(e) });
  }
  drawables.sort((a, c) => a.y - c.y);
  for (const d of drawables) d.fn();

  // Star-Leaf Shots (星葉微擊)
  for (const s of b.shots) {
   ctx.save();
   ctx.translate(round(s.x), round(s.y));
   ctx.rotate(s.rot);
   ctx.fillStyle = '#5ee8a0';
   ctx.fillRect(-5, -2, 10, 4);
   ctx.fillStyle = '#ffe994';
   ctx.fillRect(-2, -5, 4, 10);
   ctx.fillStyle = '#ffffff';
   ctx.fillRect(-1, -1, 2, 2);
   ctx.restore();
   softPool(s.x, s.y, 13, 13, '#8dffbf', 0.25);
  }

  // Golden Light Beams (引光術)
  for (const bm of b.beams) {
   const a = Math.max(0, 1 - bm.t / bm.dur);
   ctx.save();
   ctx.globalCompositeOperation = 'lighter';
   ctx.strokeStyle = `rgba(255,226,120,${a * 0.85})`;
   ctx.lineWidth = 10 * a + 2;
   ctx.lineCap = 'round';
   ctx.beginPath();
   ctx.moveTo(bm.x1, bm.y1);
   ctx.lineTo(bm.x2, bm.y2);
   ctx.stroke();
   ctx.strokeStyle = `rgba(255,252,226,${a})`;
   ctx.lineWidth = 3;
   ctx.stroke();
   ctx.restore();
   softPool(bm.x2, bm.y2, 34 * a + 8, 34 * a + 8, '#ffe68c', 0.4 * a);
  }

  // Floating combat numbers
  for (const pop of b.pops) {
   const p = pop.t / pop.dur;
   ctx.save();
   ctx.globalAlpha = Math.max(0, 1 - p);
   ctx.font = 'bold 12px "Noto Sans TC",system-ui,sans-serif';
   ctx.textAlign = 'center';
   ctx.fillStyle = '#070c1c';
   ctx.fillText(pop.text, round(pop.x) + 1, round(pop.y - p * 22) + 1);
   ctx.fillStyle = pop.col;
   ctx.fillText(pop.text, round(pop.x), round(pop.y - p * 22));
   ctx.restore();
  }
 }

 function drawExploreEntities() {
  const sc = currentScene();
  const drawables = [
   { y: state.bes.y, fn: () => drawBes(state.bes.x, state.bes.y, state.bes.face, state.bes.walk) },
   { y: state.player.y, fn: () => drawPlayerSprite(state.player.x, state.player.y, state.player.face, state.player.walk, state.player.castT) }
  ];
  for (const npc of sc.npcs) {
   drawables.push({ y: npc.y, fn: () => drawNpc(npc) });
  }
  drawables.sort((a, c) => a.y - c.y);
  for (const d of drawables) d.fn();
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
   pt.t += dt;
   pt.x += pt.vx * dt;
   pt.y += pt.vy * dt;
   pt.vy += 45 * dt;
   const a = Math.max(0, 1 - pt.t / pt.dur);
   ctx.globalAlpha = a;
   ctx.fillStyle = pt.col;
   ctx.fillRect(round(pt.x), round(pt.y), pt.r, pt.r);
   if (pt.t >= pt.dur) state.particles.splice(i, 1);
  }
  ctx.globalAlpha = 1;
 }

 // ---- Explore Update ----
 function updateExplore(dt) {
  const sc = currentScene();
  const p = state.player;
  const spd = 132;
  const kx = (state.keys.ArrowRight || state.keys.KeyD ? 1 : 0) - (state.keys.ArrowLeft || state.keys.KeyA ? 1 : 0);
  const ky = (state.keys.ArrowDown || state.keys.KeyS ? 1 : 0) - (state.keys.ArrowUp || state.keys.KeyW ? 1 : 0);

  if (kx || ky) {
   state.pendingAction = null;
   const l = Math.hypot(kx, ky);
   p.x = clamp(p.x + (kx / l) * spd * dt, sc.walkBounds.minX, sc.walkBounds.maxX);
   p.y = clamp(p.y + (ky / l) * (spd * 0.72) * dt, sc.walkBounds.minY, sc.walkBounds.maxY);
   p.tx = p.x;
   p.ty = p.y;
   if (kx) p.face = kx > 0 ? 1 : -1;
   p.walk += dt * 6.5;
  } else {
   const dx = p.tx - p.x, dy = p.ty - p.y;
   const d = Math.hypot(dx, dy);
   if (d > 4) {
    const step = Math.min(d, spd * dt);
    p.x = clamp(p.x + (dx / d) * step, sc.walkBounds.minX, sc.walkBounds.maxX);
    p.y = clamp(p.y + (dy / d) * step, sc.walkBounds.minY, sc.walkBounds.maxY);
    if (Math.abs(dx) > 2) p.face = dx > 0 ? 1 : -1;
    p.walk += dt * 6.5;
   } else {
    p.walk = 0;
    if (state.pendingAction) {
     const hs = state.pendingAction;
     state.pendingAction = null;
     p.face = hs.x >= p.x ? 1 : -1;
     runHotspot(hs);
    }
   }
  }

  // Bes stays comfortably on dry/warm spots (never scouts ahead!)
  state.bes.face = p.x >= state.bes.x ? 1 : -1;
  state.bes.heartT = Math.max(0, state.bes.heartT - dt);
 }

 // ---- Input Handling ----
 function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
   x: ((e.clientX - rect.left) / rect.width) * W,
   y: ((e.clientY - rect.top) / rect.height) * H
  };
 }

 canvas.addEventListener('pointerdown', e => {
  ensureAudio();
  const pos = canvasPos(e);

  if (state.mode === 'explore') {
   const sc = currentScene();
   state.pendingAction = null;
   state.player.tx = clamp(pos.x, sc.walkBounds.minX, sc.walkBounds.maxX);
   state.player.ty = clamp(pos.y, sc.walkBounds.minY, sc.walkBounds.maxY);
   spawnBurst(state.player.tx, state.player.ty, '#ffe7a6', 4);
   return;
  }

  if (state.mode === 'battle' && state.battle && !state.battle.done) {
   const b = state.battle;
   // Right click -> instant Blink
   if (e.button === 2) {
    castBlink(pos.x, pos.y);
    return;
   }
   if (b.selectedSkill === 'blink') {
    castBlink(pos.x, pos.y);
    return;
   }
   if (b.selectedSkill === 'ray') {
    castRay(pos.x, pos.y);
    return;
   }
   // Check if clicking an unlit pier lamp -> auto cast 引光術!
   for (const lp of b.lamps) {
    if (!lp.lit && dist(pos.x, pos.y, lp.x, lp.y - 26) < 34) {
     castRay(lp.x, lp.y);
     return;
    }
   }
   // Check if clicking an enemy -> cast 星葉微擊!
   for (const en of b.enemies) {
    if (en.hp > 0 && dist(pos.x, pos.y, en.x, en.y - 22) < en.r + 18) {
     castLeaf(en.x, en.y - 18);
     return;
    }
   }
   // Otherwise walk to floor position
   const sc = currentScene();
   b.tx = clamp(pos.x, sc.walkBounds.minX, sc.walkBounds.maxX);
   b.ty = clamp(pos.y, sc.walkBounds.minY, sc.walkBounds.maxY);
   spawnBurst(b.tx, b.ty, '#b5ebff', 4);
  }
 });

 canvas.addEventListener('contextmenu', e => e.preventDefault());

 window.addEventListener('keydown', e => {
  state.keys[e.code] = true;
  if (state.mode === 'talk' && (e.code === 'Space' || e.code === 'Enter')) {
   if (!state.talkChoices || state.talkQueue.length > 0) {
    e.preventDefault();
    SFX.click();
    renderNextLine();
   }
   return;
  }
  if (state.mode === 'battle' && state.battle && !state.battle.done) {
   if (e.code === 'Space') { e.preventDefault(); castLeaf(); }
   else if (e.code === 'Digit1' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') { e.preventDefault(); castBlink(); }
   else if (e.code === 'Digit2' || e.code === 'KeyE') { e.preventDefault(); castRay(); }
   else if (e.code === 'Escape') { openMenu(); }
  } else if (state.mode === 'explore' && e.code === 'Escape') {
   openMenu();
  }
 });

 window.addEventListener('keyup', e => {
  state.keys[e.code] = false;
 });

 // Top HUD buttons
 $('codexBtn').onclick = () => { ensureAudio(); SFX.click(); openCodex(); };
 $('menuBtn').onclick = () => { ensureAudio(); SFX.click(); openMenu(); };
 $('battlePause').onclick = () => { ensureAudio(); SFX.click(); openMenu(); };
 $('muteBtn').onclick = () => {
  muted = !muted;
  if (!muted) ensureAudio();
  refreshHud();
 };

 // Combat Skill Bar Buttons
 $('sk_leaf').onclick = () => {
  ensureAudio();
  if (!state.battle) return;
  state.battle.selectedSkill = 'leaf';
  castLeaf();
 };
 $('sk_blink').onclick = () => {
  ensureAudio();
  if (!state.battle) return;
  if (state.battle.selectedSkill === 'blink') castBlink();
  else {
   state.battle.selectedSkill = 'blink';
   setBattleBanner('點一下地面落點即可瞬移，或再按一次閃避！', 2.2);
  }
 };
 $('sk_ray').onclick = () => {
  ensureAudio();
  if (!state.battle) return;
  castRay();
 };

 // ---- Main Loop ----
 let lastTs = performance.now();
 function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  state.time += dt;
  tickBgm(dt);

  if (state.toastUntil && state.time > state.toastUntil) {
   toastEl.style.opacity = '0';
   state.toastUntil = 0;
  }
  state.screenShake = Math.max(0, state.screenShake - dt);
  state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.4);

  if (state.mode === 'explore') updateExplore(dt);
  else if (state.mode === 'battle') updateBattle(dt);

  ctx.save();
  if (state.screenShake > 0) {
   const mag = state.screenShake * 12;
   ctx.translate(round((Math.random() - 0.5) * mag), round((Math.random() - 0.5) * mag));
  }

  drawSceneBackground();
  if (state.battle) drawBattleEntities();
  else drawExploreEntities();
  drawSnowAndParticles(dt);

  // Subtle pixel vignette
  ctx.fillStyle = 'rgba(5,9,22,0.18)';
  ctx.fillRect(0, 0, W, 6);
  ctx.fillRect(0, H - 6, W, 6);

  if (state.flashAlpha > 0) {
   ctx.fillStyle = state.flashCol;
   ctx.globalAlpha = state.flashAlpha;
   ctx.fillRect(0, 0, W, H);
   ctx.globalAlpha = 1;
  }
  ctx.restore();

  requestAnimationFrame(frame);
 }

 // Boot
 showTitle();
 requestAnimationFrame(frame);
})();
