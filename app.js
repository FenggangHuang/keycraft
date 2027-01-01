/* ============================================================
 * KeyCraft app.js — 输入捕获 / 计时 / WPM 引擎 / 课程 / 游戏 / 进度
 * 无框架、无构建：全局 keydown 捕获物理键盘。
 * ============================================================ */
(function () {
  'use strict';

  var D = window.KC_DATA;
  var $app = document.getElementById('app');

  /* ---------------- 小工具 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); return n; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function fmt(n) { return Math.round(n).toString(); }
  function pct(n) { return Math.round(n * 100) + '%'; }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function todayStr() { var d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function isYesterday(s) {
    var d = new Date(); d.setDate(d.getDate() - 1);
    var y = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    return s === y;
  }

  /* ---------------- 音效（WebAudio 合成，无外部资源） ---------------- */
  var Sound = {
    ctx: null, enabled: true,
    ensure: function () {
      if (!this.ctx) {
        try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; }
      }
    },
    beep: function (freq, dur, type, vol) {
      if (!this.enabled) return;
      this.ensure();
      if (!this.ctx) return;
      try {
        var o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = type || 'sine';
        o.frequency.value = freq;
        g.gain.setValueAtTime(vol || 0.05, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
        o.connect(g); g.connect(this.ctx.destination);
        o.start(); o.stop(this.ctx.currentTime + dur);
      } catch (e) { /* ignore */ }
    },
    key: function () { this.beep(520, 0.05, 'triangle', 0.035); },
    bad: function () { this.beep(150, 0.12, 'sawtooth', 0.05); },
    kill: function () { this.beep(760, 0.08, 'square', 0.04); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) {
      setTimeout(function () { Sound.beep(f, 0.12, 'triangle', 0.05); }, i * 90); }); }
  };

  /* ---------------- 本地存档 ---------------- */
  var STORE_KEY = 'keycraft_v1';
  function defaultState() {
    return {
      version: 1,
      lessons: {},            // {lessonId: {wpm, acc, completedAt}}
      best: { wpm: 0, acc: 0 },
      xp: 0,
      streak: { days: 0, last: null },
      keyStats: {},           // {char: {hit: n, miss: n}}  —— 错键热力图
      sessions: 0,
          sound: true
    };
  }
  var state;
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      state = raw ? Object.assign(defaultState(), JSON.parse(raw)) : defaultState();
      if (!state.lessons) state.lessons = {};
      if (!state.keyStats) state.keyStats = {};
    } catch (e) { state = defaultState(); }
    Sound.enabled = state.sound !== false;
  }

  function addXP(amount) {
    state.xp += amount;
    var t = todayStr();
    if (state.streak.last !== t) {
      state.streak.days = isYesterday(state.streak.last) ? state.streak.days + 1 : 1;
      state.streak.last = t;
    }
  }
  function recordKeyStat(ch, hit) {
    if (!ch) return;
    var s = state.keyStats[ch] || (state.keyStats[ch] = { hit: 0, miss: 0 });
    if (hit) s.hit += 1; else s.miss += 1;
  }

  /* ---------------- 键盘 DOM ---------------- */
  // 物理 code -> 虚拟键元素 的映射
  var codeToEl = {};
  var charToCode = {};
  // 物理 code -> 主档/上档字符（忽略 CapsLock，完全以 Shift 为准）
  var codeToMain = {};
  var codeToShift = {};

  var HOME_KEYS = { KeyA: 1, KeyS: 1, KeyD: 1, KeyF: 1, KeyJ: 1, KeyK: 1, KeyL: 1, Semicolon: 1, Space: 1 };

  function buildKeyboard(container) {
    clear(container);
    var kb = el('div', 'keyboard');
    codeToEl = {}; charToCode = {};

    D.ROWS.forEach(function (row, ri) {
      var rowEl = el('div', 'kb-row');
      row.forEach(function (key) {
        var k = el('div', 'kb-key f-' + key.f);
        var code;
        if (key.id === 'Backspace') code = 'Backspace';
        else if (key.id === 'Tab') code = 'Tab';
        else if (key.id === 'CapsLock') code = 'CapsLock';
        else if (key.id === 'Enter') code = 'Enter';
        else if (key.id === 'ShiftLeft') code = 'ShiftLeft';
        else if (key.id === 'ShiftRight') code = 'ShiftRight';
        else if (key.m === '\\') code = 'Backslash';
        else if (key.m === '`') code = 'Backquote';
        else if (key.m === '-') code = 'Minus';
        else if (key.m === '=') code = 'Equal';
        else if (key.m === '[') code = 'BracketLeft';
        else if (key.m === ']') code = 'BracketRight';
        else if (key.m === ';') code = 'Semicolon';
        else if (key.m === "'") code = 'Quote';
        else if (key.m === ',') code = 'Comma';
        else if (key.m === '.') code = 'Period';
        else if (key.m === '/') code = 'Slash';
        else if (/^[0-9]$/.test(key.m)) code = 'Digit' + key.m;
        else if (/^[a-z]$/.test(key.m)) code = 'Key' + key.m.toUpperCase();
        else code = null;

        if (key.s) {
          k.appendChild(el('span', 'sym', key.s));
          k.appendChild(el('span', 'lbl', key.m || ''));
        } else if (key.id) {
          k.classList.add('wide');
          k.textContent = ({ Backspace: '⌫', Tab: 'Tab', CapsLock: 'Caps', Enter: 'Enter ⏎',
                             ShiftLeft: 'Shift', ShiftRight: 'Shift' })[key.id] || key.id;
        } else {
          k.appendChild(el('span', 'sym', key.s));
          k.appendChild(el('span', 'lbl', key.m || ''));
        }
        var width = Math.round(46 * key.w + 7 * (key.w - 1));
        k.style.width = width + 'px';

        if (HOME_KEYS[code]) k.classList.add('home');
        if (code) {
          codeToEl[code] = k;
          if (key.m) codeToMain[code] = key.m;
          if (key.s) codeToShift[code] = key.s;
        }
        if (key.m) charToCode[key.m] = code;
        if (key.s) charToCode[key.s] = code;
        rowEl.appendChild(k);
      });
      kb.appendChild(rowEl);
    });

    // 空格行
    var spaceRow = el('div', 'kb-row');
    var sp = el('div', 'kb-space', 'Space（拇指）');
    sp.dataset.code = 'Space';
    codeToEl['Space'] = sp;
    charToCode[' '] = 'Space';
    spaceRow.appendChild(sp);
    kb.appendChild(spaceRow);

    container.appendChild(kb);

    // 指法图例
    var legend = el('div', 'finger-legend');
    [['LP', '左小指'], ['LR', '左无名'], ['LM', '左中指'], ['LI', '左食指'],
     ['RI', '右食指'], ['RM', '右中指'], ['RR', '右无名'], ['RP', '右小指']].forEach(function (p) {
      var s = el('span', null);
      var dot = el('i'); dot.style.background = 'var(--f-' + p[0] + ')';
      s.appendChild(dot); s.appendChild(document.createTextNode(p[1]));
      legend.appendChild(s);
    });
    container.appendChild(legend);
  }

  function kbClearMarks() {
    Object.keys(codeToEl).forEach(function (code) {
      codeToEl[code].classList.remove('next', 'pressed', 'wrong');
    });
  }
  // 下档字符集合（其余可打印字符需要 Shift）
  var UNSHIFTED = {};
  ('abcdefghijklmnopqrstuvwxyz0123456789`-=[]\\;\',./ ').split('').forEach(function (c) { UNSHIFTED[c] = 1; });
  function kbMarkChar(ch, cls) {
    var code = charToCode[ch];
    if (!code) return;
    codeToEl[code].classList.add(cls);
    // 需要 Shift 的字符（大写/上档符号）同时高亮对侧 Shift
    if (!UNSHIFTED[ch]) {
      var finger = D.CHAR_FINGER[ch];
      var shiftCode = (finger && finger[0] === 'L') ? 'ShiftRight' : 'ShiftLeft';
      if (codeToEl[shiftCode]) codeToEl[shiftCode].classList.add(cls);
    }
  }
  function kbFlash(code, type) {
    var k = codeToEl[code];
    if (!k) return;
    k.classList.add(type);
    setTimeout(function () { k.classList.remove(type); }, 180);
  }

  // 错键热力图（按每字符 miss 率）
  function renderHeatmap(container) {
    buildKeyboard(container);
    Object.keys(state.keyStats).forEach(function (ch) {
      var st = state.keyStats[ch];
      var total = st.hit + st.miss;
      var rate = total ? st.miss / total : 0;
      var code = charToCode[ch];
      if (!code || !codeToEl[code]) return;
      var level = 0;
      if (st.miss >= 12 && rate >= 0.18) level = 3;
      else if (st.miss >= 6 && rate >= 0.12) level = 2;
      else if (st.miss >= 2 && rate >= 0.07) level = 1;
      if (level) codeToEl[code].classList.add('heat' + level);
    });
  }

  /* ============================================================
   * 打字引擎：TypingRun
   * mode: 'lesson' | 'test' | 'drill'
   * opts: { title, desc, text, durationMs(可选，限时), onFinish(summary) }
   * ============================================================ */
  function TypingRun(container, opts) {
    this.container = container;
    this.opts = opts;
    this.text = opts.text;
    this.pos = 0;
    this.started = false;
    this.finished = false;
    this.tStart = 0;
    this.tEnd = 0;
    this.durationMs = opts.durationMs || 0;
    this.totalPresses = 0;
    this.correctFirst = 0;      // 每个位置第一次正确 —— WPM 用
    this.firstOk = new Array(this.text.length).fill(false);
    this.errors = 0;            // 错误击键总数（含重复错）
    this.keyHits = {};
    this.keyMiss = {};
    this.buckets = [];          // 每秒 {c, t}
    this.timerUI = null;
    this.raf = null;
    this._keyHandler = null;
    this.render();
  }

  TypingRun.prototype.charVisible = function (ch) {
    return ch === ' ' ? '\u00A0' : ch;
  };

  TypingRun.prototype.render = function () {
    var self = this;
    clear(this.container);
    var wrap = el('div', 'view typing-view');

    // 头部：标题 + 实时统计
    var head = el('div', 'run-header');
    head.appendChild(el('span', 'run-title', this.opts.title || '打字练习'));
    var spacer = el('span', 'spacer');
    head.appendChild(spacer);
    var stats = el('div', 'live-stats');
    var chipTime = el('span', 'chip'); chipTime.innerHTML = '⏱ <b>0.0s</b>';
    var chipWpm = el('span', 'chip good'); chipWpm.innerHTML = '⚡ <b>0</b> WPM';
    var chipAcc = el('span', 'chip'); chipAcc.innerHTML = '🎯 <b>100%</b>';
    var chipErr = el('span', 'chip bad'); chipErr.innerHTML = '✗ <b>0</b>';
    stats.appendChild(chipTime); stats.appendChild(chipWpm); stats.appendChild(chipAcc); stats.appendChild(chipErr);
    head.appendChild(stats);
    var btnQuit = el('button', 'btn small ghost', '退出 (Esc)');
    btnQuit.addEventListener('click', function () {
      self.destroy(null);
      if (self.opts.onQuit) self.opts.onQuit();
    });
    head.appendChild(btnQuit);
    wrap.appendChild(head);

    // 教练条
    var coach = el('div', 'coach');
    var nextKeyBox = el('span', 'next-key', '—');
    coach.appendChild(nextKeyBox);
    var fingerBox = el('span', null);
    fingerBox.innerHTML = '用 <span class="finger-name">—</span> 敲击';
    coach.appendChild(fingerBox);
    var tip = el('span', 'tip', this.opts.desc || '保持节奏，错了就退格改正。');
    coach.appendChild(tip);
    wrap.appendChild(coach);
    this.coachKey = nextKeyBox;
    this.coachFinger = $('.finger-name', fingerBox);

    // 文本舞台
    var stage = el('div', 'text-stage');
    stage.tabIndex = 0;
    var win = el('div', 'text-window');
    var spans = [];
    for (var i = 0; i < this.text.length; i++) {
      var s = el('span', 'ch', this.charVisible(this.text[i]));
      if (this.text[i] === ' ') s.classList.add('pending-space');
      win.appendChild(s);
      spans.push(s);
    }
    var cursor = el('span', 'cursor');
    win.appendChild(cursor);
    stage.appendChild(win);
    var overlay = el('div', 'stage-overlay');
    overlay.innerHTML = '<div class="big">点击此处或直接敲下任意字符键开始</div><div class="hint">' +
      (this.durationMs ? '限时 ' + (this.durationMs / 1000) + ' 秒 · 时间到自动结束' : '完成全文后自动结束') +
      ' · 按 Esc 退出 · Tab 可重新开始</div>';
    stage.appendChild(overlay);
    win.addEventListener('click', function () { overlay.style.display = 'none'; });
    stage.addEventListener('click', function () {
      overlay.style.display = 'none';
    });
    wrap.appendChild(stage);

    var hint = el('div', 'restart-hint');
    hint.innerHTML = '快捷键：<kbd>Tab</kbd> 重新开始 · <kbd>Esc</kbd> 退出练习 · 退格 <kbd>⌫</kbd> 修改错误';
    wrap.appendChild(hint);

    // 键盘
    var kbWrap = el('div', 'keyboard-wrap');
    buildKeyboard(kbWrap);
    wrap.appendChild(kbWrap);

    this.container.appendChild(wrap);
    this.els = { stage: stage, win: win, spans: spans, cursor: cursor, overlay: overlay,
                 chipTime: chipTime, chipWpm: chipWpm, chipAcc: chipAcc, chipErr: chipErr,
                 kbWrap: kbWrap, coach: coach };

    this.positionCursor();
    this.updateCoach();
    this.attachKeys();
  };

  TypingRun.prototype.positionCursor = function () {
    var win = this.els.win;
    var winRect = win.getBoundingClientRect();
    var lineH = 38;
    var spans = this.els.spans;
    var span, atEnd = this.pos >= spans.length;
    if (atEnd) {
      span = spans[spans.length - 1];
    } else {
      span = this.els.spans[this.pos];
    }
    var rect = span.getBoundingClientRect();
    var absTop = rect.top - winRect.top + win.scrollTop;
    var absLeft = atEnd ? (rect.right - winRect.left + win.scrollLeft) : (rect.left - winRect.left + win.scrollLeft);

    // 保持当前行位于 3 行窗口的中间一行
    var desiredScroll = Math.max(0, absTop - lineH);
    win.scrollTop = desiredScroll;
    absTop = rect.top - winRect.top + win.scrollTop;

    this.els.cursor.style.left = absLeft + 'px';
    this.els.cursor.style.top = (absTop + 2) + 'px';
  };

  TypingRun.prototype.updateCoach = function () {
    if (this.finished || this.pos >= this.text.length) {
      this.coachKey.textContent = '✓';
      this.coachFinger.textContent = '完成';
      kbClearMarks();
      return;
    }
    var ch = this.text[this.pos];
    this.coachKey.textContent = ch === ' ' ? '␣' : ch;
    var f = D.CHAR_FINGER[ch] || 'TH';
    this.coachFinger.textContent = D.FINGERS[f] || '对应手指';
    kbClearMarks();
    kbMarkChar(ch, 'next');
  };

  TypingRun.prototype.attachKeys = function () {
    var self = this;
    this._keyHandler = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); self.destroy(self.opts.onQuit); return; }
      if (e.key === 'Tab') {
        e.preventDefault();
        if (!self.started) return;
        self.destroy(null);
        var fresh = new TypingRun(self.container, self.opts);
        currentRun = fresh;
        return;
      }
      if (self.finished) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Backspace') { e.preventDefault(); self.backspace(); return; }
      // 以物理键码 + Shift 状态确定字符，避免 CapsLock / 输入法干扰
      var ch = null;
      if (e.code === 'Space') ch = ' ';
      else if (codeToMain[e.code]) ch = e.shiftKey ? (codeToShift[e.code] || codeToMain[e.code]) : codeToMain[e.code];
      if (!ch) return; // 忽略 Shift/Caps/死键等
      e.preventDefault();
      if (!self.started) self.start();
      self.feed(ch, e.code);
    };
    document.addEventListener('keydown', this._keyHandler);
  };

  TypingRun.prototype.start = function () {
    this.started = true;
    this.tStart = performance.now();
    this.els.overlay.style.display = 'none';
    var self = this;
    this.timerUI = setInterval(function () { self.tickUI(); }, 100);
    this.rafLoop();
  };

  TypingRun.prototype.rafLoop = function () {
    var self = this;
    function loop() {
      if (self.finished) return;
      var now = performance.now();
      if (self.durationMs && now - self.tStart >= self.durationMs) {
        self.finish();
        return;
      }
      self.positionCursor();
      self.raf = requestAnimationFrame(loop);
    }
    this.raf = requestAnimationFrame(loop);
  };

  TypingRun.prototype.feed = function (ch, code) {
    if (this.finished || this.pos >= this.text.length) return;
    var expected = this.text[this.pos];
    this.totalPresses += 1;
    var span = this.els.spans[this.pos];

    if (ch === expected) {
      span.classList.remove('err');
      span.classList.add('ok');
      if (!this.firstOk[this.pos]) {
        this.firstOk[this.pos] = true;
        this.correctFirst += 1;
      }
      this.keyHits[expected] = (this.keyHits[expected] || 0) + 1;
      recordKeyStat(expected, true);
      Sound.key();
      kbFlash(code, 'pressed');
      this.pos += 1;

      // 每秒桶（用累计 correctFirst 快照）
      var sec = Math.floor((performance.now() - this.tStart) / 1000);
      this.buckets[sec] = { c: this.correctFirst, t: sec + 1 };

      if (this.pos >= this.text.length) {
        this.finish();
        return;
      }
    } else {
      span.classList.add('err');
      this.errors += 1;
      this.keyMiss[expected] = (this.keyMiss[expected] || 0) + 1;
      recordKeyStat(expected, false);
      Sound.bad();
      kbFlash(charToCode[expected] || code, 'wrong');
    }
    this.positionCursor();
    this.updateCoach();
    this.tickUI();
  };

  TypingRun.prototype.backspace = function () {
    // 错误发生在当前目标位置时，退格只清除红色反馈，光标仍停在该位置。
    // 对已经正确输入的位置退格，才回到前一字符；firstOk 不撤销，避免 WPM 被重复计算。
    if (this.pos < this.els.spans.length && this.els.spans[this.pos].classList.contains('err')) {
      this.els.spans[this.pos].classList.remove('err');
      Sound.key();
    } else if (this.pos > 0) {
      this.els.spans[this.pos - 1].classList.remove('err', 'ok');
      this.pos -= 1;
      Sound.key();
    } else {
      return;
    }
    this.positionCursor();
    this.updateCoach();
  };

  TypingRun.prototype.elapsedMin = function () {
    var end = this.tEnd || performance.now();
    return Math.max((end - this.tStart) / 60000, 1 / 60000);
  };

  TypingRun.prototype.tickUI = function () {
    if (!this.started) return;
    var elapsedMs = (this.tEnd || performance.now()) - this.tStart;
    if (this.durationMs) {
      var remain = Math.max(0, this.durationMs - elapsedMs);
      this.els.chipTime.querySelector('b').textContent = (remain / 1000).toFixed(1) + 's';
    } else {
      this.els.chipTime.querySelector('b').textContent = (elapsedMs / 1000).toFixed(1) + 's';
    }
    var mins = elapsedMs / 60000;
    var wpm = mins > 0 ? (this.correctFirst / 5) / mins : 0;
    this.els.chipWpm.querySelector('b').textContent = fmt(wpm);
    var acc = this.totalPresses ? this.correctFirst / this.totalPresses : 1;
    this.els.chipAcc.querySelector('b').textContent = pct(clamp(acc, 0, 1));
    this.els.chipErr.querySelector('b').textContent = this.errors;
  };

  TypingRun.prototype.summary = function () {
    var mins = this.elapsedMin();
    var wpm = (this.correctFirst / 5) / mins;
    var rawWpm = (this.totalPresses / 5) / mins;
    var acc = this.totalPresses ? this.correctFirst / this.totalPresses : 1;
    return {
      text: this.text,
      correctChars: this.correctFirst,
      totalPresses: this.totalPresses,
      errors: this.errors,
      minutes: mins,
      wpm: wpm,
      rawWpm: rawWpm,
      acc: clamp(acc, 0, 1),
      buckets: this.buckets,
      keyHits: this.keyHits,
      keyMiss: this.keyMiss
    };
  };

  TypingRun.prototype.finish = function () {
    if (this.finished) return;
    this.finished = true;
    this.tEnd = performance.now();
    clearInterval(this.timerUI);
    cancelAnimationFrame(this.raf);
    kbClearMarks();
    this.els.stage.classList.add('finished');
    this.coachKey.textContent = '✓';
    this.coachFinger.textContent = '完成！';
    this.positionCursor();
    this.tickUI();
    Sound.win();
    var s = this.summary();
    if (this.opts.onFinish) this.opts.onFinish(s, this);
  };

  TypingRun.prototype.destroy = function (cb) {
    this.finished = true;
    clearInterval(this.timerUI);
    cancelAnimationFrame(this.raf);
    if (this._keyHandler) document.removeEventListener('keydown', this._keyHandler);
    kbClearMarks();
    if (cb) cb();
  };

  var currentRun = null;
  function startRun(opts) {
    if (currentRun) currentRun.destroy(null);
    currentRun = new TypingRun($app, opts);
    return currentRun;
  }

  /* ---------------- 结果图表 ---------------- */
  function drawWpmChart(canvas, buckets) {
    var dpr = window.devicePixelRatio || 1;
    var w = canvas.clientWidth, h = 160;
    canvas.width = w * dpr; canvas.height = h * dpr;
    var ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);
    // 背景网格
    ctx.strokeStyle = 'rgba(138,160,195,.15)';
    ctx.lineWidth = 1;
    for (var g = 0; g <= 4; g++) {
      var y = 12 + g * ((h - 28) / 4);
      ctx.beginPath(); ctx.moveTo(34, y); ctx.lineTo(w - 10, y); ctx.stroke();
    }
    var pts = [];
    var prev = 0;
    for (var i = 0; i < buckets.length; i++) {
      if (buckets[i]) {
        var instant = (buckets[i].c - prev) * 12; // 该秒正确字符 -> 每分钟 WPM
        prev = buckets[i].c;
        pts.push({ t: i + 1, wpm: instant });
      }
    }
    if (pts.length < 2) return;
    var maxW = Math.max.apply(null, pts.map(function (p) { return p.wpm; }).concat([20]));
    maxW = Math.ceil(maxW / 20) * 20;
    ctx.fillStyle = '#8aa0c3'; ctx.font = '10px monospace'; ctx.textAlign = 'right';
    for (var v = 0; v <= 4; v++) {
      var val = Math.round(maxW * v / 4);
      ctx.fillText(val, 30, h - 16 - v * ((h - 28) / 4) + 3);
    }
    var left = 34, right = w - 12, top = 12, bottom = h - 16;
    function X(t) { return left + (t / pts[pts.length - 1].t) * (right - left); }
    function Y(wpmv) { return bottom - (wpmv / maxW) * (bottom - top); }

    var grad = ctx.createLinearGradient(0, top, 0, bottom);
    grad.addColorStop(0, 'rgba(56,189,248,.35)');
    grad.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.beginPath();
    ctx.moveTo(X(pts[0].t), bottom);
    pts.forEach(function (p) { ctx.lineTo(X(p.t), Y(p.wpm)); });
    ctx.lineTo(X(pts[pts.length - 1].t), bottom);
    ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();

    ctx.beginPath();
    pts.forEach(function (p, i) {
      if (i === 0) ctx.moveTo(X(p.t), Y(p.wpm)); else ctx.lineTo(X(p.t), Y(p.wpm));
    });
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.stroke();

    ctx.fillStyle = '#e2e8f0'; ctx.textAlign = 'center';
    ctx.fillText('0s', left, h - 3);
    ctx.fillText(pts[pts.length - 1].t + 's', right, h - 3);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8aa0c3';
    ctx.fillText('每秒瞬时 WPM', left + 4, 10);
  }

  function gradeFor(wpm, acc) {
    if (acc < 0.9) return { label: '先求准', color: 'var(--bad)', advice: '错误率偏高。放慢速度，宁可少打也要敲对——准确率上来之后速度会自然跟上。' };
    if (wpm < 20) return { label: '入门中', color: 'var(--warn)', advice: '保持每天 10 分钟，专注手指归位与节奏均匀。' };
    if (wpm < 40) return { label: '稳步提升', color: 'var(--accent)', advice: '不错！开始尝试眼睛提前看下一个单词，让手指“自动巡航”。' };
    if (wpm < 60) return { label: '熟练', color: 'var(--good)', advice: '已经达到日常高效输入水平。用计时测试继续冲击更高速度。' };
    if (wpm < 80) return { label: '快速', color: 'var(--good)', advice: '很快了！注意疲劳期的准确率，尝试段落与代码混合训练。' };
    return { label: '键盘大师', color: 'var(--accent2)', advice: '惊人的速度！可以挑战代码片段和词汇风暴的高连击了。' };
  }

  function weakKeysFrom(summary, limit) {
    var arr = Object.keys(summary.keyMiss).map(function (ch) {
      return { ch: ch, miss: summary.keyMiss[ch], hit: summary.keyHits[ch] || 0 };
    }).filter(function (x) { return x.miss > 0; })
      .sort(function (a, b) {
        var ra = a.miss / (a.hit + a.miss), rb = b.miss / (b.hit + b.miss);
        return rb - ra || b.miss - a.miss;
      });
    return arr.slice(0, limit || 6);
  }

  /* ---------------- 结果视图 ---------------- */
  function renderResult(opts) {
    // opts: { summary, title, isLesson, lessonPassed, onRetry, onNext, nextLabel }
    var s = opts.summary;
    var view = el('div', 'view result-view panel');
    var hero = el('div', 'result-hero');
    var grade = gradeFor(s.wpm, s.acc);
    hero.innerHTML = '<div style="color:var(--muted);font-size:.85rem">' + (opts.title || '结果') + '</div>';
    var wpmBox = el('div', 'result-wpm');
    wpmBox.innerHTML = fmt(s.wpm) + ' <span class="unit">WPM</span>';
    hero.appendChild(wpmBox);
    var g = el('div', 'result-grade');
    g.innerHTML = '评级：<b style="color:' + grade.color + '">' + grade.label + '</b>';
    hero.appendChild(g);
    view.appendChild(hero);

    var grid = el('div', 'result-grid');
    function stat(cls, v, l) { var b = el('div', 'rstat ' + cls); b.innerHTML = '<div class="v">' + v + '</div><div class="l">' + l + '</div>'; grid.appendChild(b); }
    stat('raw', fmt(s.rawWpm), '原始速度 WPM');
    stat('acc', pct(s.acc), '准确率（' + s.correctChars + '/' + s.totalPresses + '）');
    stat('bad', s.errors, '错误击键');
    stat('', (s.minutes * 60).toFixed(1) + 's', '用时');
    view.appendChild(grid);

    // 公式说明（结果里再次透明展示）
    var formula = el('div', 'formula');
    formula.style.fontSize = '.82rem';
    formula.textContent = 'WPM = (' + s.correctChars + ' 个正确字符 ÷ 5) ÷ ' + s.minutes.toFixed(3) + ' 分钟 = ' + fmt(s.wpm);
    view.appendChild(formula);

    // 建议条
    var advice = el('div', 'lesson-advice' + (opts.lessonPassed ? ' pass' : ''));
    if (opts.isLesson) {
      advice.innerHTML = (opts.lessonPassed
        ? '🎉 <b>本课通过！</b>下一课已解锁。'
        : '🔁 <b>还差一点：</b>本课要求准确率 ≥ 95% 且 WPM ≥ 12。') + ' ' + grade.advice;
    } else {
      advice.innerHTML = '💡 ' + grade.advice;
    }
    var weak = weakKeysFrom(s);
    if (weak.length) {
      var wk = el('div', 'weak-keys');
      wk.appendChild(Object.assign(document.createElement('span'), { textContent: '重点练习：' }));
      weak.forEach(function (x) {
        var tag = el('span', 'weak-key', x.ch === ' ' ? '␣' : x.ch);
        tag.title = '错误 ' + x.miss + ' 次';
        wk.appendChild(tag);
      });
      advice.appendChild(wk);
    }
    view.appendChild(advice);

    // 速度曲线
    var chartBox = el('div', 'chart-box');
    chartBox.appendChild(el('h3', null, '每秒速度曲线'));
    var canvas = document.createElement('canvas');
    canvas.height = 160;
    chartBox.appendChild(canvas);
    view.appendChild(chartBox);
    requestAnimationFrame(function () { drawWpmChart(canvas, s.buckets); });

    // 错键热力键盘
    var kbTitle = el('h3', null, '你的错键热力图（颜色越红越需要练）');
    kbTitle.style.cssText = 'margin:16px 4px 8px;font-size:.85rem;color:var(--muted)';
    view.appendChild(kbTitle);
    var kbWrap = el('div', 'keyboard-wrap');
    renderHeatmap(kbWrap);
    view.appendChild(kbWrap);

    var actions = el('div', 'result-actions');
    var bRetry = el('button', 'btn', '↻ 再试一次 (Tab)');
    bRetry.addEventListener('click', opts.onRetry);
    actions.appendChild(bRetry);
    if (opts.onNext) {
      var bNext = el('button', 'btn primary', opts.nextLabel || '下一课 →');
      bNext.addEventListener('click', opts.onNext);
      actions.appendChild(bNext);
    }
    var bHome = el('button', 'btn ghost', '返回首页');
    bHome.addEventListener('click', function () { route('home'); });
    actions.appendChild(bHome);
    view.appendChild(actions);

    clear($app); $app.appendChild(view);
  }

  /* ============================================================
   * 视图：首页
   * ============================================================ */
  function viewHome() {
    clear($app);
    var wrap = el('div', 'view');
    var hero = el('div', 'hero');
    hero.innerHTML = '<h1>训练你的 <span>物理键盘</span> 超能力</h1>' +
      '<p>KeyCraft 为台式机与笔记本的实体键盘设计：从基准键位到盲打大师，' +
      '19 节引导课程配合计时测试、下落单词游戏与基于错键热力图的自适应训练。' +
      'WPM 与准确率实时可见，全部进度保存在本机。</p>';
    var acts = el('div', 'hero-actions');
    var cont = nextUnfinishedLesson();
    var bStart = el('button', 'btn primary', cont ? '继续学习 · 第 ' + cont.id + ' 课' : '开始计时测试');
    bStart.addEventListener('click', function () {
      if (cont) openLesson(cont.id); else viewTest();
    });
    acts.appendChild(bStart);
    var bWpm = el('button', 'btn', 'WPM 怎么算？');
    bWpm.addEventListener('click', openModal);
    acts.appendChild(bWpm);
    hero.appendChild(acts);
    wrap.appendChild(hero);

    var modes = el('div', 'grid cols-4');
    function card(ico, title, desc, tag, fn) {
      var c = el('div', 'panel mode-card');
      if (tag) c.appendChild(el('span', 'tag', tag));
      c.appendChild(el('div', 'ico', ico));
      c.appendChild(el('h3', null, title));
      c.appendChild(el('p', null, desc));
      c.addEventListener('click', fn);
      modes.appendChild(c);
    }
    card('🎓', '引导课程', '19 节渐进课程：基准键 → 全字母 → 大小写、标点、数字、符号 → 速度段落。', D.LESSONS.filter(function (l) { return state.lessons[l.id]; }).length + '/19', function () { route('lessons'); });
    card('⏱️', '英文计时测试', '15/30/60 秒英文文本，精确计算净 WPM、原始速度与准确率。', 'WPM', function () { route('test'); });
    card('🔥', '词汇风暴', '单词不断下落，敲对即摧毁。连击、生命、随分数加速。', '游戏', function () { route('game'); });
    card('🎯', '弱项训练', '根据你的错键热力图，自动生成针对薄弱字母的英文单词练习。', '自适应', function () { route('drill'); });
    wrap.appendChild(modes);

    // 统计条
    var strip = el('div', 'stat-strip');
    function sb(v, l) { var b = el('div', 'stat-box'); b.innerHTML = '<div class="v">' + v + '</div><div class="l">' + l + '</div>'; strip.appendChild(b); }
    sb(fmt(state.best.wpm), '最佳 WPM');
    sb(pct(state.best.acc || 0), '最佳准确率');
    sb(state.sessions, '完成练习次数');
    sb(state.xp, '累计 XP');
    sb('🔥' + state.streak.days, '连续天数');
    var doneCount = D.LESSONS.filter(function (l) { return state.lessons[l.id]; }).length;
    sb(doneCount + '/19', '课程完成');
    wrap.appendChild(strip);

    $app.appendChild(wrap);
  }

  function nextUnfinishedLesson() {
    for (var i = 0; i < D.LESSONS.length; i++) {
      if (!state.lessons[D.LESSONS[i].id]) return D.LESSONS[i];
    }
    return null;
  }
  function lessonUnlocked(id) {
    if (id === 1) return true;
    return !!state.lessons[id - 1];
  }

  /* ============================================================
   * 视图：课程列表
   * ============================================================ */
  function viewLessons() {
    clear($app);
    var wrap = el('div', 'view');
    wrap.appendChild(el('h1', null, '🎓 引导课程'));
    var done = D.LESSONS.filter(function (l) { return state.lessons[l.id]; }).length;
    var sub = el('p', 'sub');
    sub.appendChild(document.createTextNode('按顺序解锁。通过标准：准确率 ≥ 95% 且 WPM ≥ 12。已完成 ' + done + '/19 节。'));
    wrap.appendChild(sub);
    var bar = el('div', 'progress-bar');
    var fill = el('i'); fill.style.width = pct(done / D.LESSONS.length); bar.appendChild(fill);
    wrap.appendChild(bar);
    wrap.appendChild(el('div', null, ' '));

    var grid = el('div', 'lesson-grid');
    D.LESSONS.forEach(function (lesson) {
      var rec = state.lessons[lesson.id];
      var unlocked = lessonUnlocked(lesson.id);
      var cardEl = el('div', 'lesson-card' + (rec ? ' done' : '') + (unlocked ? '' : ' locked'));
      var top = el('div');
      top.style.display = 'flex'; top.style.justifyContent = 'space-between'; top.style.alignItems = 'center';
      top.appendChild(el('span', 'num', rec ? '✓' : lesson.id));
      if (rec) top.appendChild(el('span', 'meta', '★ 已通过'));
      cardEl.appendChild(top);
      cardEl.appendChild(el('h3', null, lesson.title));
      var meta = el('div', 'meta');
      if (rec) meta.innerHTML = '<b>' + fmt(rec.wpm) + ' WPM</b><span>🎯 ' + pct(rec.acc) + '</span>';
      else if (unlocked) meta.textContent = '未完成';
      cardEl.appendChild(meta);
      if (!unlocked) cardEl.appendChild(el('div', 'locknote', '🔒 通过第 ' + (lesson.id - 1) + ' 课后解锁'));
      if (unlocked) cardEl.addEventListener('click', function () { openLesson(lesson.id); });
      grid.appendChild(cardEl);
    });
    wrap.appendChild(grid);
    $app.appendChild(wrap);
  }

  /* ---------------- 课程运行 ---------------- */
  function buildLessonText(lesson) {
    if (lesson.text) return lesson.text;
    var rnd = D.Rng();
    var parts = [];
    // 1) 指法 pattern
    if (lesson.patterns) lesson.patterns.forEach(function (p) { parts.push(p); });
    // 2) 单词（重复两遍保证长度）
    var words = lesson.words || [];
    var shuffled = rnd.shuffle(words);
    parts.push(shuffled.join(' '));
    parts.push(rnd.shuffle(words).slice(0, Math.max(10, words.length - 6)).join(' '));
    return parts.join(' ');
  }

  function openLesson(id) {
    var lesson = D.LESSONS.filter(function (l) { return l.id === id; })[0];
    if (!lesson || !lessonUnlocked(id)) return route('lessons');
    var text = buildLessonText(lesson);
    startRun({
      title: '第 ' + lesson.id + ' 课 · ' + lesson.title,
      desc: lesson.desc,
      text: text,
      onQuit: function () { route('lessons'); },
      onFinish: function (summary, run) {
        finishLesson(lesson, summary);
      }
    });
  }

  function finishLesson(lesson, summary) {
    var passed = summary.acc >= 0.95 && summary.wpm >= 12;
    var prev = state.lessons[lesson.id];
    if (passed) {
      addXP(30 + Math.round(summary.wpm));
      state.lessons[lesson.id] = {
        wpm: Math.max(summary.wpm, prev ? prev.wpm : 0),
        acc: Math.max(summary.acc, prev ? prev.acc : 0),
        completedAt: Date.now()
      };
      updateBest(summary);
    } else {
      addXP(Math.round(summary.wpm / 2));
    }
    state.sessions += 1;
    save();
    updateHUD();

    var nextLesson = D.LESSONS.filter(function (l) { return l.id === lesson.id + 1; })[0];
    renderResult({
      title: '第 ' + lesson.id + ' 课 · ' + lesson.title,
      summary: summary,
      isLesson: true,
      lessonPassed: passed,
      onRetry: function () { openLesson(lesson.id); },
      onNext: nextLesson ? function () { openLesson(nextLesson.id); } : function () { route('test'); },
      nextLabel: nextLesson ? '下一课：第 ' + nextLesson.id + ' 课 →' : '去计时测试 →'
    });
  }

  function updateBest(summary) {
    if (summary.wpm > (state.best.wpm || 0)) state.best.wpm = summary.wpm;
    if (summary.acc > (state.best.acc || 0)) state.best.acc = summary.acc;
  }

  /* ============================================================
   * 视图：计时测试
   * ============================================================ */
  var testCfg = { duration: 30000, cat: 'quotes' };

  function buildTestText(catId, durationMs) {
    var cat = D.CATEGORIES.filter(function (c) { return c.id === catId; })[0] || D.CATEGORIES[0];
    var rnd = D.Rng();
    var minChars = Math.ceil(durationMs / 60000 * 90 * 5); // 按 90wpm 预留
    var out = cat.build(rnd);
    var guard = 0;
    while (out.length < minChars && guard++ < 20) {
      out += ' ' + cat.build(rnd);
    }
    return out;
  }

  function viewTest() {
    clear($app);
    var wrap = el('div', 'view');
    wrap.appendChild(el('h1', null, '⏱️ 英文打字速度测试'));
    wrap.appendChild(el('p', 'sub', '所有文本均为英文。WPM =（正确英文字符数 ÷ 5）÷ 分钟数，空格与标点计入正确字符。'));

    var dRow = el('div', 'option-row');
    [[15000, '15 秒'], [30000, '30 秒'], [60000, '60 秒']].forEach(function (p) {
      var b = el('button', 'seg' + (testCfg.duration === p[0] ? ' active' : ''), p[1]);
      b.addEventListener('click', function () { testCfg.duration = p[0]; viewTest(); });
      dRow.appendChild(b);
    });
    wrap.appendChild(dRow);

    var cRow = el('div', 'option-row');
    D.CATEGORIES.forEach(function (c) {
      var b = el('button', 'seg' + (testCfg.cat === c.id ? ' active' : ''), c.label);
      b.addEventListener('click', function () { testCfg.cat = c.id; viewTest(); });
      cRow.appendChild(b);
    });
    wrap.appendChild(cRow);

    var go = el('button', 'btn primary', '开始测试');
    go.style.marginBottom = '20px';
    go.addEventListener('click', startTest);
    wrap.appendChild(go);

    // 最佳记录
    if (state.best.wpm) {
      var strip = el('div', 'stat-strip');
      var b1 = el('div', 'stat-box'); b1.innerHTML = '<div class="v">' + fmt(state.best.wpm) + '</div><div class="l">历史最佳 WPM</div>';
      var b2 = el('div', 'stat-box'); b2.innerHTML = '<div class="v">' + pct(state.best.acc) + '</div><div class="l">历史最佳准确率</div>';
      strip.appendChild(b1); strip.appendChild(b2);
      wrap.appendChild(strip);
    }
    $app.appendChild(wrap);
  }

  function startTest() {
    var text = buildTestText(testCfg.cat, testCfg.duration);
    startRun({
      title: '英文计时测试 · ' + (testCfg.duration / 1000) + ' 秒',
      desc: '不要看键盘！保持节奏，错误可以退格修正。',
      text: text,
      durationMs: testCfg.duration,
      onQuit: function () { route('test'); },
      onFinish: function (summary) {
        addXP(10 + Math.round(summary.wpm));
        updateBest(summary);
        state.sessions += 1;
        save(); updateHUD();
        renderResult({
          title: '计时测试结果（' + (testCfg.duration / 1000) + ' 秒）',
          summary: summary,
          onRetry: function () { startTest(); }
        });
      }
    });
  }

  /* ============================================================
   * 视图：自适应弱项训练
   * ============================================================ */
  function computeWeakKeys(limit) {
    var arr = Object.keys(state.keyStats).map(function (ch) {
      var st = state.keyStats[ch];
      var total = st.hit + st.miss;
      return { ch: ch, miss: st.miss, hit: st.hit, total: total,
               rate: total ? st.miss / total : 0 };
    }).filter(function (x) {
      return x.total >= 6 && x.miss > 0 && /[a-z]/.test(x.ch);
    }).sort(function (a, b) {
      return (b.rate * Math.log(b.total + 1)) - (a.rate * Math.log(a.total + 1));
    });
    return arr.slice(0, limit || 6);
  }

  function buildDrillText(weak) {
    if (!weak.length) return D.Rng().words(70);
    var weakSet = {};
    weak.forEach(function (x) { weakSet[x.ch] = 1; });
    // 从课程词库/常用词中挑选包含弱键的词；再混入随机常用词
    var pool = [];
    D.LESSONS.forEach(function (l) { if (l.words) pool = pool.concat(l.words); });
    pool = pool.concat(D.COMMON_WORDS);
    var hit = [], normal = [];
    D.Rng(Date.now() & 0xffff).shuffle(pool).forEach(function (w) {
      if (/[a-z]+/.test(w)) {
        if (w.split('').some(function (c) { return weakSet[c]; })) hit.push(w);
        else normal.push(w);
      }
    });
    var out = [];
    var hi = hit.slice(0, 34), nm = normal.slice(0, 22);
    // 交错排列：每 2 个弱键词插入 1 个普通词
    while (hi.length || nm.length) {
      if (hi.length) out.push(hi.shift());
      if (hi.length) out.push(hi.shift());
      if (nm.length) out.push(nm.shift());
    }
    return out.join(' ');
  }

  function viewDrill() {
    clear($app);
    var wrap = el('div', 'view');
    wrap.appendChild(el('h1', null, '🎯 自适应弱项训练'));
    wrap.appendChild(el('p', 'sub', '系统根据历次练习的错键热力图挑选最薄弱的字母，生成包含这些字母的英文单词训练。'));

    var weak = computeWeakKeys(6);
    if (!weak.length) {
      var empty = el('div', 'panel empty-state');
      empty.innerHTML = '<div class="big-ico">🗺️</div><div>还没有足够的数据生成热力图。</div>' +
        '<div style="margin-top:8px">先完成一节引导课程或一次计时测试（每键至少敲击 6 次），再来这里做针对性训练。</div>';
      var b = el('button', 'btn primary'); b.style.marginTop = '16px'; b.textContent = '去上第一课';
      b.addEventListener('click', function () { openLesson(1); });
      empty.appendChild(b);
      wrap.appendChild(empty);
    } else {
      var sum = el('div', 'panel');
      var title = el('h2', null, '你的薄弱字母');
      sum.appendChild(title);
      var chips = el('div', 'weak-summary');
      weak.forEach(function (x) {
        var c = el('span', 'chip bad');
        c.innerHTML = '<b style="font-family:monospace">' + x.ch + '</b> 错误率 ' + pct(x.rate) + ' (' + x.miss + '/' + x.total + ')';
        chips.appendChild(c);
      });
      sum.appendChild(chips);
      var p = el('p', 'sub');
      p.textContent = '下面的练习文本中约 60% 的单词包含这些字母，其余为普通常用词以巩固节奏。';
      sum.appendChild(p);
      var b = el('button', 'btn primary', '开始弱项训练');
      b.addEventListener('click', startDrill);
      sum.appendChild(b);
      wrap.appendChild(sum);
    }

    // 热力图
    var hp = el('div', 'panel heat-panel');
    hp.style.marginTop = '18px';
    hp.appendChild(el('h2', null, '全键盘错键热力图'));
    var kbWrap = el('div', 'keyboard-wrap');
    renderHeatmap(kbWrap);
    hp.appendChild(kbWrap);
    wrap.appendChild(hp);

    $app.appendChild(wrap);
  }

  function startDrill() {
    var weak = computeWeakKeys(6);
    var text = buildDrillText(weak);
    var keyNames = weak.map(function (x) { return x.ch; }).join(' ');
    startRun({
      title: '弱项训练 · ' + keyNames,
      desc: '专注薄弱字母：' + keyNames + '。慢一点，确保每一次敲击都用对手指。',
      text: text,
      onQuit: function () { route('drill'); },
      onFinish: function (summary) {
        addXP(15 + Math.round(summary.wpm));
        updateBest(summary);
        state.sessions += 1;
        save(); updateHUD();
        renderResult({
          title: '弱项训练结果',
          summary: summary,
          onRetry: function () { startDrill(); }
        });
      }
    });
  }

  /* ============================================================
   * 游戏：词汇风暴 WordStorm
   * ============================================================ */
  function viewGame() {
    clear($app);
    var wrap = el('div', 'view');
    wrap.appendChild(el('h1', null, '🔥 词汇风暴'));
    wrap.appendChild(el('p', 'sub', '英文单词从上方落下，用键盘敲出被锁定（蓝框）的单词即可摧毁。' +
      '优先敲最靠近底部的单词；单词触底损失一颗心，三颗心用完游戏结束。长单词与连击得更多分。'));

    var panel = el('div', 'panel');
    var hud = el('div', 'game-hud');
    var cScore = el('span', 'chip'); cScore.innerHTML = '💥 <b>0</b>';
    var cCombo = el('span', 'chip good'); cCombo.innerHTML = '🔗 <b>0</b>';
    var cWpm = el('span', 'chip'); cWpm.innerHTML = '⚡ <b>0</b> WPM';
    var spacer = el('span', 'spacer');
    var cLives = el('span', 'chip'); cLives.innerHTML = '<span class="hearts">❤❤❤</span>';
    hud.appendChild(cScore); hud.appendChild(cCombo); hud.appendChild(cWpm); hud.appendChild(spacer); hud.appendChild(cLives);
    panel.appendChild(hud);

    var arena = el('div', 'game-arena');
    var line = el('div', 'game-bottom-line');
    arena.appendChild(line);
    var inputDisplay = el('div', 'game-input-display');
    arena.appendChild(inputDisplay);
    var overlay = el('div', 'stage-overlay');
    overlay.innerHTML = '<div class="big">点击或直接打字开始</div><div class="hint">敲字母摧毁下落单词 · Esc 退出 · 速度随分数提升</div>';
    arena.appendChild(overlay);
    panel.appendChild(arena);

    var hint = el('div', 'restart-hint');
    hint.textContent = '提示：任何时刻可以直接敲任意单词的首字母切换目标。';
    panel.appendChild(hint);
    wrap.appendChild(panel);
    $app.appendChild(wrap);

    var game = new WordGame({
      arena: arena, overlay: overlay, input: inputDisplay,
      cScore: cScore, cCombo: cCombo, cWpm: cWpm, cLives: cLives
    });
    game.bindStart();
    currentGame = game;
  }

  var currentGame = null;

  function WordGame(els) {
    this.els = els;
    this.words = [];        // {el, word, typed, x, y, speed, spawnAt}
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.lives = 3;
    this.killed = 0;
    this.escaped = 0;
    this.typed = '';
    this.target = null;
    this.running = false;
    this.tStart = 0;
    this.totalCorrect = 0;
    this.totalPresses = 0;
    this.errors = 0;
    this.lastSpawn = 0;
    this.raf = null;
    this.lastFrame = 0;
    this.keyHandler = null;
  }

  WordGame.prototype.bindStart = function () {
    var self = this;
    function begin() {
      if (self.running) return;
      self.els.overlay.style.display = 'none';
      self.start();
    }
    this.els.arena.addEventListener('click', begin);
    this._begin = begin;
    this.attachKeys(true);
  };

  WordGame.prototype.attachKeys = function (waitMode) {
    var self = this;
    this.keyHandler = function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        self.stop();
        route('home');
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Backspace') { e.preventDefault(); if (self.running) { self.typed = self.typed.slice(0, -1); self.refreshWordsUI(); } return; }
      var ch = (e.code === 'Space') ? ' ' : (codeToMain[e.code] || null);
      if (!ch) return;
      e.preventDefault();
      if (!self.running) { self.start(); }
      self.press(ch.toLowerCase());
    };
    document.addEventListener('keydown', this.keyHandler);
  };

  WordGame.prototype.start = function () {
    this.running = true;
    this.tStart = performance.now();
    this.lastSpawn = this.tStart;
    this.lastFrame = this.tStart;
    var self = this;
    function loop(now) {
      if (!self.running) return;
      var dt = Math.min(50, now - self.lastFrame);
      self.lastFrame = now;
      self.update(dt, now);
      self.raf = requestAnimationFrame(loop);
    }
    this.raf = requestAnimationFrame(loop);
  };

  WordGame.prototype.level = function () { return Math.floor(this.score / 120); };
  WordGame.prototype.spawnInterval = function () { return Math.max(900, 2600 - this.level() * 180); };
  WordGame.prototype.fallSpeed = function () { return 26 + this.level() * 5 + Math.random() * 14; }; // px/s

  WordGame.prototype.spawn = function (now) {
    var rnd = D.Rng((now & 0xffff) ^ (this.killed * 7919));
    var maxLen = Math.min(7, 3 + Math.floor(this.level() / 2));
    var candidates = D.GAME_WORDS.filter(function (w) { return w.length <= maxLen; });
    var word = rnd.pick(candidates);
    // 避免与场上单词相同前缀造成歧义
    var guard = 0;
    while (this.words.some(function (w) { return w.word === word || (w.word.length >= 2 && word.indexOf(w.word) === 0) || (word.length >= 2 && w.word.indexOf(word) === 0); }) && guard++ < 8) {
      word = rnd.pick(candidates);
    }
    var node = el('div', 'game-word');
    node.innerHTML = '<span class="typed"></span><span class="rest"></span>';
    this.els.arena.appendChild(node);
    var arenaW = this.els.arena.clientWidth;
    var wNode = node;
    var x = 20 + Math.random() * Math.max(20, arenaW - 140);
    var obj = { node: node, word: word, typed: '', x: x, y: -40, speed: this.fallSpeed() };
    node.style.transform = 'translate(' + x + 'px,' + (-40) + 'px)';
    this.words.push(obj);
    if (!this.target) this.lockTarget();
  };

  WordGame.prototype.lockTarget = function () {
    // 目标 = 最靠下的单词
    this.words.sort(function (a, b) { return b.y - a.y; });
    this.target = this.words[0] || null;
    this.typed = '';
    this.refreshWordsUI();
  };

  WordGame.prototype.refreshWordsUI = function () {
    var self = this;
    this.words.forEach(function (w) {
      var t = w.node.querySelector('.typed');
      var r = w.node.querySelector('.rest');
      var typedStr = (w === self.target) ? self.typed : w.typed;
      t.textContent = typedStr;
      r.textContent = w.word.slice(typedStr.length);
      w.node.classList.toggle('target', w === self.target);
    });
    this.els.input.textContent = this.typed;
  };

  WordGame.prototype.press = function (ch) {
    if (!/[a-z]/.test(ch)) return;
    this.totalPresses++;
    var target = this.target;
    // 敲下其它单词的首字母 → 立即切换锁定目标（该字符同时计入新单词）
    if (this.typed.length === 0 || (target && ch !== target.word[this.typed.length])) {
      var match = this.words.filter(function (w) { return w.word[0] === ch; })
        .sort(function (a, b) { return b.y - a.y; })[0];
      if (match && match !== this.target) {
        this.target = match;
        this.typed = '';
        target = match;
      }
    }
    if (target && ch === target.word[this.typed.length]) {
      this.typed += ch;
      this.totalCorrect++;
      Sound.key();
      if (this.typed === target.word) this.destroyWord(target, true);
      this.refreshWordsUI();
    } else {
      this.combo = 0;
      this.errors++;
      Sound.bad();
      if (target) {
        target.node.classList.remove('target');
        target.node.style.animation = 'none';
        void target.node.offsetWidth;
        target.node.style.animation = '';
        target.node.classList.add('danger');
        setTimeout(function () { target && target.node.classList.remove('danger'); }, 250);
      }
      this.updateHUD();
    }
  };

  WordGame.prototype.destroyWord = function (w, byTyping) {
    var self = this;
    this.killed++;
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    var gain = w.word.length * 10 + Math.min(this.combo, 10) * 2;
    this.score += gain;
    Sound.kill();
    // 漂浮分数
    var fs = el('div', 'float-score', '+' + gain);
    fs.style.left = w.x + 'px'; fs.style.top = w.y + 'px';
    this.els.arena.appendChild(fs);
    setTimeout(function () { fs.remove(); }, 800);
    if (this.combo > 0 && this.combo % 10 === 0) {
      var cb = el('div', 'combo-banner', this.combo + ' COMBO!');
      this.els.arena.appendChild(cb);
      setTimeout(function () { cb.remove(); }, 600);
    }
    w.node.classList.add('pop');
    (function (node) { setTimeout(function () { node.remove(); }, 240); })(w.node);
    this.words = this.words.filter(function (x) { return x !== w; });
    this.typed = '';
    this.lockTarget();
    this.updateHUD();
  };

  WordGame.prototype.loseLife = function (w) {
    var self = this;
    this.lives--;
    this.escaped++;
    this.combo = 0;
    Sound.bad();
    w.node.remove();
    this.words = this.words.filter(function (x) { return x !== w; });
    this.typed = '';
    this.lockTarget();
    this.updateHUD();
    if (this.lives <= 0) this.gameOver();
  };

  WordGame.prototype.update = function (dt, now) {
    var bottomLimit = this.els.arena.clientHeight - 56;
    for (var i = 0; i < this.words.length; i++) {
      var w = this.words[i];
      w.y += w.speed * dt / 1000;
      w.node.style.transform = 'translate(' + w.x + 'px,' + w.y + 'px)';
      w.node.classList.toggle('danger', w.y > bottomLimit - 70);
      if (w.y > bottomLimit) {
        this.loseLife(w);
        i--;
      }
    }
    if (now - this.lastSpawn > this.spawnInterval() && this.words.length < 7) {
      this.spawn(now);
      this.lastSpawn = now;
    }
    // 实时 WPM（全部正确字符，含空格折算不适用——游戏内单词由系统空格分开，按字符计算）
    var mins = (now - this.tStart) / 60000;
    var wpm = mins > 0 ? (this.totalCorrect / 5) / mins : 0;
    this.els.cWpm.querySelector('b').textContent = fmt(wpm);
  };

  WordGame.prototype.updateHUD = function () {
    this.els.cScore.querySelector('b').textContent = this.score;
    this.els.cCombo.querySelector('b').textContent = this.combo;
    this.els.cLives.querySelector('.hearts').textContent = this.lives > 0 ? '❤'.repeat(this.lives) + '♡'.repeat(3 - this.lives) : '♡♡♡';
  };

  WordGame.prototype.gameOver = function () {
    this.stop();
    var mins = (performance.now() - this.tStart) / 60000;
    var wpm = (this.totalCorrect / 5) / mins;
    var acc = this.totalPresses ? this.totalCorrect / this.totalPresses : 0;
    addXP(Math.round(this.score / 10));
    state.sessions += 1;
    save(); updateHUD();

    clear($app);
    var view = el('div', 'view panel');
    var hero = el('div', 'result-hero');
    hero.innerHTML = '<div style="color:var(--muted);font-size:.85rem">词汇风暴 · 游戏结束</div>';
    var big = el('div', 'result-wpm'); big.innerHTML = this.score + ' <span class="unit">分</span>';
    hero.appendChild(big);
    view.appendChild(hero);

    var grid = el('div', 'result-grid');
    function stat(cls, v, l) { var b = el('div', 'rstat ' + cls); b.innerHTML = '<div class="v">' + v + '</div><div class="l">' + l + '</div>'; grid.appendChild(b); }
    stat('raw', fmt(wpm), '游戏内速度 WPM（参考）');
    stat('acc', pct(clamp(acc, 0, 1)), '按键准确率');
    stat('good', this.killed, '摧毁单词');
    stat('bad', this.escaped, '漏网单词');
    view.appendChild(grid);
    var note = el('p', 'sub');
    note.style.textAlign = 'center';
    note.textContent = '最高连击 ' + this.maxCombo + ' · 游戏速度 WPM 仅为参考，正式英文 WPM 请使用计时测试。';
    view.appendChild(note);

    var acts = el('div', 'result-actions');
    var b1 = el('button', 'btn primary', '↻ 再来一局');
    b1.addEventListener('click', function () { viewGame(); });
    var b2 = el('button', 'btn', '返回首页');
    b2.addEventListener('click', function () { route('home'); });
    acts.appendChild(b1); acts.appendChild(b2);
    view.appendChild(acts);
    $app.appendChild(view);
  };

  WordGame.prototype.stop = function () {
    this.running = false;
    cancelAnimationFrame(this.raf);
    if (this.keyHandler) document.removeEventListener('keydown', this.keyHandler);
    if (currentGame === this) currentGame = null;
  };

  /* ============================================================
   * 视图：WPM 说明
   * ============================================================ */
  function viewAbout() {
    clear($app);
    var wrap = el('div', 'view panel about-panel');
    wrap.appendChild(el('h1', null, '📖 WPM 与打字指标说明'));
    wrap.insertAdjacentHTML('beforeend',
      '<p><b>WPM（Words Per Minute，每分钟单词数）</b>是英文打字速度的国际通用度量。KeyCraft 严格使用：</p>' +
      '<div class="formula">WPM = (正确输入的英文字符数 ÷ 5) ÷ 经过的分钟数</div>' +
      '<h2>三个关键约定</h2>' +
      '<ul>' +
      '<li><b>正确字符</b>：文本中每个位置<b>第一次敲对</b>计 1 个正确字符。敲错后用退格改正，不重复计数——这样 WPM 不会因为反复修改而虚高。</li>' +
      '<li><b>空格与标点全部计入</b>：空格、逗号、句号、引号等都和字母一样算作一个字符。这也是 monkeytype、typing.com 等主流工具的做法，保证结果可以横向比较。</li>' +
      '<li><b>除以 5</b>：一个“标准单词”按平均 5 个字符（含空格）折算。</li>' +
      '</ul>' +
      '<h2>举例</h2>' +
      '<div class="example-box">60 秒（1 分钟）正确输入 150 个字符：<br><code>(150 ÷ 5) ÷ 1 = 30 WPM</code><br>30 秒内输入同样 150 个字符则是 60 WPM。</div>' +
      '<h2>结果页的其它指标</h2>' +
      '<ul>' +
      '<li><b>原始速度</b> =（全部击键数 ÷ 5）÷ 分钟。包含敲错的键，用来观察你的“手速上限”。</li>' +
      '<li><b>准确率</b> = 第一次正确的字符数 ÷ 全部击键数 × 100%。</li>' +
      '<li><b>错误击键</b>：按错键的总次数；错键热力图按“目标字符”聚合，告诉你哪些字母需要加练。</li>' +
      '<li><b>每秒速度曲线</b>：每一秒的瞬时 WPM，帮助发现疲劳或节奏不稳的时段。</li>' +
      '</ul>' +
      '<h2>参考水平</h2>' +
      '<ul><li>20–30 WPM：刚学会盲打</li><li>40 WPM：满足日常学习与办公</li><li>60 WPM：熟练打字员水平</li><li>80+ WPM：高速输入</li></ul>' +
      '<h2>练习建议</h2>' +
      '<ul><li>先准确率、后速度：保持 97% 以上再提速。</li>' +
      '<li>手指始终回到基准键 <span class="keyhint">A S D F</span> / <span class="keyhint">J K L ;</span>。</li>' +
      '<li>眼睛看屏幕，绝不看键盘；用虚拟键盘的颜色提示代替低头。</li>' +
      '<li>短而勤：每天 2 组 10 分钟，胜过一周一次 2 小时。</li>' +
      '</ul>' +
      '<p class="note">⚠️ WPM 只对英文练习文本报告。本应用界面与讲解使用中文，但中文活动不计入英文 WPM。</p>'
    );
    $app.appendChild(wrap);
  }

  /* ---------------- 弹窗 ---------------- */
  var modalMask = $('#modal-mask');
  function openModal() { modalMask.hidden = false; }
  function closeModal() { modalMask.hidden = true; }
  $('#modal-close').addEventListener('click', closeModal);
  modalMask.addEventListener('click', function (e) { if (e.target === modalMask) closeModal(); });

  /* ---------------- 路由 / HUD ---------------- */
  var routes = { home: viewHome, lessons: viewLessons, test: viewTest, drill: viewDrill, game: viewGame, about: viewAbout };
  function route(name) {
    if (currentRun) { currentRun.destroy(null); currentRun = null; }
    if (currentGame) { currentGame.stop(); currentGame = null; }
    (routes[name] || viewHome)();
    document.querySelectorAll('.navbtn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.nav === name);
    });
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('[data-nav]').forEach(function (n) {
    n.addEventListener('click', function () { route(n.dataset.nav); });
  });

  function updateHUD() {
    $('#hud-xp').innerHTML = '⚡ <b>' + state.xp + '</b><i>XP</i>';
    $('#hud-streak').innerHTML = '🔥 <b>' + state.streak.days + '</b><i>天</i>';
    var btn = $('#sound-toggle');
    btn.textContent = Sound.enabled ? '🔊' : '🔇';
  }
  $('#sound-toggle').addEventListener('click', function () {
    Sound.enabled = !Sound.enabled;
    state.sound = Sound.enabled;
    save(); updateHUD();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modalMask.hidden) { closeModal(); }
  });

  /* ---------------- 启动 ---------------- */
  load();
  updateHUD();
  route('home');
})();
