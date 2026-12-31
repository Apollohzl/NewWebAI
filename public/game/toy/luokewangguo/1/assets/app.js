(function () {
  'use strict';

  var IMG = {};
  try { IMG = JSON.parse(document.getElementById('imgData').textContent); } catch (e) { IMG = {}; }
  function img(k) { return IMG[k] || ''; }

  var SAVE_KEY = 'rocom_dex_save_v2';
  var LOCAL_KEY = 'rocom_dex_local_v2';
  var TOY = window.toy || null;
  var IS_SDK = !!(TOY && typeof TOY.getUserProfile === 'function');

  var ORDER = ['water', 'fire', 'grass', 'electric', 'ice', 'light'];
  var EMBLEM = {
    water: '<svg viewBox="0 0 48 48" width="100%" height="100%" fill="none"><path d="M24 5C15 18 11 24 11 31a13 13 0 0 0 26 0c0-7-4-13-13-26Z" fill="#e8f7ff" stroke="#3a95e0" stroke-width="3"/><path d="M18 31c0 4 2.6 6.4 6 7" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
    fire:  '<svg viewBox="0 0 48 48" width="100%" height="100%" fill="none"><path d="M25 5c3 8 12 11 12 21a13 13 0 0 1-26 0c0-6 3-10 7-13 0 5 2 7.5 4.5 7.5C21 15 22 9 25 5Z" fill="#ffd2ae" stroke="#ee7a44" stroke-width="3" stroke-linejoin="round"/><path d="M25 24c2 3 4 5 4 7.5a4 4 0 0 1-8 0c0-2.5 2-4.5 4-7.5Z" fill="#fff0b3"/></svg>',
    grass: '<svg viewBox="0 0 48 48" width="100%" height="100%" fill="none"><path d="M41 7C20 7 9 16 9 30c0 5 3 8 8 8 14 0 24-12 24-31Z" fill="#d8f5cc" stroke="#4cb876" stroke-width="3" stroke-linejoin="round"/><path d="M12 37C19 29 27 21 36 13" stroke="#4cb876" stroke-width="2.8" stroke-linecap="round"/></svg>',
    electric:'<svg viewBox="0 0 48 48" width="100%" height="100%" fill="none"><path d="M27 4 11 26h11l-2 18 17-23H25l2-17Z" fill="#fff0a8" stroke="#eab02e" stroke-width="3" stroke-linejoin="round"/></svg>',
    ice:   '<svg viewBox="0 0 48 48" width="100%" height="100%" fill="none" stroke="#5e9be0" stroke-width="2.8" stroke-linecap="round"><path d="M24 5v38M7 14.5l34 19M41 14.5l-34 19"/><path d="m20 9 4 4 4-4M20 39l4-4 4 4M10 20l-3 4 4 3M38 28l3-4-4-3M38 20l3 4-4 3M10 28l-3-4 4-3"/></svg>',
    light: '<svg viewBox="0 0 48 48" width="100%" height="100%" fill="none"><path d="m24 4 5.2 12.3L42 17.5l-10 8.6 3 12.9L24 32.7l-11 6.3 3-12.9-10-8.6 12.8-1.2L24 4Z" fill="#ffe3f0" stroke="#e57eb3" stroke-width="3" stroke-linejoin="round"/></svg>'
  };
  var ELEM = {
    water:    { name: '水', skill: '潮汐弹', bg: 'linear-gradient(145deg,#d4f1ff,#8fd3ff)', c1: '#bfe8ff', c2: '#5bb3f0' },
    fire:     { name: '火', skill: '暖焰星', bg: 'linear-gradient(145deg,#ffe0cf,#ffb28b)', c1: '#ffd8c2', c2: '#f5875c' },
    grass:    { name: '草', skill: '藤蔓圈', bg: 'linear-gradient(145deg,#d9f7d5,#91e0a4)', c1: '#d2f3ce', c2: '#62c98e' },
    electric: { name: '电', skill: '雷鸣珠', bg: 'linear-gradient(145deg,#fff3c4,#ffd570)', c1: '#fff0bb', c2: '#f4b740' },
    ice:      { name: '冰', skill: '霜晶术', bg: 'linear-gradient(145deg,#e2f2ff,#b3d4ff)', c1: '#dceeff', c2: '#88b7f0' },
    light:    { name: '光', skill: '晨曦光', bg: 'linear-gradient(145deg,#ffe0f0,#f6b2dc)', c1: '#ffe0f0', c2: '#e998ca' }
  };
  function beats(skill, cloud) {
    var i = ORDER.indexOf(cloud);
    return ORDER[(i - 1 + ORDER.length) % ORDER.length] === skill;
  }
  function counterOf(cloud) { return ORDER[(ORDER.indexOf(cloud) - 1 + ORDER.length) % ORDER.length]; }

  var RARITY = {
    N:   { name: '普通', color: '#5aa9e6', bg: '#eaf6ff', aura: 'rgba(90,169,230,.55)', score: 100, exp: 35, star: 18 },
    R:   { name: '稀有', color: '#25b98e', bg: '#e6fbf3', aura: 'rgba(45,205,155,.6)',  score: 260, exp: 75, star: 36 },
    SR:  { name: '史诗', color: '#9b63ee', bg: '#f3ebff', aura: 'rgba(160,100,245,.62)',score: 620, exp: 150,star: 70 },
    SSR: { name: '传说', color: '#f59b16', bg: '#fff4df', aura: 'rgba(255,180,60,.72)', score: 1800,exp: 360,star: 160}
  };

  /* 12 只官方图鉴：权重合计 100%，参考《洛克王国：世界》稀有度梯度与连续捕捉 1.8% 异色概率 */
  var DEX = [
    { id: 1,  name: '喵喵',     elem: 'grass',    rarity: 'N',   w: 15,   sp: 'sp3',  desc: '草系初始伙伴，爱晒太阳，摇着尾巴在草原上打转' },
    { id: 2,  name: '火花',     elem: 'fire',     rarity: 'N',   w: 15,   sp: 'sp4',  desc: '像一团迸发的小火花，坦诚炙热、勇敢无畏' },
    { id: 3,  name: '水蓝蓝',   elem: 'water',    rarity: 'N',   w: 15,   sp: 'sp5',  desc: '头顶红蝴蝶结的水系精灵，没事就吐个泡泡' },
    { id: 4,  name: '抱枕松鼠', elem: 'light',    rarity: 'N',   w: 15,   sp: 'sp6',  desc: '蓬松胡须软绵绵，最喜欢把云朵当成抱枕' },
    { id: 5,  name: '艾米',     elem: 'light',    rarity: 'R',   w: 6.25, sp: 'sp2',  desc: '蓝白双翼轻轻扇动，眼里盛着清晨的光' },
    { id: 6,  name: '鸭吉吉',   elem: 'fire',     rarity: 'R',   w: 6.25, sp: 'sp7',  desc: '圆圆大眼拽拽的，火羽一抖就火花四溅' },
    { id: 7,  name: '奇丽花',   elem: 'grass',    rarity: 'R',   w: 6.25, sp: 'sp9',  desc: '春日诞生的兔之精灵，耳囊里藏着浆果清香的甘露' },
    { id: 8,  name: '草头鸭',   elem: 'grass',    rarity: 'R',   w: 6.25, sp: 'sp11', desc: '顶着两片鲜嫩叶子的调皮鸭，总在池塘边晒太阳' },
    { id: 9,  name: '迪莫',     elem: 'light',    rarity: 'SR',  w: 3.33, sp: 'sp1',  desc: '关于勇气与梦想的精灵，心底藏着名为守护的光' },
    { id: 10, name: '星尘虫',   elem: 'water',    rarity: 'SR',  w: 3.33, sp: 'sp8',  desc: '只在连续捕捉的奇遇里现身，身披流动的星尘纹路' },
    { id: 11, name: '机械方方', elem: 'electric', rarity: 'SR',  w: 3.34, sp: 'sp10', desc: '方方正正的机械小家伙，齿轮里转着雷光' },
    { id: 12, name: '幻晶龙炎', elem: 'fire',     rarity: 'SSR', w: 2.5,  sp: 'dragon', desc: 'S6 赛季传说精灵，云彩棱镜球对它有着专属的邂逅光效' }
  ];
  var DEX_BY_ID = {};
  DEX.forEach(function (d) { DEX_BY_ID[d.id] = d; });

  var BALLS = [
    { id: 'normal', name: '普通咕噜球', cost: 0,   dot: 'linear-gradient(135deg,#e8f5ff,#74c2f5)', desc: '无限量，基准概率，稳妥捕捉' },
    { id: 'high',   name: '高级咕噜球', cost: 40,  dot: 'linear-gradient(135deg,#d9f3ff,#3b9df0)', desc: 'SR / SSR 权重 ×1.5，野外主力' },
    { id: 'king',   name: '国王咕噜球', cost: 100, dot: 'linear-gradient(135deg,#fff0c7,#f7ae46)', desc: '必定 R 以上，稀有度整体提升' },
    { id: 'prism',  name: '云彩棱镜球', cost: 180, dot: 'linear-gradient(135deg,#ffe1f4,#a77cf5)', desc: 'S6 限定：必出未收录图鉴 + 必炫彩' }
  ];

  var state, profile, localOnly = false, round = null, ready = false, lastScoreSent = 0;
  var fxParticles = [], fxRaf = 0, fxCanvas = null, fxCtx = null;

  /* ---------- 工具 ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._tm); t._tm = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function defaultState() {
    return { v: 2, d: {}, s: 0, e: 0, w: 60, t: 0, c: 0, b: 0, q: 0, h: 0, g: 0, r: 0, ct: Date.now(), sh: 0 };
  }
  function normState(o) {
    var s = defaultState();
    if (o && typeof o === 'object') {
      if (o.d && typeof o.d === 'object') {
        Object.keys(o.d).forEach(function (k) {
          var v = parseInt(o.d[k], 10);
          if (DEX_BY_ID[k] && v > 0) s.d[k] = Math.min(v, 9999);
        });
      }
      ['s', 'e', 'w', 't', 'c', 'b', 'q', 'h', 'g', 'r', 'sh'].forEach(function (k) {
        var v = Number(o[k]); if (isFinite(v) && v >= 0) s[k] = Math.floor(v);
      });
      if (o.ct) s.ct = Number(o.ct) || Date.now();
    }
    return s;
  }
  function collectedCount() { return Object.keys(state.d).length; }
  function trainerLevel() { return Math.min(60, Math.floor(Math.sqrt(state.e / 120)) + 1); }
  function levelExp() { var l = trainerLevel(); return l >= 60 ? 0 : (120 * l * l - state.e); }
  function levelExpNeed() { var l = trainerLevel(); return l >= 60 ? 1 : (120 * (l + 1) * (l + 1) - 120 * l * l); }
  function compressSave() { return JSON.stringify(state); }
  function saveLocal() { try { localStorage.setItem(LOCAL_KEY, compressSave()); } catch (e) {} }
  function loadLocal() { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null'); } catch (e) { return null; } }
  function saveCloud(silent) {
    if (!ready) return Promise.resolve();
    saveLocal();
    if (localOnly || !IS_SDK) return Promise.resolve();
    var payload = compressSave();
    if (payload.length > 1000) payload = JSON.stringify(normState(JSON.parse(payload)));
    return TOY.setCloudStorage({ rocom_save: payload }).catch(function (err) {
      if (!silent) toast('云存档同步稍后重试');
      return err;
    });
  }
  function submitScoreIfUp() {
    if (localOnly || !IS_SDK || !TOY.submitScore) return;
    if (state.s <= lastScoreSent) return;
    lastScoreSent = state.s;
    try { TOY.submitScore({ board: 1, score: state.s }).catch(function () {}); } catch (e) {}
  }

  /* ---------- 概率与抽卡 ---------- */
  function pickRarity(ballId) {
    var w = { N: 62, R: 25, SR: 10.5, SSR: 2.5 };
    var pitySR = state.q >= 24, pitySSR = state.h >= 70;
    if (ballId === 'high') { w.SR *= 1.5; w.SSR *= 1.5; }
    if (ballId === 'king') { w.N = 12; w.R = 42; w.SR = 32; w.SSR = 14; }
    if (pitySSR) { w.N = 0; w.R = 0; w.SR = 0; w.SSR = 100; }
    else if (pitySR) { w.N = 0; w.R = 0; w.SR = 70; w.SSR = 30; }
    var sum = w.N + w.R + w.SR + w.SSR, r = Math.random() * sum, acc = 0, out = 'N';
    ['N', 'R', 'SR', 'SSR'].forEach(function (k) { acc += w[k]; if (out === 'N' && r < acc) out = k; });
    return out;
  }
  function drawDex(ballId) {
    var unseen = DEX.filter(function (d) { return !state.d[d.id]; });
    if (ballId === 'prism' && unseen.length) {
      // 棱镜球优先给未收录，按稀有度加权
      var sorted = unseen.slice().sort(function (a, b) { return ['N','R','SR','SSR'].indexOf(b.rarity) - ['N','R','SR','SSR'].indexOf(a.rarity); });
      var pool = sorted.slice(0, Math.min(4, sorted.length));
      return pool[Math.floor(Math.random() * pool.length)];
    }
    var rarity = pickRarity(ballId);
    var pool = DEX.filter(function (d) { return d.rarity === rarity; });
    if (ballId === 'prism' && rarity !== 'SSR' && unseen.length) {
      var u = pool.filter(function (d) { return !state.d[d.id]; });
      if (u.length) pool = u;
    }
    return pool[Math.floor(Math.random() * pool.length)] || DEX[0];
  }
  function rollShiny(ballId) {
    if (ballId === 'prism') return true;
    if (state.r >= 79) return true; // 80 抽保底异色
    return Math.random() < 0.018;  // 官方连续捕捉异色综合概率 1.8%
  }

  /* ---------- 音效（轻柔 WebAudio，无外部文件） ---------- */
  var ac = null;
  function beep(freq, dur, type) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(freq * 1.35, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.09, t + .02);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + .02);
    } catch (e) {}
  }

  /* ---------- 粒子特效 ---------- */
  function initFx() {
    fxCanvas = $('fxCanvas');
    if (!fxCanvas) return;
    fxCtx = fxCanvas.getContext('2d');
    function resize() {
      var r = fxCanvas.getBoundingClientRect();
      fxCanvas.width = Math.max(1, Math.round(r.width * (window.devicePixelRatio || 1)));
      fxCanvas.height = Math.max(1, Math.round(r.height * (window.devicePixelRatio || 1)));
    }
    resize(); window.addEventListener('resize', resize);
    function loop() {
      var w = fxCanvas.width, h = fxCanvas.height;
      fxCtx.clearRect(0, 0, w, h);
      fxParticles = fxParticles.filter(function (p) { return p.life > 0; });
      fxParticles.forEach(function (p) {
        p.x += p.vx; p.y += p.vy; p.vy += .045; p.life--;
        fxCtx.globalAlpha = Math.max(0, p.life / p.max);
        fxCtx.fillStyle = p.color;
        fxCtx.beginPath(); fxCtx.arc(p.x * (w / 390), p.y * (h / 390), p.r * (w / 390), 0, Math.PI * 2); fxCtx.fill();
      });
      fxCtx.globalAlpha = 1;
      fxRaf = requestAnimationFrame(loop);
    }
    loop();
  }
  function burst(color, count) {
    for (var i = 0; i < (count || 26); i++) {
      var a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 5;
      fxParticles.push({
        x: 195, y: 180, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2,
        r: 2 + Math.random() * 4, life: 34 + Math.random() * 24, max: 58,
        color: color || ['#fff', '#ffe27a', '#8fd7ff', '#ffadd5'][i % 4]
      });
    }
  }

  /* ---------- 视图框架 ---------- */
  function showLogin() {
    $('appMain').hidden = true;
    $('loginView').hidden = false;
    $('loginStatus').textContent = '';
  }
  function showMain() {
    ready = true;
    $('loginView').hidden = true;
    $('appMain').hidden = false;
    renderTop();
    startRound();
  }
  function renderTop() {
    var av = $('userAvatar'), nm = $('userName'), lv = $('userLevel');
    if (profile && profile.avatar) { av.src = profile.avatar; av.hidden = false; }
    else { av.hidden = true; }
    nm.textContent = profile ? profile.nickname : '本地训练师';
    lv.textContent = 'Lv.' + trainerLevel();
    $('statScore').textContent = state.s;
    $('statDex').textContent = collectedCount() + '/' + DEX.length;
    $('statDraws').textContent = state.t;
    $('statStars').textContent = state.w;
    var pct = Math.min(100, Math.round(levelExp() / levelExpNeed() * 100));
    $('expBar').style.width = pct + '%';
    $('expText').textContent = '训练师 Lv.' + trainerLevel() + ' · 再获 ' + levelExp() + ' 经验升级';
  }
  function setStatus(text, tone) {
    var el = $('statusLine');
    el.textContent = text; el.className = 'status-line' + (tone ? ' ' + tone : '');
  }
  function sceneBg(n) {
    var keys = ['scene1', 'scene3', 'scene7', 'scene11'];
    return img(keys[(n || 0) % keys.length]) || img('sky');
  }

  /* ---------- 一轮奇遇 ---------- */
  function startRound() {
    var shields = Math.min(3, 1 + Math.floor(trainerLevel() / 8) + (state.c >= 4 ? 1 : 0));
    var clouds = [];
    for (var i = 0; i < shields; i++) {
      var e = ORDER[Math.floor(Math.random() * ORDER.length)];
      if (i > 0 && e === clouds[i - 1]) e = ORDER[(ORDER.indexOf(e) + 1) % ORDER.length];
      clouds.push(e);
    }
    round = { clouds: clouds, idx: 0, turns: 4, used: 0, scene: state.t % 4, phase: 'shield', hint: trainerLevel() <= 3 };
    $('scene').style.backgroundImage = 'url("' + sceneBg(round.scene) + '")';
    $('levelTag').textContent = '第 ' + (state.t + 1) + ' 次奇遇 · ' + (shields > 1 ? '多层云盾' : '初试云盾');
    $('levelTitle').textContent = '云中传来轻轻的呼吸声';
    $('sceneBadge').textContent = '云盾 ' + shields + ' 层 · 观察颜色与花纹';
    $('sceneTip').textContent = round.hint ? '提示已开启' : '记忆相克环';
    $('controls').innerHTML = '';
    $('sceneCenter').innerHTML = '';
    $('ballFly').className = 'ball-fly';
    $('spiritReveal').className = 'spirit-reveal';
    $('rarityAura').className = 'rarity-aura';
    renderTurns();
    renderCloud();
    renderSkills();
    setStatus('观察云朵颜色与花纹，选对它害怕的属性技能破除云盾。');
    renderTop();
  }
  function renderTurns() {
    var h = '';
    for (var i = 0; i < round.turns; i++) h += '<i class="' + (i < round.turns - round.used ? '' : 'off') + '"></i>';
    $('turnDots').innerHTML = h;
  }
  function renderCloud(statusText) {
    var e = ELEM[round.clouds[round.idx]];
    var pips = '';
    for (var i = 0; i < round.clouds.length; i++) {
      pips += '<span class="' + (i >= round.idx ? 'on' : '') + '">' + ELEM[round.clouds[i]].name + '盾</span>';
    }
    $('sceneCenter').innerHTML =
      '<div class="cloud-wrap" id="cloudWrap">' +
        '<div class="cloud-layers"></div>' +
        '<div class="cloud-orb" style="--c1:' + e.c1 + ';--c2:' + e.c2 + '">' +
          '<div class="cloud-motif">' + EMBLEM[round.clouds[round.idx]] + '</div>' +
        '</div>' +
        '<div class="shield-pips">' + pips + '</div>' +
      '</div>';
    if (statusText) $('sceneBadge').textContent = statusText;
  }
  function renderSkills() {
    var h = '<div class="skills">';
    ORDER.forEach(function (k) {
      var e = ELEM[k];
      h += '<button type="button" class="skill" data-skill="' + k + '" style="--bg:' + e.bg + '">' +
        '<span class="em">' + EMBLEM[k] + '</span><span class="nm">' + e.name + '系</span><span class="sk">' + e.skill + '</span></button>';
    });
    h += '</div>';
    if (round.hint) {
      h += '<div style="text-align:center;margin-top:10px"><button type="button" class="btn btn-soft" id="btnHint">给我一点提示</button></div>';
    }
    $('controls').innerHTML = h;
    $('controls').querySelectorAll('[data-skill]').forEach(function (b) {
      b.addEventListener('click', function () { useSkill(b.getAttribute('data-skill')); });
    });
    var hb = $('btnHint');
    if (hb) hb.addEventListener('click', function () {
      var need = counterOf(round.clouds[round.idx]);
      setStatus('相克环提示：' + ELEM[need].name + '系克' + ELEM[round.clouds[round.idx]].name + '系，选「' + ELEM[need].skill + '」试试！', 'good');
      beep(520, .12);
    });
  }
  function useSkill(skill) {
    if (round.phase !== 'shield') return;
    var target = round.clouds[round.idx];
    round.used++;
    renderTurns();
    var cw = $('cloudWrap');
    if (beats(skill, target)) {
      beep(660, .16); burst(ELEM[target].c2, 34);
      if (cw) cw.classList.add('hit');
      setTimeout(function () { if (cw) cw.classList.remove('hit'); }, 400);
      round.idx++;
      if (round.idx >= round.clouds.length) {
        setTimeout(enterCatch, 420);
      } else {
        renderCloud('云盾破开一层！还剩 ' + (round.clouds.length - round.idx) + ' 层');
        setStatus('漂亮！' + ELEM[skill].name + '系克制了' + ELEM[target].name + '系，继续破下一层。', 'good');
      }
    } else {
      beep(220, .18, 'triangle');
      if (cw) cw.classList.add('hit');
      setTimeout(function () { if (cw) cw.classList.remove('hit'); }, 400);
      if (round.used >= round.turns) {
        setTimeout(function () { showRetry('回合用完了', '本轮云盾未破开。相克顺序：水→火→草→电→冰→光→水，再试一次吧！'); }, 420);
      } else {
        setStatus('不太对哦～' + ELEM[skill].name + '系克不了' + ELEM[target].name + '系，还剩 ' + (round.turns - round.used) + ' 次机会。', 'bad');
      }
    }
  }
  function enterCatch() {
    round.phase = 'catch';
    $('levelTitle').textContent = '云盾碎了！选一颗咕噜球';
    $('sceneBadge').textContent = '奇遇已现身 · 投球捕捉';
    $('sceneTip').textContent = '可重复收录';
    $('sceneCenter').innerHTML = '';
    setStatus('云盾已破！选择咕噜球投掷，稀有度越高图鉴越珍贵，重复图鉴会转化为灵碎与经验。', 'good');
    var h = '<div class="balls">';
    BALLS.forEach(function (b) {
      var afford = state.w >= b.cost;
      h += '<button type="button" class="ball-opt" data-ball="' + b.id + '"' + (afford ? '' : ' disabled') + '>' +
        '<div class="top"><span class="dot" style="background:' + b.dot + '"></span><span class="bn">' + b.name + '</span>' +
        '<span class="cost">' + (b.cost ? '⭐' + b.cost : '无限') + '</span></div>' +
        '<div class="bd">' + b.desc + '</div></button>';
    });
    h += '</div>';
    $('controls').innerHTML = h;
    $('controls').querySelectorAll('[data-ball]').forEach(function (b) {
      b.addEventListener('click', function () { throwBall(b.getAttribute('data-ball')); });
    });
  }
  function throwBall(ballId) {
    if (round.phase !== 'catch') return;
    var ball = null;
    BALLS.forEach(function (b) { if (b.id === ballId) ball = b; });
    if (!ball || state.w < ball.cost) return;
    round.phase = 'anim';
    state.w -= ball.cost;
    state.t += 1;
    state.q += 1; state.h += 1; state.r += 1;

    var dex = drawDex(ballId);
    var shiny = rollShiny(ballId);
    var r = RARITY[dex.rarity];
    var isNew = !state.d[dex.id];
    var gainScore = r.score + (isNew ? 320 : 0) + (shiny ? 260 : 0) + round.idx * 20 + (round.turns - round.used) * 30;
    var gainExp = r.exp + (isNew ? 60 : 25) + (shiny ? 50 : 0);
    var gainStar = r.star + (isNew ? 24 : 12) + (shiny ? 40 : 0);

    state.d[dex.id] = (state.d[dex.id] || 0) + 1;
    state.s += gainScore; state.e += gainExp; state.w += gainStar; state.c += 1;
    if (state.c > state.b) state.b = state.c;
    if (shiny) state.g += 1;
    if (dex.rarity === 'SR' || dex.rarity === 'SSR') state.q = 0;
    if (dex.rarity === 'SSR') state.h = 0;
    if (shiny) state.r = 0;

    var bf = $('ballFly');
    bf.style.background = ball.dot;
    bf.className = 'ball-fly go';
    setStatus(ball.name + ' 飞向云中……', '');

    setTimeout(function () {
      var aura = $('rarityAura');
      aura.style.background = 'radial-gradient(circle,' + r.aura + ',transparent 70%)';
      aura.className = 'rarity-aura show';
      var sp = $('spiritReveal');
      sp.src = img(dex.sp);
      sp.className = 'spirit-reveal show';
      burst(r.aura, 48);
      beep(780, .22);
      setTimeout(function () { showResult(dex, shiny, isNew, gainScore, gainExp, gainStar, ball); }, 950);
    }, 880);

    saveCloud(true);
    submitScoreIfUp();
  }
  function showResult(dex, shiny, isNew, gainScore, gainExp, gainStar, ball) {
    round.phase = 'result';
    var r = RARITY[dex.rarity];
    var complete = collectedCount() >= DEX.length;
    var html =
      '<div class="modal-head"><h2>' + (isNew ? '★ 新图鉴解锁！' : '捕获成功！') + '</h2><button class="x" data-close>×</button></div>' +
      '<div style="text-align:center">' +
        '<div style="display:inline-block;background:' + r.bg + ';color:' + r.color + '" class="rarity-tag">' + r.name + ' · ' + dex.rarity + '</div>' +
        (shiny ? '<span class="new-badge">炫彩异色</span>' : '') +
        (isNew ? '<span class="new-badge" style="background:linear-gradient(90deg,#4aa8ff,#8b6cf0)">NEW</span>' : '') +
      '</div>' +
      '<img class="result-sp" src="' + img(dex.sp) + '" alt="' + esc(dex.name) + '">' +
      '<div class="result-name">' + esc(dex.name) + (shiny ? ' ★' : '') + '</div>' +
      '<div class="result-sub">' + esc(dex.desc) + '</div>' +
      '<div class="result-gains">' +
        '<div><b>+' + gainScore + '</b><span>积分</span></div>' +
        '<div><b>+' + gainExp + '</b><span>经验</span></div>' +
        '<div><b>+' + gainStar + '</b><span>许愿星</span></div>' +
      '</div>' +
      (isNew ? '' : '<div class="prob-note">重复图鉴已转化为 <b>灵碎 +60</b> 与额外经验，训练师等级持续成长，可无限次游玩～</div>') +
      (complete && !state.sh ? '<div class="prob-note" style="background:linear-gradient(90deg,#fff4d6,#ffe5f2);color:#8a4d00;font-weight:800">★ 全图鉴已集齐！可以生成专属分享视频并保存啦！</div>' : '') +
      '<div class="modal-actions">' +
        (complete && !state.sh ? '<button class="btn btn-gold" id="btnCelebrate">合成全图鉴分享视频</button>' : '') +
        '<button class="btn btn-primary" id="btnNext">继续下一云 →</button>' +
        '<button class="btn btn-soft" id="btnOpenDex">查看图鉴</button>' +
      '</div>';
    openModal(html);
    $('btnNext').addEventListener('click', function () { closeModal(); startRound(); });
    $('btnOpenDex').addEventListener('click', function () { showDex(); });
    var cb = $('btnCelebrate');
    if (cb) cb.addEventListener('click', function () { closeModal(); showVideoStudio(); });
  }
  function showRetry(title, clue) {
    round.phase = 'result';
    openModal(
      '<div class="modal-head"><h2>' + title + '</h2><button class="x" data-close>×</button></div>' +
      '<p style="font-size:13px;line-height:1.7;color:var(--ink2)">' + clue + '</p>' +
      '<div class="modal-actions"><button class="btn btn-primary" id="btnRetry">再试一次</button><button class="btn btn-soft" data-close>返回</button></div>'
    );
    $('btnRetry').addEventListener('click', function () { closeModal(); startRound(); });
  }
  function openModal(html) { $('modalRoot').innerHTML = '<div class="modal">' + html + '</div>'; $('modalRoot').hidden = false; }
  function closeModal() { $('modalRoot').hidden = true; $('modalRoot').innerHTML = ''; }
  $('modalRoot').addEventListener('click', function (e) {
    if (e.target === $('modalRoot') || e.target.hasAttribute('data-close')) closeModal();
  });

  /* ---------- 图鉴 / 概率 / 规则 ---------- */
  function showDex() {
    var h = '<div class="modal-head"><h2>云海精灵图鉴 · ' + collectedCount() + '/' + DEX.length + '</h2><button class="x" data-close>×</button></div>';
    if (collectedCount() >= DEX.length) {
      h += '<div class="prob-note" style="background:linear-gradient(90deg,#fff4d6,#ffe5f2);margin:0 0 12px;font-weight:800;color:#8a4d00">★ 全图鉴达成！<button class="btn btn-gold" id="btnDexVideo" style="padding:6px 12px;margin-left:8px">生成分享视频</button></div>';
    }
    h += '<div class="dex-grid">';
    DEX.forEach(function (d) {
      var cnt = state.d[d.id] || 0, r = RARITY[d.rarity];
      h += '<div class="dex-cell' + (cnt ? '' : ' locked') + '" style="--rc:' + r.color + ';--rbg:' + r.bg + '">' +
        (cnt ? '<span class="ct">×' + cnt + '</span>' : '') +
        '<img src="' + img(d.sp) + '" alt="' + esc(d.name) + '">' +
        '<div class="dn">' + (cnt ? esc(d.name) : '？？？') + '</div>' +
        '<div class="rr">' + r.name + '</div></div>';
    });
    h += '</div><div class="prob-note">图鉴采用官方《洛克王国：世界》精灵形象，可无限次重复捕获；重复图鉴转化为灵碎与经验，炫彩异色独立判定（1.8%，80 次保底）。</div>';
    h += '<div class="modal-actions"><button class="btn btn-soft" id="btnProb">查看概率公示</button><button class="btn btn-primary" data-close>继续冒险</button></div>';
    openModal(h);
    var v = $('btnDexVideo'); if (v) v.addEventListener('click', function () { closeModal(); showVideoStudio(); });
    $('btnProb').addEventListener('click', showProb);
  }
  function showProb() {
    var rows = [
      ['N 普通', '62%', '喵喵 / 火花 / 水蓝蓝 / 抱枕松鼠'],
      ['R 稀有', '25%', '艾米 / 鸭吉吉 / 奇丽花 / 草头鸭（各 6.25%）'],
      ['SR 史诗', '10.5%', '迪莫 / 星尘虫 / 机械方方（各约 3.33%）'],
      ['SSR 传说', '2.5%', '幻晶龙炎（S6 云彩棱镜球专属外观）'],
      ['炫彩异色', '1.8%', '独立判定，80 次连续捕捉必出（参考官方 1.8% / 80 保底）']
    ];
    var h = '<div class="modal-head"><h2>奇遇概率公示</h2><button class="x" data-close>×</button></div>' +
      '<table class="prob-table"><thead><tr><th>稀有度</th><th>基础概率</th><th>对应图鉴</th></tr></thead><tbody>';
    rows.forEach(function (r) { h += '<tr><td><b>' + r[0] + '</b></td><td><b>' + r[1] + '</b></td><td>' + r[2] + '</td></tr>'; });
    h += '</tbody></table>' +
      '<div class="prob-note">' +
      '<b>咕噜球倍率</b>：普通球基准；高级球 SR/SSR ×1.5；国王球必出 R 以上；云彩棱镜球（S6 限定）必出未收录图鉴且必炫彩。<br>' +
      '<b>保底机制</b>：25 次内必出 SR 以上，70 次内必出 SSR（幻晶龙炎），80 次内必出炫彩异色。<br>' +
      '<b>无限游玩</b>：每轮破盾可获得许愿星，普通球永远免费；图鉴允许重复收录，重复自动转化为灵碎与经验。<br>' +
      '<i>概率梯度参考《洛克王国：世界》公开的稀有度分级、咕噜球倍率、连续捕捉 1.8% 异色与 80 次保底机制设计，为本二创 Toy 的娱乐化适配，非官方实际掉率。</i>' +
      '</div><div class="modal-actions"><button class="btn btn-primary" data-close>知道了</button></div>';
    openModal(h);
  }
  function showRules() {
    openModal(
      '<div class="modal-head"><h2>玩法说明</h2><button class="x" data-close>×</button></div>' +
      '<div class="prob-note" style="font-size:12.5px;line-height:1.9">' +
      '<b>1. 看云识属性</b>：每轮云朵带有属性颜色与花纹，并可能叠加多层云盾。<br>' +
      '<b>2. 用相克环破盾</b>：水 → 火 → 草 → 电 → 冰 → 光 → 水，前一个克后一个；选对技能破一层，4 次机会内破完即可进入捕捉。<br>' +
      '<b>3. 投球收录图鉴</b>：共 12 只官方精灵图鉴，按稀有度概率抽取，可无限次重复游玩与重复收录。<br>' +
      '<b>4. 自动云存档</b>：每次捕捉后自动同步到 B站 Toy 云存档，跨设备继续。<br>' +
      '<b>5. 全图鉴庆典</b>：集齐 12/12 后，可在线合成专属分享视频，调用 SDK 保存到相册并分享战绩。' +
      '</div><div class="modal-actions"><button class="btn btn-primary" data-close>开始奇遇</button></div>'
    );
  }

  /* ---------- 分享视频合成 ---------- */
  function loadImage(src) {
    return new Promise(function (resolve) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = function () { resolve(null); };
      im.src = src;
    });
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function coverDraw(ctx, im, x, y, w, h) {
    if (!im) return;
    var s = Math.max(w / im.width, h / im.height);
    var dw = im.width * s, dh = im.height * s;
    ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }
  function containDraw(ctx, im, x, y, w, h) {
    if (!im) return;
    var s = Math.min(w / im.width, h / im.height);
    var dw = im.width * s, dh = im.height * s;
    ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }
  function drawStars(ctx, W, H, t, n) {
    for (var i = 0; i < (n || 34); i++) {
      var seed = i * 137.5;
      var x = (seed * 7.3 % W);
      var y = ((seed * 3.1 + t * (18 + i % 5 * 8)) % (H + 40)) - 20;
      var a = .35 + .55 * Math.abs(Math.sin(t * 2 + i));
      ctx.globalAlpha = a; ctx.fillStyle = i % 3 === 0 ? '#ffe58a' : '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, 1.4 + i % 3 * 1.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawFrame(ctx, W, H, t, res, qrImg) {
    var hero = res.hero, badge = res.badge, scene = res.scene, avatar = res.avatar;
    ctx.clearRect(0, 0, W, H);
    coverDraw(ctx, hero, 0, 0, W, H);
    var dark = ctx.createLinearGradient(0, 0, 0, H);
    dark.addColorStop(0, 'rgba(18,26,76,.58)'); dark.addColorStop(.45, 'rgba(24,22,66,.72)'); dark.addColorStop(1, 'rgba(16,18,56,.88)');
    ctx.fillStyle = dark; ctx.fillRect(0, 0, W, H);
    drawStars(ctx, W, H, t, 46);

    // 顶部官方 logo 铭牌
    containDraw(ctx, badge, 36, 34, 300, 120);

    if (t < 2.2) {
      // 开场
      var a = Math.min(1, t / .6);
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe9a8'; ctx.font = '900 28px sans-serif';
      ctx.fillText('★ S6 共绘祈愿 · 全图鉴达成 ★', W / 2, 250);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 64px sans-serif';
      ctx.fillText('云彩棱镜', W / 2, 340);
      ctx.fillText('全图鉴奇遇', W / 2, 420);
      ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.font = '600 22px sans-serif';
      ctx.fillText(profile ? profile.nickname : '小洛克', W / 2, 485);
      if (avatar) {
        ctx.save(); ctx.beginPath(); ctx.arc(W / 2, 570, 56, 0, Math.PI * 2); ctx.clip();
        coverDraw(ctx, avatar, W / 2 - 56, 570 - 56, 112, 112); ctx.restore();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(W / 2, 570, 56, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (t < 4.3) {
      // 成绩
      var p = (t - 2.2) / 2.1;
      ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9a8'; ctx.font = '900 30px sans-serif';
      ctx.fillText('训练师成绩单', W / 2, 230);
      var stats = [
        ['训练师等级', 'Lv.' + trainerLevel()],
        ['累计奇遇', state.t + ' 次'],
        ['总积分', state.s],
        ['图鉴收录', collectedCount() + ' / ' + DEX.length],
        ['炫彩异色', state.g + ' 只'],
        ['最佳连抓', state.b + ' 连']
      ];
      for (var i = 0; i < stats.length; i++) {
        var show = Math.max(0, Math.min(1, (p * 7) - i));
        if (show <= 0) continue;
        var y = 300 + i * 128 + (1 - show) * 24;
        ctx.globalAlpha = show;
        ctx.fillStyle = 'rgba(255,255,255,.18)'; roundRect(ctx, 70, y, W - 140, 100, 22); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.textAlign = 'left'; ctx.fillStyle = '#dce9ff'; ctx.font = '600 22px sans-serif';
        ctx.fillText(stats[i][0], 100, y + 42);
        ctx.fillStyle = '#fff'; ctx.font = '900 36px sans-serif';
        ctx.fillText(String(stats[i][1]), 100, y + 84);
        ctx.globalAlpha = 1;
      }
    } else if (t < 10.3) {
      // 图鉴巡礼
      var idx = Math.min(DEX.length - 1, Math.floor((t - 4.3) / 0.5));
      var d = DEX[idx], r = RARITY[d.rarity];
      var local = ((t - 4.3) % 0.5) / 0.5;
      var scale = .8 + .2 * Math.min(1, local * 3);
      if (scene) { ctx.globalAlpha = .28; coverDraw(ctx, scene, 0, 0, W, H); ctx.globalAlpha = 1; }
      ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9a8'; ctx.font = '900 26px sans-serif';
      ctx.fillText('图鉴巡礼  ' + (idx + 1) + ' / ' + DEX.length, W / 2, 215);
      // 光环
      var g = ctx.createRadialGradient(W / 2, 570, 20, W / 2, 570, 240);
      g.addColorStop(0, r.aura); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W / 2, 570, 240, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(W / 2, 570); ctx.scale(scale, scale); ctx.translate(-W / 2, -570);
      containDraw(ctx, res[d.sp], W / 2 - 180, 570 - 180, 360, 360);
      ctx.restore();
      ctx.fillStyle = r.color; roundRect(ctx, W / 2 - 80, 810, 160, 46, 23); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '900 24px sans-serif';
      ctx.fillText(r.name + ' · ' + d.rarity, W / 2, 842);
      ctx.fillStyle = '#fff'; ctx.font = '900 52px sans-serif'; ctx.fillText(d.name, W / 2, 935);
      ctx.fillStyle = 'rgba(235,242,255,.9)'; ctx.font = '600 20px sans-serif';
      ctx.fillText('捕获 ×' + (state.d[d.id] || 1), W / 2, 985);
    } else {
      // 终章
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe9a8'; ctx.font = '900 26px sans-serif';
      ctx.fillText('★ 共绘祈愿 · 与你相遇 ★', W / 2, 235);
      ctx.fillStyle = '#fff'; ctx.font = '900 54px sans-serif';
      ctx.fillText('全图鉴达成', W / 2, 315);
      ctx.fillStyle = 'rgba(255,255,255,.14)'; roundRect(ctx, 46, 360, W - 92, 640, 32); ctx.fill();
      for (var i = 0; i < DEX.length; i++) {
        var col = i % 4, row = Math.floor(i / 4);
        var x = 66 + col * 150, y = 380 + row * 150;
        ctx.fillStyle = 'rgba(255,255,255,.18)'; roundRect(ctx, x, y, 132, 132, 22); ctx.fill();
        containDraw(ctx, res[DEX[i].sp], x + 10, y + 8, 112, 112);
      }
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = '700 21px sans-serif';
      ctx.fillText(profile ? (profile.nickname + ' · Lv.' + trainerLevel()) : '小洛克', W / 2, 1020);
      if (qrImg) {
        ctx.fillStyle = '#fff'; roundRect(ctx, W / 2 - 75, 1060, 150, 150, 16); ctx.fill();
        containDraw(ctx, qrImg, W / 2 - 70, 1065, 140, 140);
        ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '600 17px sans-serif';
        ctx.fillText('扫码开启你的云彩奇遇', W / 2, 1240);
      } else {
        containDraw(ctx, badge, W / 2 - 160, 1060, 320, 128);
      }
    }
  }
  function makePoster(res, qrImg) {
    var c = document.createElement('canvas'); c.width = 720; c.height = 1280;
    var ctx = c.getContext('2d');
    drawFrame(ctx, 720, 1280, 0.9, res, qrImg);
    return c.toDataURL('image/jpeg', .88);
  }
  function showVideoStudio() {
    state.sh = 1; saveCloud(true);
    openModal(
      '<div class="modal-head"><h2>全图鉴纪念视频</h2><button class="x" data-close>×</button></div>' +
      '<div class="video-stage">' +
        '<canvas id="videoCanvas" width="720" height="1280"></canvas>' +
        '<div class="progress"><i id="vProgress"></i></div>' +
        '<div id="vStatus" style="font-size:12px;color:var(--ink2);font-weight:700">正在加载官方素材……</div>' +
        '<div id="vResult" style="margin-top:12px"></div>' +
      '</div>'
    );
    startVideoCompose();
  }
  async function startVideoCompose() {
    var canvas = $('videoCanvas'), ctx = canvas.getContext('2d');
    var keys = ['hero', 'badge', 'scene', 'dimo'].concat(DEX.map(function (d) { return d.sp; }));
    var res = {}, loaders = keys.map(function (k) {
      return loadImage(img(k)).then(function (im) { res[k] = im; });
    });
    var qrImg = null;
    if (IS_SDK && TOY.getQrCode) {
      try { var qr = await TOY.getQrCode({ size: 240 }); if (qr && qr.base64) qrImg = await loadImage(qr.base64); } catch (e) {}
    }
    if (profile && profile.avatar) res.avatar = await loadImage(profile.avatar);
    await Promise.all(loaders);
    $('vStatus').textContent = '正在在线合成专属视频…… 0%';
    drawFrame(ctx, 720, 1280, 0.5, res, qrImg);

    var posterData = makePoster(res, qrImg);
    var mime = '';
    if (window.MediaRecorder) {
      ['video/mp4;codecs=avc1.42E01E', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].forEach(function (m) {
        if (!mime && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) mime = m;
      });
    }
    if (!mime || !canvas.captureStream) {
      finishWithPoster(posterData, '当前环境不支持视频录制，已为你生成高清分享海报');
      return;
    }
    try {
      var stream = canvas.captureStream(30);
      var rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2200000 });
      var chunks = [];
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      var done = new Promise(function (resolve) { rec.onstop = resolve; });
      rec.start(200);
      var TOTAL = 12.2, start = performance.now();
      await new Promise(function (resolve) {
        function tick(now) {
          var t = (now - start) / 1000;
          drawFrame(ctx, 720, 1280, Math.min(t, TOTAL), res, qrImg);
          var pct = Math.min(99, Math.round(t / TOTAL * 100));
          $('vProgress').style.width = pct + '%';
          $('vStatus').textContent = '正在在线合成专属视频…… ' + pct + '%';
          if (t >= TOTAL) { resolve(); } else { requestAnimationFrame(tick); }
        }
        requestAnimationFrame(tick);
      });
      rec.stop(); await done;
      stream.getTracks().forEach(function (tr) { tr.stop(); });
      var ext = mime.indexOf('mp4') >= 0 ? 'mp4' : 'webm';
      var blob = new Blob(chunks, { type: mime });
      showVideoResult(blob, ext, posterData);
    } catch (err) {
      finishWithPoster(posterData, '视频合成暂不可用，已生成高清分享海报');
    }
  }
  function finishWithPoster(posterData, msg) {
    $('vStatus').textContent = msg;
    $('vProgress').style.width = '100%';
    $('vResult').innerHTML = '<img src="' + posterData + '" style="width:100%;max-width:300px;border-radius:18px;box-shadow:0 12px 28px rgba(30,40,100,.25)">' +
      '<div class="modal-actions"><button class="btn btn-primary" id="btnSavePoster">保存 / 分享海报</button></div>';
    $('btnSavePoster').addEventListener('click', function () { sdkShareMedia(null, 'jpg', posterData); });
  }
  function showVideoResult(blob, ext, posterData) {
    var url = URL.createObjectURL(blob);
    if ($('videoCanvas')) $('videoCanvas').style.display = 'none';
    $('vStatus').textContent = '合成完成！' + (blob.size / 1024 / 1024).toFixed(2) + ' MB';
    $('vProgress').style.width = '100%';
    $('vResult').innerHTML =
      '<video src="' + url + '" controls playsinline loop muted></video>' +
      '<div class="modal-actions">' +
        '<button class="btn btn-gold" id="btnSdkSave">保存到相册 / 分享</button>' +
        '<button class="btn btn-soft" id="btnDownload">下载视频</button>' +
        '<button class="btn btn-soft" id="btnSharePoster">分享海报</button>' +
      '</div>';
    $('btnSdkSave').addEventListener('click', function () { sdkShareMedia(blob, ext, posterData); });
    $('btnDownload').addEventListener('click', function () {
      var a = document.createElement('a'); a.href = url; a.download = '洛克王国全图鉴奇遇.' + ext; a.click();
      toast('已开始下载视频');
    });
    $('btnSharePoster').addEventListener('click', function () { sdkShareMedia(null, 'jpg', posterData); });
  }
  async function sdkShareMedia(blob, ext, posterData) {
    var done = [];
    if (IS_SDK && blob) {
      try {
        if (await TOY.isSupport('saveMediaToAlbum')) {
          await TOY.saveMediaToAlbum({
            type: 'video', blob: blob, mimeType: blob.type,
            fileName: '洛克王国全图鉴奇遇.' + ext,
            hintMsg: '需要相册权限来保存你的全图鉴纪念视频'
          });
          done.push('视频已保存到系统相册');
        }
      } catch (e) { toast('保存视频失败：' + (e && e.message ? e.message : '请稍后重试')); }
    } else if (blob) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '洛克王国全图鉴奇遇.' + ext; a.click();
      done.push('视频已下载');
    }
    if (IS_SDK) {
      try {
        if (await TOY.isSupport('sharePicture')) {
          await TOY.sharePicture({ base64Data: posterData });
          done.push('已拉起海报分享');
        }
      } catch (e) {}
      try {
        if (await TOY.isSupport('share')) await TOY.share({ path: 'index.html?from=dex' });
      } catch (e) {}
    } else {
      try {
        var a2 = document.createElement('a'); a2.href = posterData; a2.download = '洛克王国全图鉴海报.jpg'; a2.click();
        done.push('海报已下载');
      } catch (e) {}
    }
    toast(done.length ? done.join(' · ') : '请长按图片保存或分享');
  }

  /* ---------- SDK 登录 ---------- */
  async function sdkLogin() {
    if (!IS_SDK) {
      localOnly = true; profile = { nickname: '本地训练师', avatar: '' };
      var local = loadLocal(); if (local) state = normState(local);
      showMain(); toast('本地体验模式：进度保存在当前浏览器');
      return;
    }
    try {
      var p = await TOY.getUserProfile();
      profile = { nickname: p.nickname || '小洛克', avatar: p.avatar || '', level: p.level, toyOpenId: p.toyOpenId };
      var cloud = await TOY.getCloudStorage(['rocom_save']);
      var parsed = null;
      try { parsed = cloud && cloud.rocom_save ? JSON.parse(cloud.rocom_save) : null; } catch (e) {}
      var lp = loadLocal();
      state = normState(parsed || lp);
      if (parsed) saveLocal();
      showMain();
      toast('欢迎回来，' + profile.nickname + '！进度已同步');
      try { var mr = await TOY.getMyRank({ board: 1 }); if (mr && mr.ranked) lastScoreSent = mr.score || 0; } catch (e) {}
    } catch (err) {
      var type = err && err.type;
      $('loginStatus').textContent = type === 'user_denied'
        ? '你拒绝了资料授权，请点击「重新授权登录」后开始奇遇。'
        : '登录失败：' + (err && err.message ? err.message : '请在哔哩哔哩 App 内打开本 Toy') + '。可先以本地体验模式试玩。';
    }
  }

  /* ---------- 初始化 ---------- */
  function bind() {
    $('btnLogin').addEventListener('click', sdkLogin);
    $('btnLocal').addEventListener('click', function () {
      localOnly = true; profile = { nickname: '本地训练师', avatar: '' };
      var lp = loadLocal(); if (lp) state = normState(lp);
      showMain(); toast('本地体验模式：进度保存在当前浏览器');
    });
    $('btnDex').addEventListener('click', showDex);
    $('btnRules').addEventListener('click', showRules);
    $('btnProb').addEventListener('click', showProb);
    $('btnVideo').addEventListener('click', function () {
      if (collectedCount() >= DEX.length) showVideoStudio();
      else toast('还差 ' + (DEX.length - collectedCount()) + ' 只图鉴，继续捕捉吧！');
    });
    $('btnRank').addEventListener('click', async function () {
      if (!IS_SDK) { toast('排行榜需在哔哩哔哩 App 内查看'); return; }
      try {
        var list = await TOY.getRankList({ board: 1, limit: 20 });
        var me = await TOY.getMyRank({ board: 1 });
        var h = '<div class="modal-head"><h2>图鉴积分榜</h2><button class="x" data-close>×</button></div>';
        h += '<div class="prob-note">我的排名：' + (me && me.ranked ? '第 ' + me.rank + ' 名 · ' + me.score + ' 分' : '暂未上榜') + '</div>';
        h += '<table class="prob-table"><thead><tr><th>名次</th><th>训练师</th><th>积分</th></tr></thead><tbody>';
        (list || []).forEach(function (it) {
          h += '<tr><td>#' + it.rank + '</td><td>' + esc(it.nickname) + '</td><td><b>' + it.score + '</b></td></tr>';
        });
        h += '</tbody></table><div class="modal-actions"><button class="btn btn-primary" data-close>返回</button></div>';
        openModal(h);
      } catch (e) { toast('榜单暂时取不到，稍后再试'); }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) saveCloud(true);
    });
  }
  function init() {
    state = defaultState();
    initFx();
    bind();
    $('ringList').innerHTML = ORDER.map(function (k) {
      return '<span style="background:' + ELEM[k].c2 + '">' + ELEM[k].name + '</span>';
    }).join('<b>›</b>') + '<b>›</b><span style="background:' + ELEM.water.c2 + '">水</span>';
    renderTop();
    showLogin();
    if (/BiliDroid|bilibili|biliapp/i.test(navigator.userAgent)) $('btnLocal').hidden = true;
    if (IS_SDK) $('loginStatus').textContent = '点击登录获取个人账号信息，同步云存档与排行榜';
    else $('loginStatus').textContent = '当前为普通浏览器环境，可直接本地体验';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
