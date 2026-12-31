(function () {
  'use strict';

  var INK = '#4a3a52';
  var SAVE_KEY = 'luoke_cloud_memory_v1';

  /* 六系相克环：前一个技能克制后一个属性 */
  var ORDER = ['water', 'fire', 'grass', 'electric', 'ice', 'light'];
  var ELEMENTS = {
    water:    { name: '水', color: '#b7dff7', deep: '#74b8e6', skill: '潮汐弹', icon: 'drop',  motif: '波纹', desc: '清透天蓝' },
    fire:     { name: '火', color: '#ffc7b2', deep: '#f39876', skill: '暖焰星', icon: 'flame', motif: '火苗', desc: '暖橘蜜桃' },
    grass:    { name: '草', color: '#bcebd6', deep: '#7ccfa8', skill: '藤蔓圈', icon: 'leaf',  motif: '叶脉', desc: '嫩芽薄荷' },
    electric: { name: '电', color: '#ffe5a3', deep: '#e9bf59', skill: '雷鸣珠', icon: 'bolt',  motif: '闪电', desc: '奶油鹅黄' },
    ice:      { name: '冰', color: '#cfe4ff', deep: '#98bff0', skill: '霜晶术', icon: 'snow',  motif: '雪花', desc: '霜蓝浅紫' },
    light:    { name: '光', color: '#ffd0e2', deep: '#eb9dc2', skill: '晨曦光', icon: 'sun',   motif: '星芒', desc: '樱粉奶油' }
  };
  function beats(skillElem, cloudElem) {
    var i = ORDER.indexOf(cloudElem);
    return ORDER[(i - 1 + ORDER.length) % ORDER.length] === skillElem;
  }
  function mirrorSkill(cloudElem) {
    var i = ORDER.indexOf(cloudElem);
    return ORDER[(i + 1) % ORDER.length];
  }

  var MOODS = {
    sleepy: { label: '慵懒', eyes: 'sleep', mouth: 'small' },
    happy:  { label: '温和', eyes: 'round', mouth: 'smile' },
    bright: { label: '元气', eyes: 'round', mouth: 'open' },
    shy:    { label: '胆小', eyes: 'worry', mouth: 'wavy' },
    wink:   { label: '淘气', eyes: 'star',  mouth: 'grin' },
    proud:  { label: '得意', eyes: 'star',  mouth: 'smile' }
  };
  var TALENTS = {
    great: { name: '了不起的天分', note: '眼底有碎星，云朵都愿意为它让路' },
    good:  { name: '不错的天分',   note: '精神饱满，遇事会稳稳回应你' },
    plain: { name: '平平无奇',     note: '更爱慢悠悠打盹，省心又乖巧' }
  };
  var BALLS = {
    normal: { name: '普通咕噜球', desc: '稳妥省球，适合平平无奇的精灵', color: '#e8f4ff' },
    king:   { name: '国王球',     desc: '无视听话等级，易触发异色奇遇', color: '#ffe8c4' },
    prism:  { name: '云彩棱镜球', desc: '100% 炫彩，留给真正了不起的天分', color: '#f4d9ff' }
  };

  /* 12 关递进：云色识别 → 记忆 → 雾气 → 双云 → 终章 */
  var LEVELS = [
    { tag: '第 1 云 · 初试云盾', title: '云里藏着一缕暖意', name: '绵云雀', elem: 'fire', talent: 'plain', mood: 'sleepy',
      clue: '它把云絮当成棉被，连打哈欠都慢半拍，是个不爱折腾的小家伙。', hint: true },
    { tag: '第 2 云 · 水纹轻漾', title: '雨后的清亮回响', name: '露珠菇', elem: 'water', talent: 'good', mood: 'bright',
      clue: '它总在雨后顶着小伞冒泡，冲你轻轻点头，精神头刚好。', hint: true },
    { tag: '第 3 云 · 叶脉低语', title: '害羞的草叶耳朵', name: '苔耳兔', elem: 'grass', talent: 'plain', mood: 'shy',
      clue: '一被夸就缩进叶子里，安安静静蹲在角落，性子软软的。', hint: true },
    { tag: '第 4 云 · 雷光乍现', title: '爱眨眼的小闪电', name: '星电蜥', elem: 'electric', talent: 'good', mood: 'wink',
      clue: '它喜欢把尾巴当避雷针，冲你挤眼睛，活力正好用不完。', hint: true, fog: true },
    { tag: '第 5 云 · 收起提示', title: '记住相克的顺序', name: '霜绒狐', elem: 'ice', talent: 'great', mood: 'proud',
      clue: '它一抬眼，整片云海都静下来，尾巴尖凝着会发光的碎星。', hint: false },
    { tag: '第 6 云 · 星芒落肩', title: '追着晨光跑的蝶', name: '曦光蝶', elem: 'light', talent: 'good', mood: 'happy',
      clue: '它绕着许愿星转了三圈，才肯停下来向你问好，温顺又灵巧。', hint: false },
    { tag: '第 7 云 · 焰尾回旋', title: '把火花写成诗', name: '焰尾狸', elem: 'fire', talent: 'great', mood: 'wink',
      clue: '它把火星抛成小小的流星，云朵为它让出一条发亮的路。', hint: false },
    { tag: '第 8 云 · 双云同现', title: '两朵云一起飘来', name: '露铃鲸', elem: 'water', extra: 'grass', talent: 'great', mood: 'proud',
      clue: '它驮着一片会唱歌的小草地，铃声一响，连远处的云都跟着晃。', hint: false },
    { tag: '第 9 云 · 迷雾记云', title: '雾里也要认出它', name: '绒云羊', elem: 'grass', talent: 'good', mood: 'shy',
      clue: '它躲在雾后轻轻咩了一声，暖意都藏在软软的卷毛里。', hint: false, fog: true },
    { tag: '第 10 云 · 雷鸣双盾', title: '迷雾中的双层云', name: '雷咕鸟', elem: 'electric', extra: 'fire', talent: 'great', mood: 'wink',
      clue: '它把两团云撞出清脆雷声，眼里亮着不许小看它的光。', hint: false, fog: true },
    { tag: '第 11 云 · 幸运一刻', title: '星光提前落了下来', name: '冰晶羚', elem: 'ice', talent: 'great', mood: 'proud', lucky: true,
      clue: '它踏过的地方结出星形薄冰，连风都放轻脚步，是罕见的好天分。', hint: false },
    { tag: '第 12 云 · 共绘祈愿', title: '许愿星下最后一朵云', name: '祈愿星灵', elem: 'light', extra: 'water', third: 'grass',
      talent: 'great', mood: 'proud', finale: true,
      clue: '三层云慢慢散开，它把收集来的愿望一颗颗摆好，眼底满是星光。', hint: false }
  ];

  /* ---------- SVG 图标与美术 ---------- */
  function icon(name) {
    var s = '<svg viewBox="0 0 32 32" fill="none" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">';
    switch (name) {
      case 'drop': return s + '<path d="M16 4C10 13 7 17 7 21a9 9 0 0 0 18 0c0-4-3-8-9-17Z" fill="#b7dff7"/><path d="M12 21c0 2.5 1.7 4.3 4 4.6" stroke="#fff" stroke-width="2.2"/></svg>';
      case 'flame': return s + '<path d="M16 3c2 5 8 7 8 14a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1.5 4.5 3 4.5C14 10 14 6 16 3Z" fill="#ffc7b2"/><path d="M16 15c1.5 2 3 3.3 3 5a3 3 0 0 1-6 0c0-1.7 1.5-3 3-5Z" fill="#ffe5a3"/></svg>';
      case 'leaf': return s + '<path d="M27 5C14 5 6 11 6 21c0 3 2 5 5 5 10 0 16-8 16-21Z" fill="#bcebd6"/><path d="M8 26C13 20 18 15 24 9" stroke-width="2"/><path d="M14 19l-3-1m6-4 3 1" stroke-width="1.7"/></svg>';
      case 'bolt': return s + '<path d="M18 3 8 17h7l-2 12 11-15h-7l1-11Z" fill="#ffe5a3"/></svg>';
      case 'snow': return s + '<path d="M16 3v26M5 9.5l22 13M27 9.5l-22 13" stroke-width="2.2"/><path d="m13 6 3 3 3-3M13 26l3-3 3 3M7 13l-2 3 3 2M25 19l2-3-3-2M25 13l2 3-3 2M7 19l-2-3 3-2" stroke-width="2"/></svg>';
      case 'sun': return s + '<circle cx="16" cy="16" r="6" fill="#ffd0e2"/><path d="M16 3v4m0 18v4M3 16h4m18 0h4M6.8 6.8l2.8 2.8m12.8 12.8 2.8 2.8M25.2 6.8l-2.8 2.8M9.6 22.4l-2.8 2.8"/></svg>';
      case 'star': return s + '<path d="m16 3 3.6 8.2 8.9.8-6.7 5.9 2 8.7L16 22.5 8.2 26.6l2-8.7L3.5 12l8.9-.8L16 3Z" fill="#ffe5a3"/></svg>';
      case 'compass': return s + '<circle cx="16" cy="16" r="12" fill="#f3eaff"/><circle cx="16" cy="16" r="3.2" fill="#ffe5a3"/><path d="m20.5 11.5-3 6-6 3 3-6 6-3Z" fill="#ffc7b2"/></svg>';
      case 'ball': return s + '<circle cx="16" cy="16" r="12" fill="#fffdf8"/><path d="M4.3 15.5a12 12 0 0 0 23.4 0H4.3Z" fill="#b7dff7"/><path d="M4 16h24"/><circle cx="16" cy="16" r="3.6" fill="#ffe5a3"/></svg>';
      case 'flame2': return s + '<path d="M17 4c2 5 7 7 7 13a8 8 0 0 1-16 0c0-3 2-6 4-8 0 3 1 4 2.5 4C14 9 15 6 17 4Z" fill="#ffc7b2"/></svg>';
      default: return s + '<circle cx="16" cy="16" r="9" fill="#d9c8f4"/></svg>';
    }
  }

  function ballSvg(type) {
    var cap = type === 'prism' ? '#e6c8fa' : type === 'king' ? '#ffd98f' : '#b7dff7';
    var band = type === 'prism' ? '#ffd0e2' : type === 'king' ? '#f5a76e' : '#8fc7ee';
    var extra = type === 'prism'
      ? '<path d="m16 4 1.6 3.4 3.7.4-2.8 2.5.8 3.6L16 12.3l-3.3 1.6.8-3.6-2.8-2.5 3.7-.4L16 4Z" fill="#fff" opacity=".85"/>'
      : type === 'king'
        ? '<path d="m11 7 5 3 5-3-1 4h-8l-1-4Z" fill="#fff3c9"/>'
        : '<circle cx="11.5" cy="9.5" r="2.2" fill="#fff" opacity=".8"/>';
    return '<svg class="ball-svg" viewBox="0 0 120 120" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round">' +
      '<circle cx="60" cy="60" r="44" fill="#fffdf8"/>' +
      '<path d="M16.8 60a43.2 43.2 0 0 0 86.4 0H16.8Z" fill="' + band + '"/>' +
      '<path d="M16 60h88" stroke-width="3.4"/>' +
      extra +
      '<circle cx="60" cy="60" r="13" fill="#fffdf8"/><circle cx="60" cy="60" r="7" fill="#ffe5a3"/>' +
      '<path d="M55 57c1.5-2 4-2.6 6-2" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>' +
      '</svg>';
  }

  function motifSvg(elem) {
    var c = '#' + ELEMENTS[elem].deep.slice(1);
    var g = '<g stroke="' + INK + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">';
    switch (elem) {
      case 'water': return g + '<path d="M-22 2c6-7 12-7 18 0s12 7 18 0M-20 14c6-7 12-7 18 0s12 7 18 0" stroke="' + c + '" stroke-width="4"/></g>';
      case 'fire': return g + '<path d="M0-22c4 8 14 11 14 22a14 14 0 0 1-28 0c0-7 4-11 7-15 0 5 2 7 4 7-2-6-1-10 3-14Z" fill="' + c + '"/></g>';
      case 'grass': return g + '<path d="M0 20V-16M0 6c-10-1-16-7-16-16 10 0 16 6 16 16ZM0-2c9-1 15-6 15-15-9 0-15 6-15 15Z" fill="' + c + '"/></g>';
      case 'electric': return g + '<path d="M4-22-14 2h11l-5 20 18-25H3l1-19Z" fill="' + c + '"/></g>';
      case 'ice': return g + '<path d="M0-22v44M-19-11l38 22M19-11-19 11" stroke="' + c + '" stroke-width="4"/><path d="m-5-17 5 5 5-5M-5 17l5-5 5 5" /></g>';
      case 'light': return g + '<path d="m0-23 4.5 12.5L17-6 5.5 2 0 15l-5.5-13L-17-6l-4.5-6.5L0-23Z" fill="' + c + '"/></g>';
      default: return g + '</g>';
    }
  }

  function cloudSvg(elem, cracked, mirror) {
    var base = ELEMENTS[elem].color;
    var ring = mirror ? '#d59be8' : ELEMENTS[elem].deep;
    var crack = cracked
      ? '<g stroke="' + INK + '" stroke-width="3.2" stroke-linecap="round" fill="none" opacity=".85">' +
        '<path d="M84 62 112 108 96 130 126 166"/><path d="M112 108 152 98 166 122"/><path d="M96 130 62 142"/>' +
        '<path d="M172 64 156 104 180 126"/></g>'
      : '';
    var badges = mirror
      ? '<g><path d="M190 38l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2 6-13Z" fill="#f3d9ff" stroke="' + INK + '" stroke-width="2.6"/></g>'
      : '';
    return '<svg class="cloud-svg" viewBox="0 0 260 220" fill="none">' +
      '<g stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round">' +
      '<path d="M56 174c-24 0-40-16-40-36 0-18 13-33 30-36 3-27 25-48 53-48 20 0 37 10 46 25 9-8 21-13 34-13 27 0 49 20 52 46 17 2 29 16 29 32 0 19-16 30-36 30H56Z" fill="' + base + '"/>' +
      '<path d="M46 158c26 14 52 10 78 0s50-14 80-2" stroke="#fff" stroke-width="4" opacity=".7" stroke-linecap="round"/>' +
      '<path d="M62 176c28 4 52 2 74-3 30-6 52-4 72 3" stroke="' + ring + '" stroke-width="3" opacity=".55" stroke-linecap="round"/>' +
      '</g>' +
      '<g transform="translate(130 112) scale(1.05)">' + motifSvg(elem) + '</g>' +
      crack + badges +
      '<circle cx="40" cy="66" r="5" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' +
      '<circle cx="222" cy="52" r="7" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' +
      '<circle cx="212" cy="184" r="4" fill="#fff" stroke="' + INK + '" stroke-width="2"/>' +
      '</svg>';
  }

  function faceSvg(mood, scale) {
    var m = MOODS[mood] || MOODS.happy;
    var eyes = '';
    if (m.eyes === 'sleep') {
      eyes = '<path d="M78 104c6 6 14 6 20 0M132 104c6 6 14 6 20 0" stroke="' + INK + '" stroke-width="3.6" stroke-linecap="round" fill="none"/>';
    } else if (m.eyes === 'worry') {
      eyes = '<circle cx="88" cy="104" r="9" fill="' + INK + '"/><circle cx="142" cy="104" r="9" fill="' + INK + '"/>' +
        '<circle cx="91" cy="101" r="3" fill="#fff"/><circle cx="145" cy="101" r="3" fill="#fff"/>' +
        '<path d="M75 89l18-5M155 89l-18-5" stroke="' + INK + '" stroke-width="3.2" stroke-linecap="round"/>';
    } else if (m.eyes === 'star') {
      eyes = '<path d="m88 92 3.4 8 8.6.8-6.4 5.8 1.9 8.4L88 111l-7.5 4 1.9-8.4-6.4-5.8 8.6-.8L88 92Z" fill="' + INK + '"/>' +
        '<path d="m142 92 3.4 8 8.6.8-6.4 5.8 1.9 8.4L142 111l-7.5 4 1.9-8.4-6.4-5.8 8.6-.8L142 92Z" fill="' + INK + '"/>' +
        '<circle cx="86" cy="103" r="2.4" fill="#fff"/><circle cx="140" cy="103" r="2.4" fill="#fff"/>';
    } else {
      eyes = '<ellipse cx="88" cy="104" rx="9" ry="10.5" fill="' + INK + '"/><ellipse cx="142" cy="104" rx="9" ry="10.5" fill="' + INK + '"/>' +
        '<circle cx="91" cy="100" r="3.2" fill="#fff"/><circle cx="145" cy="100" r="3.2" fill="#fff"/>';
    }
    var mouth = '';
    if (m.mouth === 'smile') mouth = '<path d="M104 130c6 7 18 7 24 0" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round" fill="none"/>';
    else if (m.mouth === 'open') mouth = '<path d="M104 128c4 12 20 12 24 0Z" fill="#ff9aa9" stroke="' + INK + '" stroke-width="3"/>';
    else if (m.mouth === 'grin') mouth = '<path d="M103 128c7 10 19 10 26 0Z" fill="#fff" stroke="' + INK + '" stroke-width="3"/><path d="M110 130h12" stroke="' + INK + '" stroke-width="2"/>';
    else if (m.mouth === 'wavy') mouth = '<path d="M106 132q5-5 10 0t10 0" stroke="' + INK + '" stroke-width="3" stroke-linecap="round" fill="none"/>';
    else mouth = '<path d="M110 131c4 3 8 3 12 0" stroke="' + INK + '" stroke-width="3" stroke-linecap="round" fill="none"/>';
    var s = scale || 1;
    return '<g transform="translate(115 115) scale(' + s + ') translate(-115 -115)">' +
      '<ellipse cx="69" cy="122" rx="11" ry="6.5" fill="#ffb6c6" opacity=".8"/>' +
      '<ellipse cx="161" cy="122" rx="11" ry="6.5" fill="#ffb6c6" opacity=".8"/>' +
      eyes + mouth + '</g>';
  }

  function spiritSvg(level, variant) {
    var e = ELEMENTS[level.elem];
    var main = e.color;
    var deep = e.deep;
    var shiny = variant === 'shiny';
    var alt = variant === 'alt';
    var ears = '';
    var idx = LEVELS.indexOf(level);
    if (idx % 3 === 0) {
      ears = '<path d="M64 74c-16-28-14-48 0-52 12-3 22 18 24 40M166 74c16-28 14-48 0-52-12-3-22 18-24 40" fill="' + main + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>' +
        '<path d="M69 61c-8-16-8-27-2-30 6-2 11 12 13 25M161 61c8-16 8-27 2-30-6-2-11 12-13 25" fill="' + deep + '" opacity=".65"/>';
    } else if (idx % 3 === 1) {
      ears = '<path d="M60 86c-28-18-42-6-32 14 7 14 24 16 38 8M170 86c28-18 42-6 32 14-7 14-24 16-38 8" fill="' + main + '" stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round"/>';
    } else {
      ears = '<path d="M86 62c0-24 12-38 24-38s24 14 24 38" fill="' + main + '" stroke="' + INK + '" stroke-width="3.4"/>' +
        '<circle cx="115" cy="24" r="8" fill="' + deep + '" stroke="' + INK + '" stroke-width="3"/>';
    }
    var halo = shiny
      ? '<g opacity=".95"><path d="m115 8 5 12 13 2-9.5 9 2.3 13-10.8-6.4L104 44l2.3-13L97 22l13-2 5-12Z" fill="#ffe5a3" stroke="' + INK + '" stroke-width="2.6"/>' +
        '<circle cx="30" cy="52" r="5" fill="#ffd0e2" stroke="' + INK + '" stroke-width="2"/><circle cx="200" cy="70" r="6" fill="#bcebd6" stroke="' + INK + '" stroke-width="2"/></g>'
      : alt
        ? '<g><circle cx="30" cy="56" r="5" fill="#d9c8f4" stroke="' + INK + '" stroke-width="2"/><circle cx="200" cy="66" r="5" fill="#d9c8f4" stroke="' + INK + '" stroke-width="2"/></g>'
        : '';
    var body = '<g stroke="' + INK + '" stroke-width="3.4" stroke-linejoin="round">' +
      ears +
      '<path d="M115 58c48 0 78 32 78 72 0 40-30 68-78 68s-78-28-78-68c0-40 30-72 78-72Z" fill="' + main + '"/>' +
      '<path d="M115 170c-22 0-38-8-44-22 12 6 28 9 44 9s32-3 44-9c-6 14-22 22-44 22Z" fill="#fffdf8" opacity=".78"/>' +
      '<path d="M64 140c4 14 12 24 22 30M166 140c-4 14-12 24-22 30" stroke="#fff" stroke-width="4" opacity=".6" stroke-linecap="round"/>' +
      '</g>';
    var foot = '<g stroke="' + INK + '" stroke-width="3.4"><ellipse cx="86" cy="196" rx="18" ry="10" fill="' + deep + '"/><ellipse cx="144" cy="196" rx="18" ry="10" fill="' + deep + '"/></g>';
    return '<svg class="spirit-svg" viewBox="0 0 230 215" fill="none">' + halo + body + foot + faceSvg(level.mood, 1) + '</svg>';
  }

  function cycleRingSvg() {
    var cx = 95, cy = 95, r = 66;
    var out = '<svg viewBox="0 0 190 190" fill="none">';
    out += '<circle cx="95" cy="95" r="82" fill="#fffaf2" stroke="' + INK + '" stroke-width="2.6" stroke-dasharray="5 5"/>';
    var pts = ORDER.map(function (k, i) {
      var a = -Math.PI / 2 + i * Math.PI * 2 / ORDER.length;
      return { k: k, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, a: a };
    });
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], q = pts[(i + 1) % pts.length];
      var mx = (p.x + q.x) / 2 + Math.cos((p.a + q.a) / 2 + Math.PI) * 8;
      var my = (p.y + q.y) / 2 + Math.sin((p.a + q.a) / 2 + Math.PI) * 8;
      out += '<path d="M' + (p.x + (q.x - p.x) * .22).toFixed(1) + ' ' + (p.y + (q.y - p.y) * .22).toFixed(1) +
        ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + (p.x + (q.x - p.x) * .72).toFixed(1) + ' ' + (p.y + (q.y - p.y) * .72).toFixed(1) +
        '" stroke="' + INK + '" stroke-width="2" marker-end="url(#arr)"/>';
    }
    out += '<defs><marker id="arr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 1 8 5 0 9Z" fill="' + INK + '"/></marker></defs>';
    pts.forEach(function (p) {
      out += '<g transform="translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')">' +
        '<circle r="20" fill="' + ELEMENTS[p.k].color + '" stroke="' + INK + '" stroke-width="2.6"/>' +
        '<text y="5" text-anchor="middle" font-size="14" font-weight="900" fill="' + INK + '">' + ELEMENTS[p.k].name + '</text></g>';
    });
    out += '<circle cx="95" cy="95" r="26" fill="#fff8e8" stroke="' + INK + '" stroke-width="2.4"/>' +
      '<text x="95" y="92" text-anchor="middle" font-size="11" font-weight="900" fill="' + INK + '">相克</text>' +
      '<text x="95" y="106" text-anchor="middle" font-size="11" font-weight="900" fill="' + INK + '">顺时针</text>';
    return out + '</svg>';
  }

  function medalSvg(voice, size) {
    var color = voice === '铃音' ? '#ffe5a3' : voice === '咕噜' ? '#bcebd6' : '#d9c8f4';
    return '<svg viewBox="0 0 110 110" fill="none">' +
      '<path d="M38 8h34l-8 24H46L38 8Z" fill="#ffd0e2" stroke="' + INK + '" stroke-width="3"/>' +
      '<circle cx="55" cy="66" r="38" fill="' + color + '" stroke="' + INK + '" stroke-width="3.4"/>' +
      '<circle cx="55" cy="66" r="29" fill="#fffdf8" stroke="' + INK + '" stroke-width="2.2" stroke-dasharray="4 4"/>' +
      '<path d="m55 40 5.2 12.4 13.4 1.2-10.1 8.8 3 13-11.5-6.8-11.5 6.8 3-13-10.1-8.8 13.4-1.2L55 40Z" fill="#ffe5a3" stroke="' + INK + '" stroke-width="2.6"/>' +
      '<text x="55" y="88" text-anchor="middle" font-size="10" font-weight="900" fill="' + INK + '">' + size + '</text></svg>';
  }

  /* ---------- 粒子效果 ---------- */
  var canvas = document.getElementById('fxCanvas');
  var ctx = canvas.getContext('2d');
  var particles = [];
  var rafFx = 0;
  function resizeCanvas() {
    var r = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(r.width * dpr));
    canvas.height = Math.max(1, Math.floor(r.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function burst(kind) {
    resizeCanvas();
    var w = canvas.clientWidth, h = canvas.clientHeight;
    var colors = kind === 'shiny'
      ? ['#ffd0e2', '#d9c8f4', '#bcebd6', '#ffe5a3', '#b7dff7']
      : ['#fffdf8', '#b7dff7', '#ffe5a3'];
    var n = kind === 'shiny' ? 72 : 34;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 1.5 + Math.random() * (kind === 'shiny' ? 5.5 : 3.8);
      particles.push({
        x: w / 2 + (Math.random() - .5) * 60,
        y: h / 2 + (Math.random() - .5) * 40,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.1,
        size: 3 + Math.random() * 5,
        life: 1, decay: .012 + Math.random() * .016,
        color: colors[i % colors.length], rot: Math.random() * 6
      });
    }
    if (!rafFx) rafFx = requestAnimationFrame(drawFx);
  }
  function drawFx() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    particles = particles.filter(function (p) { return p.life > 0; });
    particles.forEach(function (p) {
      p.x += p.vx; p.y += p.vy; p.vy += .07; p.life -= p.decay; p.rot += .06;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (var k = 0; k < 4; k++) {
        var r = k % 2 === 0 ? p.size : p.size * .42;
        var a = k * Math.PI / 2;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    });
    if (particles.length) rafFx = requestAnimationFrame(drawFx);
    else { rafFx = 0; ctx.clearRect(0, 0, w, h); }
  }

  /* ---------- 存档与状态 ---------- */
  function defaultState() {
    return {
      level: 0, combo: 0, stars: 0,
      balls: { normal: 8, king: 3, prism: 2 },
      dex: {}, recent: [], luckyNext: false, mirrorPending: false
    };
  }
  function load() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultState();
      var d = JSON.parse(raw);
      var s = defaultState();
      if (typeof d.level === 'number') s.level = Math.max(0, Math.min(LEVELS.length, d.level || 0));
      if (typeof d.combo === 'number') s.combo = Math.max(0, d.combo);
      if (typeof d.stars === 'number') s.stars = Math.max(0, d.stars);
      if (d.balls) ['normal', 'king', 'prism'].forEach(function (k) {
        if (typeof d.balls[k] === 'number') s.balls[k] = Math.max(0, d.balls[k]);
      });
      if (d.dex && typeof d.dex === 'object') s.dex = d.dex;
      if (Array.isArray(d.recent)) s.recent = d.recent.slice(0, 12);
      s.luckyNext = !!d.luckyNext;
      s.mirrorPending = !!d.mirrorPending;
      return s;
    } catch (e) { return defaultState(); }
  }
  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  var state = load();
  var run = {
    phase: 'shield', shields: [], shieldIdx: 0, turns: 0, maxTurns: 0,
    fog: false, hintVisible: true, errors: 0, talentOk: false, mirror: false,
    busy: false, fogCleared: false
  };

  function $(id) { return document.getElementById(id); }
  function setStatus(text, tone) {
    var el = $('statusLine');
    el.className = 'status-line' + (tone ? ' ' + tone : '');
    el.innerHTML = '<span class="dot"></span><span>' + text + '</span>';
  }
  function setBadge(text) { $('sceneBadge').textContent = text || ''; }
  function renderIcons() {
    document.querySelectorAll('[data-ico]').forEach(function (el) { el.innerHTML = icon(el.getAttribute('data-ico')); });
    $('brandIcon').innerHTML = icon('compass');
    $('cycleRing').innerHTML = cycleRingSvg();
  }
  function renderTop() {
    $('statCombo').textContent = state.combo;
    $('statStars').textContent = state.stars;
    $('statLevel').textContent = Math.min(state.level + 1, LEVELS.length) + '/' + LEVELS.length;
    var bag = $('bagList');
    bag.innerHTML = ['normal', 'king', 'prism'].map(function (k) {
      return '<div class="bag-row">' + ballSvg(k) + '<span>' + BALLS[k].name + '</span><strong>×' + state.balls[k] + '</strong></div>';
    }).join('');
    var lucky = $('luckyBox');
    if (state.luckyNext || state.mirrorPending) {
      lucky.className = 'lucky active';
      lucky.innerHTML = (state.luckyNext ? '幸运一刻：下一次必出异色<br>' : '') +
        (state.mirrorPending ? '10 亿之镜：下一朵云相克反转一格' : '');
    } else {
      lucky.className = 'lucky';
      lucky.textContent = '连抓 3 次触发「幸运一刻」，必出异色。';
    }
    $('dexSummary').textContent = '已收录 ' + Object.keys(state.dex).length + ' / ' + LEVELS.length + ' 只云中精灵';
    $('recentList').innerHTML = state.recent.length
      ? state.recent.slice(0, 4).map(function (r) {
          var cls = r.variant === 'shiny' ? 'shiny' : r.variant === 'alt' ? 'alt' : '';
          var txt = r.variant === 'shiny' ? '炫彩' : r.variant === 'alt' ? '异色' : '普通';
          return '<div class="recent-item"><span>' + r.name + '</span><span class="pill ' + cls + '">' + txt + '</span></div>';
        }).join('')
      : '<p class="side-hint">还没有收服记录，去破开第一朵云吧。</p>';
  }
  function renderFloaters() {
    var html = '';
    var conf = [[8, 24, 72, 26], [72, 14, 56, 20], [82, 68, 84, 28], [12, 74, 60, 22]];
    conf.forEach(function (c, i) {
      html += '<span class="mini-cloud" style="left:' + c[0] + '%;top:' + c[1] + '%;width:' + c[2] + 'px;height:' + c[3] + 'px;animation-delay:' + (i * 1.2) + 's"></span>';
    });
    $('sceneFloaters').innerHTML = html;
  }
  function renderTurns() {
    var out = '';
    for (var i = 0; i < run.maxTurns; i++) out += '<span class="turn-dot' + (i >= run.turns ? ' used' : '') + '"></span>';
    $('turnDots').innerHTML = out;
  }

  /* ---------- 关卡流程 ---------- */
  function startLevel(idx) {
    if (idx >= LEVELS.length) { showFinish(); return; }
    state.level = idx;
    save();
    var lv = LEVELS[idx];
    run.phase = 'shield';
    run.shields = [lv.elem];
    if (lv.extra) run.shields.push(lv.extra);
    if (lv.third) run.shields.push(lv.third);
    run.shieldIdx = 0;
    run.maxTurns = lv.finale ? 6 : (run.shields.length > 1 ? 5 : 4);
    run.turns = run.maxTurns;
    run.fog = !!lv.fog;
    run.fogCleared = false;
    run.hintVisible = !!lv.hint;
    run.errors = 0;
    run.talentOk = false;
    run.busy = false;
    run.mirror = !!state.mirrorPending;
    state.mirrorPending = false;
    save();
    $('levelTag').textContent = lv.tag;
    $('levelTitle').textContent = lv.title;
    setBadge(run.mirror ? '10 亿之镜 · 相克反转一格' : (state.luckyNext ? '幸运一刻 · 必出异色' : ''));
    renderTop();
    renderTurns();
    renderShield('观察云朵的颜色与花纹，在罗盘上选它能被哪一种属性击破。');
  }

  function renderShield(statusText) {
    run.phase = 'shield';
    var lv = LEVELS[state.level];
    var cur = run.shields[run.shieldIdx];
    var wrap = '<div class="cloud-wrap' + (run.fog ? ' foggy' : '') + '" id="cloudWrap">' +
      cloudSvg(cur, false, run.mirror) + (run.fog ? '<div class="fog-layer"></div>' : '') + '</div>';
    $('sceneCenter').innerHTML = wrap;
    var skills = ORDER.map(function (k, i) {
      var a = -Math.PI / 2 + i * Math.PI * 2 / ORDER.length;
      var x = 50 + Math.cos(a) * 36, y = 50 + Math.sin(a) * 36;
      var hint = run.hintVisible ? '克 ' + ELEMENTS[ORDER[(ORDER.indexOf(k) + 1) % ORDER.length]].name : '记忆作答';
      return '<button type="button" class="skill-btn' + (run.hintVisible ? '' : ' hint-off') + '" data-skill="' + k + '" ' +
        'style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%;background:' + ELEMENTS[k].color + '" ' +
        'title="使用' + ELEMENTS[k].skill + '">' + icon(ELEMENTS[k].icon) +
        '<span class="s-name">' + ELEMENTS[k].name + '</span><span class="s-hint">' + hint + '</span></button>';
    }).join('');
    var fogBtn = run.fog && !run.fogCleared
      ? '<button type="button" class="btn btn-soft fog-btn" id="btnFog">拂开云雾（消耗 1 回合）</button>'
      : '';
    var veil = run.fog && !run.fogCleared ? '云面浮着一层雾，但花纹仍能隐约辨认；也可拂雾看清。' : '花纹线索：' + ELEMENTS[cur].motif + '纹，云色偏' + ELEMENTS[cur].desc + '。';
    $('controls').innerHTML =
      '<div class="controls-title"><span class="step">1</span>选对属性技能，击破云盾' +
      (run.shields.length > 1 ? '（第 ' + (run.shieldIdx + 1) + ' / ' + run.shields.length + ' 朵）' : '') + '</div>' +
      '<div class="compass-layout"><div class="compass">' +
      '<div class="compass-core">' + icon('compass') + '<span>' + (run.mirror ? '镜中反转' : '相克罗盘') + '</span></div>' +
      skills + '</div>' +
      '<div class="compass-side"><div class="observe-card"><b>云朵观察</b>' + veil +
      '<br><span class="hint-tag">' + (run.hintVisible ? '本关显示克制提示' : '本关隐藏提示 · 凭记忆') + '</span></div>' + fogBtn + '</div></div>';
    setStatus(statusText || '按顺序选技能破盾，选错会消耗回合并起雾干扰。');
    $('controls').querySelectorAll('[data-skill]').forEach(function (b) {
      b.addEventListener('click', function () { useSkill(b.getAttribute('data-skill')); });
    });
    var fb = $('btnFog');
    if (fb) fb.addEventListener('click', function () {
      if (run.turns <= 1) { setStatus('回合不够拂雾了，直接凭花纹判断吧。', 'bad'); return; }
      run.turns -= 1; run.fog = false; run.fogCleared = true;
      renderTurns(); renderShield('云雾散开，' + ELEMENTS[run.shields[run.shieldIdx]].name + '系花纹清晰可见。', 'good');
    });
  }

  function useSkill(skillElem) {
    if (run.busy || run.phase !== 'shield') return;
    var cur = run.shields[run.shieldIdx];
    var correct = run.mirror ? mirrorSkill(cur) : ORDER[(ORDER.indexOf(cur) - 1 + ORDER.length) % ORDER.length];
    run.turns -= 1;
    renderTurns();
    if (skillElem === correct) {
      run.busy = true;
      var cw = $('cloudWrap');
      if (cw) { cw.classList.add('hit'); cw.innerHTML = cloudSvg(cur, true, run.mirror); }
      burst('hit');
      setStatus(ELEMENTS[skillElem].skill + '命中！' + ELEMENTS[cur].name + '系云盾应声裂开。', 'good');
      setTimeout(function () {
        run.busy = false;
        run.shieldIdx += 1;
        if (run.shieldIdx < run.shields.length) {
          renderShield('还有一朵云！继续观察新的颜色与花纹。');
        } else {
          renderTalent();
        }
      }, 520);
    } else {
      run.errors += 1;
      var cw2 = $('cloudWrap');
      if (cw2) cw2.classList.add('hit');
      setTimeout(function () { var x = $('cloudWrap'); if (x) x.classList.remove('hit'); }, 420);
      var disturb = '';
      if (run.turns > 0) {
        if (Math.random() < .55 && !run.fogCleared) { run.fog = true; disturb = ' 云海起雾，视线变模糊了。'; }
        else { disturb = ' 云朵被震得飘远了半步。'; }
      }
      var clue = run.hintVisible
        ? '提示：' + ELEMENTS[correct].skill + '才能击破' + ELEMENTS[cur].name + '系云盾。'
        : '记住相克环：' + ELEMENTS[ORDER[(ORDER.indexOf(cur) - 1 + ORDER.length) % ORDER.length]].name +
          '克' + ELEMENTS[cur].name + (run.mirror ? '（镜中反转）' : '') + '。';
      if (run.turns <= 0) {
        renderShield('回合耗尽，这朵云飘走了。', 'bad');
        setTimeout(function () { showRetry('回合用完了', clue); }, 500);
      } else {
        renderShield(ELEMENTS[skillElem].skill + '没能破盾，消耗 1 回合。' + disturb + clue, 'bad');
      }
    }
  }

  function renderTalent() {
    run.phase = 'talent';
    var lv = LEVELS[state.level];
    $('sceneCenter').innerHTML = '<div class="spirit-wrap reveal" id="spiritReveal">' + spiritSvg(lv) + '</div>';
    setBadge(MOODS[lv.mood].label + ' · ' + lv.name);
    var opts = ['great', 'good', 'plain'].map(function (t) {
      return '<button type="button" class="choice-card" data-talent="' + t + '">' +
        '<span class="c-title"><span class="c-swatch" style="background:' +
        (t === 'great' ? '#ffe5a3' : t === 'good' ? '#bcebd6' : '#d9c8f4') + '"></span>' + TALENTS[t].name + '</span>' +
        '<span class="c-desc">' + TALENTS[t].note + '</span></button>';
    }).join('');
    $('controls').innerHTML =
      '<div class="controls-title"><span class="step">2</span>读表情与提示词，判断它的天分</div>' +
      '<div class="clue-box"><div class="clue-face"><svg viewBox="55 78 120 68" fill="none">' + faceSvg(lv.mood, 1) + '</svg></div>' +
      '<div class="clue-text"><b>' + lv.name + ' · ' + ELEMENTS[lv.elem].name + '系 · ' + MOODS[lv.mood].label + '</b>' +
      lv.clue + '</div></div>' +
      '<div class="choice-grid">' + opts + '</div>';
    setStatus('看清它的眼神与线索，再决定要不要押上稀有的云彩棱镜球。');
    $('controls').querySelectorAll('[data-talent]').forEach(function (b) {
      b.addEventListener('click', function () { chooseTalent(b.getAttribute('data-talent')); });
    });
  }

  function chooseTalent(pick) {
    if (run.phase !== 'talent') return;
    var lv = LEVELS[state.level];
    run.talentOk = pick === lv.talent;
    renderBall(run.talentOk
      ? '洞察准确！它确实是「' + TALENTS[lv.talent].name + '」，现在选一颗合适的球。'
      : '看走眼啦，其实是「' + TALENTS[lv.talent].name + '」。亡羊补牢，挑球要谨慎。', run.talentOk ? 'good' : 'bad');
  }

  function renderBall(statusText, tone) {
    run.phase = 'ball';
    var opts = ['normal', 'king', 'prism'].map(function (k) {
      return '<button type="button" class="choice-card ball-card" data-ball="' + k + '"' +
        (state.balls[k] <= 0 ? ' disabled' : '') + '>' +
        '<span class="ball-ico">' + ballSvg(k) + '</span>' +
        '<span class="c-title">' + BALLS[k].name + '</span>' +
        '<span class="c-desc">' + BALLS[k].desc + '</span>' +
        '<span class="c-count">剩余 ×' + state.balls[k] + '</span></button>';
    }).join('');
    $('controls').innerHTML =
      '<div class="controls-title"><span class="step">3</span>下注球种，收服云中精灵</div>' +
      '<div class="choice-grid">' + opts + '</div>';
    setStatus(statusText, tone);
    $('controls').querySelectorAll('[data-ball]').forEach(function (b) {
      b.addEventListener('click', function () { throwBall(b.getAttribute('data-ball')); });
    });
  }

  function throwBall(type) {
    if (run.phase !== 'ball' || run.busy) return;
    if (state.balls[type] <= 0) { setStatus('这颗球已经用完啦。', 'bad'); return; }
    run.busy = true;
    state.balls[type] -= 1;
    save();
    renderTop();
    var lv = LEVELS[state.level];
    $('sceneCenter').innerHTML = '<div class="ball-wrap">' + ballSvg(type) + '</div>';
    setBadge('投掷中…');
    setStatus('咕噜球划过云海，轻轻晃了一下……');
    setTimeout(function () {
      var variant = 'normal';
      if (type === 'prism') variant = 'shiny';
      else if (type === 'king') variant = 'alt';
      if (state.luckyNext || lv.lucky) variant = variant === 'shiny' ? 'shiny' : 'alt';
      var best = lv.talent === 'great' ? 'prism' : lv.talent === 'good' ? 'king' : 'normal';
      var optBall = type === best || (lv.talent === 'great' && type === 'prism');
      var stars = Math.max(1, 3 - run.errors - (run.talentOk ? 0 : 1) - (optBall ? 0 : 1));
      var gain = 20 + stars * 10 + (variant === 'shiny' ? 30 : variant === 'alt' ? 15 : 0);
      state.stars += gain;
      state.combo = stars >= 2 ? state.combo + 1 : 0;
      state.luckyNext = state.combo >= 3;
      var prev = state.dex[lv.name];
      state.dex[lv.name] = {
        variant: variant === 'shiny' || (prev && prev.variant === 'shiny') ? 'shiny'
          : variant === 'alt' || (prev && prev.variant === 'alt') ? 'alt' : 'normal',
        count: (prev ? prev.count : 0) + 1, elem: lv.elem
      };
      state.recent.unshift({ name: lv.name, variant: variant });
      state.recent = state.recent.slice(0, 12);
      if (state.level % 2 === 1) {
        state.balls.normal += 2;
        state.balls.king += 1;
        if (state.level >= 5) state.balls.prism += 1;
      }
      save();
      run.busy = false;
      run.phase = 'done';
      $('sceneCenter').innerHTML = '<div class="spirit-wrap reveal">' + spiritSvg(lv, variant) + '</div>';
      setBadge(variant === 'shiny' ? '炫彩出货' : variant === 'alt' ? '异色奇遇' : '收服成功');
      burst(variant === 'shiny' ? 'shiny' : 'hit');
      renderTop();
      var openMedal = variant === 'shiny' && Math.random() < .25;
      var openMirror = type === 'king' && Math.random() < .15 && state.level < LEVELS.length - 1;
      if (openMirror) state.mirrorPending = true;
      save();
      renderTop();
      setTimeout(function () {
        showResult(lv, type, variant, stars, gain, optBall, openMedal, openMirror);
      }, 620);
    }, 1200);
  }

  /* ---------- 弹窗 ---------- */
  function openModal(html) {
    var root = $('modalRoot');
    root.innerHTML = '<div class="modal">' + html + '</div>';
    root.hidden = false;
  }
  function closeModal() {
    $('modalRoot').hidden = true;
    $('modalRoot').innerHTML = '';
  }
  $('modalRoot').addEventListener('click', function (e) {
    if (e.target === $('modalRoot')) closeModal();
  });

  function showResult(lv, ball, variant, stars, gain, optBall, openMedal, openMirror) {
    var vName = variant === 'shiny' ? '炫彩' : variant === 'alt' ? '异色' : '普通';
    var badgeCls = variant === 'shiny' ? 'shiny' : variant === 'alt' ? 'alt' : '';
    var starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    var notes = [];
    notes.push('洞察：' + (run.talentOk ? '准确判断天分' : '看错了天分'));
    notes.push('球种：' + (optBall ? '与天分匹配，性价比最佳' : '与天分不完全匹配'));
    notes.push('破盾失误：' + run.errors + ' 次');
    if (state.luckyNext) notes.push('连抓达成，下一次进入「幸运一刻」必出异色');
    if (openMirror) notes.push('触发「10 亿之镜」：下一朵云相克反转一格');
    var html =
      '<span class="result-badge ' + badgeCls + '">' + vName + ' · ' + lv.name + '</span>' +
      '<h2>' + (variant === 'shiny' ? '炫彩爆发，许愿星亮了！' : variant === 'alt' ? '异色奇遇，它愿意跟着你' : '收服成功，云海又多一位伙伴') + '</h2>' +
      '<p class="sub">用 ' + BALLS[ball].name + ' 在「' + lv.tag + '」完成捕获</p>' +
      '<div class="result-art"><div class="rays"></div><div class="spirit-wrap">' + spiritSvg(lv, variant) + '</div></div>' +
      '<div class="stars-row">' + starStr + '</div>' +
      '<div class="result-detail">许愿星 +' + gain + '　｜　当前累计 ' + state.stars + '<br>' + notes.join('<br>') + '</div>' +
      '<div class="modal-actions">' +
      (openMedal ? '<button type="button" class="btn btn-primary" id="btnMedal">进入拾忆之境</button>' : '') +
      '<button type="button" class="btn btn-ghost" data-open="codex">看图鉴</button>' +
      '<button type="button" class="btn btn-primary" id="btnNext">' +
      (state.level + 1 >= LEVELS.length ? '完成全部 12 云' : '前往下一朵云') + '</button>' +
      '</div>';
    openModal(html);
    var bn = $('btnNext');
    if (bn) bn.addEventListener('click', function () { closeModal(); startLevel(state.level + 1); });
    var bm = $('btnMedal');
    if (bm) bm.addEventListener('click', function () { showMedal(lv); });
  }

  function showMedal(lv) {
    var voice = '铃音', size = '圆滚滚';
    function draw() {
      openModal(
        '<h2>拾忆之境 · 定制声音奖牌</h2>' +
        '<p class="sub">「' + lv.name + '」把一段回忆交给了你，为它挑一个声音与体型，刻进奖牌。</p>' +
        '<div class="medal-box">' + medalSvg(voice, size) +
        '<div><b>' + lv.name + ' · 拾忆奖牌</b><p class="sub" style="margin:6px 0 0">声音：' + voice + '　体型：' + size + '</p></div></div>' +
        '<div class="controls-title">声音</div><div class="medal-opts" id="optVoice">' +
        ['铃音', '咕噜', '星光回响'].map(function (v) {
          return '<button type="button" class="chip' + (v === voice ? ' on' : '') + '" data-v="' + v + '">' + v + '</button>';
        }).join('') + '</div>' +
        '<div class="controls-title">体型</div><div class="medal-opts" id="optSize">' +
        ['圆滚滚', '轻巧', '小小只'].map(function (v) {
          return '<button type="button" class="chip' + (v === size ? ' on' : '') + '" data-s="' + v + '">' + v + '</button>';
        }).join('') + '</div>' +
        '<div class="modal-actions"><button type="button" class="btn btn-primary" id="btnMedalDone">收好奖牌</button></div>'
      );
      $('modalRoot').querySelectorAll('[data-v]').forEach(function (b) {
        b.addEventListener('click', function () { voice = b.getAttribute('data-v'); draw(); });
      });
      $('modalRoot').querySelectorAll('[data-s]').forEach(function (b) {
        b.addEventListener('click', function () { size = b.getAttribute('data-s'); draw(); });
      });
      $('btnMedalDone').addEventListener('click', function () {
        closeModal();
        startLevel(state.level + 1);
      });
    }
    draw();
  }

  function showRetry(title, clue) {
    openModal(
      '<h2>' + title + '</h2>' +
      '<p class="sub">' + clue + ' 重新挑战不会消耗咕噜球。</p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary" id="btnRetry">再试一次</button></div>'
    );
    $('btnRetry').addEventListener('click', function () { closeModal(); startLevel(state.level); });
  }

  function showFinish() {
    openModal(
      '<span class="result-badge shiny">共绘祈愿 · 全部通关</span>' +
      '<h2>十二朵云，都被你温柔记住了</h2>' +
      '<p class="sub">从观云识属性，到记住相克环、读表情、押球种，你已经是一位合格的追忆云彩守路人。</p>' +
      '<div class="result-detail">累计许愿星：' + state.stars + '<br>图鉴收录：' + Object.keys(state.dex).length + ' / ' + LEVELS.length +
      '<br>最长连抓：' + state.combo + '</div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-open="codex">查看图鉴</button>' +
      '<button type="button" class="btn btn-primary" id="btnAgain">重开一轮</button></div>'
    );
    $('btnAgain').addEventListener('click', function () {
      state = defaultState(); save(); closeModal(); startLevel(0);
    });
  }

  function showCodex() {
    var cells = LEVELS.map(function (lv) {
      var d = state.dex[lv.name];
      if (!d) return '<div class="codex-cell locked"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="26" fill="#e8e0eb" stroke="' + INK + '" stroke-width="3"/><text x="40" y="47" text-anchor="middle" font-size="20" font-weight="900" fill="' + INK + '">?</text></svg><div class="cn">？？？</div><div class="ct">尚未收服</div></div>';
      var tag = d.variant === 'shiny' ? '炫彩' : d.variant === 'alt' ? '异色' : '普通';
      return '<div class="codex-cell">' + spiritSvg(lv, d.variant) +
        '<div class="cn">' + lv.name + '</div><div class="ct">' + ELEMENTS[lv.elem].name + '系 · ' + tag + ' ×' + d.count + '</div></div>';
    }).join('');
    openModal(
      '<h2>云海图鉴</h2><p class="sub">已收录 ' + Object.keys(state.dex).length + ' / ' + LEVELS.length +
      ' 只云中精灵。炫彩与异色会永久记录在图鉴里。</p>' +
      '<div class="codex-grid">' + cells + '</div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary" id="btnCloseCodex">返回云海</button></div>'
    );
    $('btnCloseCodex').addEventListener('click', closeModal);
  }

  function showRules() {
    openModal(
      '<h2>玩法说明</h2>' +
      '<p class="sub">《云朵记忆：破盾识灵》是一款免登录即玩的云中精灵推理小游戏，共 12 关递进。</p>' +
      '<ol class="rule-list">' +
      '<li><b>观云破盾</b>：云朵的颜色与花纹对应六系属性。按「相克环」在罗盘上选能克它的技能击破云盾；前 4 关显示提示，之后靠记忆，第 4 关起会出现雾气与双云。</li>' +
      '<li><b>读表情推天分</b>：盾破后露出精灵的表情与提示词，判断它是「了不起的天分 / 不错的天分 / 平平无奇」。</li>' +
      '<li><b>下注球种</b>：了不起配云彩棱镜球（炫彩）、不错配国王球（异色）、平平无奇用普通球最划算。押错虽能收服，但星级下降。</li>' +
      '<li><b>奇遇与彩蛋</b>：连抓 3 次触发「幸运一刻」必出异色；炫彩有机会进入「拾忆之境」定制声音奖牌；国王球有机会开启「10 亿之镜」，下一朵云相克反转一格。</li>' +
      '<li><b>计分</b>：每关 3 星取决于破盾失误、天分洞察与球种匹配；许愿星与图鉴自动存在本机。</li>' +
      '</ol>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary" id="btnCloseRules">开始破盾</button></div>'
    );
    $('btnCloseRules').addEventListener('click', closeModal);
  }

  /* ---------- 事件绑定与初始化 ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open]');
    if (!t) return;
    var kind = t.getAttribute('data-open');
    if (kind === 'codex') showCodex();
    else if (kind === 'rules') showRules();
  });
  $('btnReset').addEventListener('click', function () {
    openModal(
      '<h2>重新开始？</h2><p class="sub">将清空本机进度、图鉴与背包，回到第 1 朵云。</p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" id="btnCancelReset">再想想</button>' +
      '<button type="button" class="btn btn-primary" id="btnConfirmReset">确认重开</button></div>'
    );
    $('btnCancelReset').addEventListener('click', closeModal);
    $('btnConfirmReset').addEventListener('click', function () {
      state = defaultState(); save(); closeModal(); startLevel(0);
    });
  });
  window.addEventListener('resize', resizeCanvas);

  renderIcons();
  renderFloaters();
  startLevel(state.level);
})();
