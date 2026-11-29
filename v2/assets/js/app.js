/* ============ 全局应用层 ============ */
(function (global) {
  'use strict';

  var App = global.App = {};
  var ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    home: '<path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/>',
    family: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.5" cy="9.5" r="2.1"/><path d="M15.8 20c0-2.2 1-3.8 2.9-3.8s2.3 1.1 2.3 2.4"/>',
    medical: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    community: '<path d="M4 5h16v11H10l-6 4z"/><path d="M8 9h8M8 12.5h5"/>',
    shop: '<path d="M4 7h16l-1.4 12.2H5.4z"/><path d="M8.5 7a3.5 3.5 0 0 1 7 0"/>',
    shield: '<path d="M12 3l7 3v6c0 4.8-3 7.8-7 9-4-1.2-7-4.2-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
    phone: '<path d="M6.5 3h3l1.8 4.4-2.3 1.4a11.5 11.5 0 0 0 5.7 5.7l1.4-2.3L20.5 14v3a2.5 2.5 0 0 1-2.7 2.5A16.5 16.5 0 0 1 3.5 5.7 2.5 2.5 0 0 1 6 3z"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"/>',
    camera: '<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.4"/><path d="M8 6l1.5-2h5L16 6"/>',
    alert: '<path d="M12 3 2.5 20h19z"/><path d="M12 9v5M12 17h.01"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.3-5.5-2.9-5.5 2.9 1-6.3L3 9.6l6.2-.9z"/>',
    cart: '<circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M3 4h2l2.5 11h11L21 7H6"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 21c0-4.1 3.4-7 7.5-7s7.5 2.9 7.5 7"/>',
    volume: '<path d="M4 9h3l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="M4 12.5 9 17.5 20 6.5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
    send: '<path d="M4 12 20 4l-7 16-2-6z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    play: '<path d="M8 5l12 7-12 7z"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    map: '<path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    flag: '<path d="M6 21V4h11l-2 4 2 4H6"/>',
    heart: '<path d="M12 20s-7-4.4-7-9.3A4 4 0 0 1 12 8a4 4 0 0 1 7 2.7C19 15.6 12 20 12 20z"/>',
    bell: '<path d="M6 9a6 6 0 0 1 12 0v5l2 3H4l2-3z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    list: '<path d="M4 6h16M4 12h16M4 18h16"/>'
  };

  App.icon = function (name, extraClass) {
    var p = ICONS[name] || '<circle cx="12" cy="12" r="8"/>';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' +
      (extraClass ? ' class="' + extraClass + '"' : '') + '>' + p + '</svg>';
  };

  App.logo = function () {
    return '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M4 15 16 5l12 10"/><path d="M8 13v14h16V13"/>' +
      '<path d="M16 24s-5-3-5-6.2A2.8 2.8 0 0 1 16 16a2.8 2.8 0 0 1 5 1.8C21 21 16 24 16 24z" fill="currentColor" stroke="none"/>' +
      '</svg>';
  };

  App.esc = function (s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  App.img = DB.img;

  App.imgTag = function (prompt, size, alt, cls) {
    return '<img class="' + (cls || '') + '" src="' + App.img(prompt, size) + '" alt="' + App.esc(alt || '') +
      '" loading="lazy" onerror="App.imgFail(this)">';
  };

  App.imgFail = function (el) {
    el.classList.add('img-fail');
    el.removeAttribute('src');
  };

  App.money = function (n) {
    var v = Number(n) || 0;
    return '¥' + v.toFixed(2).replace(/\.00$/, '');
  };

  App.ago = function (ts) {
    var d = Date.now() - ts;
    if (d < 60 * 1000) return '刚刚';
    if (d < 60 * 60 * 1000) return Math.floor(d / 60000) + ' 分钟前';
    if (d < 24 * 60 * 60 * 1000) return Math.floor(d / 3600000) + ' 小时前';
    if (d < 30 * 24 * 60 * 60 * 1000) return Math.floor(d / 86400000) + ' 天前';
    return App.fmtDate(ts);
  };

  App.fmtDate = function (ts) {
    var d = new Date(ts);
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };

  App.fmtTime = function (ts) {
    var d = new Date(ts);
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return p(d.getHours()) + ':' + p(d.getMinutes());
  };

  /* ---------- Toast ---------- */
  App.toast = function (msg, type) {
    var root = document.getElementById('toast-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'toast-root';
      document.body.appendChild(root);
    }
    var el = document.createElement('div');
    el.className = 'toast' + (type ? ' toast--' + type : '');
    var ic = type === 'ok' ? 'check' : (type === 'error' ? 'alert' : (type === 'warn' ? 'alert' : 'bell'));
    el.innerHTML = App.icon(ic) + '<span>' + App.esc(msg) + '</span>';
    el.setAttribute('role', 'status');
    root.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transition = 'opacity .2s';
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 220);
    }, 3200);
  };

  /* ---------- 弹窗 ---------- */
  App.modal = function (opts) {
    opts = opts || {};
    var mask = document.createElement('div');
    mask.className = 'modal-mask';
    var actions = opts.actions || [];
    var html = '<div class="modal" role="dialog" aria-modal="true" aria-label="' + App.esc(opts.title || '提示') + '">' +
      '<div class="modal__hd"><h2 class="modal__title">' + App.esc(opts.title || '提示') + '</h2>' +
      (opts.locked ? '' : '<button class="icon-btn" data-close aria-label="关闭">' + App.icon('close') + '</button>') +
      '</div><div class="modal__bd">' + (opts.body || '') + '</div>';
    if (actions.length) {
      html += '<div class="modal__ft">' + actions.map(function (a, i) {
        return '<button class="btn ' + (a.kind === 'primary' ? 'btn--primary' : a.kind === 'danger' ? 'btn--danger' : '') +
          '" data-act="' + i + '">' + App.esc(a.label) + '</button>';
      }).join('') + '</div>';
    }
    html += '</div>';
    mask.innerHTML = html;
    document.body.appendChild(mask);
    document.body.style.overflow = 'hidden';

    var closed = false;
    var openedAt = Date.now();
    function close() {
      if (closed) return;
      closed = true;
      if (mask.parentNode) mask.parentNode.removeChild(mask);
      if (!document.querySelector('.modal-mask, .drawer-mask')) document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      if (typeof opts.onClose === 'function') opts.onClose();
    }
    function onKey(e) { if (e.key === 'Escape' && !opts.locked) close(); }
    document.addEventListener('keydown', onKey);

    mask.addEventListener('click', function (e) {
      if (e.target === mask && !opts.locked && Date.now() - openedAt > 350) close();
      var cb = e.target.closest('[data-close]');
      if (cb) close();
      var act = e.target.closest('[data-act]');
      if (act) {
        var a = actions[Number(act.getAttribute('data-act'))];
        if (!a) return;
        var keep = a.onClick ? a.onClick(close, mask) : false;
        if (keep !== true) close();
      }
    });

    var focusEl = mask.querySelector('[data-act], [data-close], button, input, select, textarea');
    if (focusEl) setTimeout(function () { focusEl.focus(); }, 40);
    return { el: mask, close: close };
  };

  App.confirm = function (opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      App.modal({
        title: opts.title || '请确认',
        body: '<p style="font-size:1.05rem;font-weight:700">' + App.esc(opts.message || '') + '</p>',
        actions: [
          { label: opts.cancelText || '取消', onClick: function () { resolve(false); } },
          { label: opts.okText || '确定', kind: opts.danger ? 'danger' : 'primary', onClick: function () { resolve(true); } }
        ]
      });
    });
  };

  /* ---------- 抽屉 ---------- */
  App.drawer = function (opts) {
    opts = opts || {};
    var mask = document.createElement('div');
    mask.className = 'drawer-mask';
    mask.innerHTML = '<div class="drawer" role="dialog" aria-modal="true" aria-label="' + App.esc(opts.title || '详情') + '">' +
      '<div class="drawer__hd"><h2 class="modal__title grow">' + App.esc(opts.title || '详情') + '</h2>' +
      '<button class="icon-btn" data-close aria-label="关闭">' + App.icon('close') + '</button></div>' +
      '<div class="drawer__bd">' + (opts.body || '') + '</div>' +
      (opts.footer ? '<div class="drawer__ft">' + opts.footer + '</div>' : '') + '</div>';
    document.body.appendChild(mask);
    document.body.style.overflow = 'hidden';
    function close() {
      if (mask.parentNode) mask.parentNode.removeChild(mask);
      if (!document.querySelector('.modal-mask, .drawer-mask')) document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    mask.addEventListener('click', function (e) {
      if (e.target === mask) { close(); return; }
      if (e.target.closest('[data-close]')) close();
    });
    return { el: mask, close: close };
  };

  /* ---------- 语音朗读 ---------- */
  var voicesCache = [];
  function loadVoices() {
    if (!('speechSynthesis' in global)) return;
    voicesCache = global.speechSynthesis.getVoices() || [];
  }
  if ('speechSynthesis' in global) {
    loadVoices();
    global.speechSynthesis.onvoiceschanged = loadVoices;
  }

  App.canSpeak = function () { return 'speechSynthesis' in global; };

  App.say = function (text) {
    if (!App.canSpeak()) {
      App.toast('当前浏览器不支持语音朗读，建议使用 Chrome 或 Edge。', 'warn');
      return;
    }
    var t = String(text || '').trim();
    if (!t) { App.toast('没有可朗读的内容'); return; }
    try { global.speechSynthesis.cancel(); } catch (e) { }
    var u = new SpeechSynthesisUtterance(t.slice(0, 1200));
    u.lang = 'zh-CN';
    u.rate = 0.85;
    u.pitch = 1;
    if (!voicesCache.length) loadVoices();
    for (var i = 0; i < voicesCache.length; i++) {
      if (/zh[-_]CN|Chinese|中文/i.test(voicesCache[i].lang + ' ' + voicesCache[i].name)) {
        u.voice = voicesCache[i];
        break;
      }
    }
    global.speechSynthesis.speak(u);
    App.toast('正在朗读…', 'ok');
  };

  App.stopSay = function () {
    if (App.canSpeak()) { try { global.speechSynthesis.cancel(); } catch (e) { } }
  };

  App.voiceInput = function (opts) {
    opts = opts || {};
    var SR = global.SpeechRecognition || global.webkitSpeechRecognition;
    var rec = null;
    var active = false;
    var finished = false;
    var closed = false;
    var hadError = false;

    var m = App.modal({
      title: opts.title || '语音输入',
      body: '<div class="stack">' +
        '<div class="alert alert--info">' + App.icon('mic') +
        '<div><strong>点击“开始说话”，并允许浏览器使用麦克风。</strong><br>请靠近麦克风，在安静环境中慢慢说。</div></div>' +
        '<p class="alert alert--info" id="voiceStatus" role="status"></p>' +
        '<button class="btn btn--primary btn--lg btn--block" id="voiceStart" type="button">' +
        App.icon('mic') + '<span>开始说话</span></button>' +
        '<div class="field"><label for="voiceTextResult">识别结果 / 文字输入</label>' +
        '<textarea class="textarea" id="voiceTextResult" maxlength="200" placeholder="也可以直接在这里打字">' +
        App.esc(opts.initialValue || '') + '</textarea>' +
        '<p class="hint">识别不准确时可以手动修改，确认后再使用。</p></div>' +
        '<button class="btn btn--block" id="voiceUseText" type="button">使用这段文字</button>' +
        '</div>',
      onClose: function () { closed = true; stopRecognition(); }
    });

    function setStatus(text, type) {
      var el = document.getElementById('voiceStatus');
      if (!el) return;
      el.className = 'alert alert--' + (type || 'info');
      el.textContent = text;
    }

    function resetButton() {
      var btn = document.getElementById('voiceStart');
      if (!btn) return;
      btn.classList.remove('btn--danger');
      btn.classList.add('btn--primary');
      btn.innerHTML = App.icon('mic') + '<span>开始说话</span>';
    }

    function stopRecognition() {
      if (rec) {
        try { rec.stop(); } catch (e) { }
        rec = null;
      }
      active = false;
      if (!closed) resetButton();
    }

    function finish(text) {
      text = String(text || '').trim();
      if (!text) { App.toast('请先说话或输入文字', 'warn'); return; }
      if (finished || closed) return;
      finished = true;
      stopRecognition();
      m.close();
      if (typeof opts.onResult === 'function') opts.onResult(text);
      App.toast('已使用输入内容：' + text, 'ok');
    }

    function startRecognition() {
      if (!SR || !global.isSecureContext) return;
      if (active) {
        stopRecognition();
        setStatus('识别已停止，请确认下方文字。', 'info');
        return;
      }
      hadError = false;
      try {
        rec = new SR();
        rec.lang = 'zh-CN';
        rec.interimResults = true;
        rec.continuous = false;
        rec.maxAlternatives = 1;
        rec.onstart = function () {
          if (closed) return;
          active = true;
          var btn = document.getElementById('voiceStart');
          if (btn) {
            btn.classList.remove('btn--primary');
            btn.classList.add('btn--danger');
            btn.innerHTML = App.icon('mic') + '<span>停止说话</span>';
          }
          setStatus('正在聆听，请开始说话……', 'ok');
          App.toast('正在聆听，请开始说话', 'ok');
        };
        rec.onresult = function (ev) {
          if (closed) return;
          var finalText = '';
          var interimText = '';
          for (var i = ev.resultIndex; i < ev.results.length; i++) {
            var transcript = ev.results[i][0].transcript;
            if (ev.results[i].isFinal) finalText += transcript;
            else interimText += transcript;
          }
          var box = document.getElementById('voiceTextResult');
          if (box && (finalText || interimText)) box.value = finalText || interimText;
          if (finalText) finish(finalText);
        };
        rec.onerror = function (ev) {
          hadError = true;
          active = false;
          resetButton();
          if (closed || finished) return;
          var messages = {
            'not-allowed': '麦克风权限未开启。请点击地址栏左侧的锁形图标，允许麦克风后重试。',
            'service-not-allowed': '浏览器语音识别服务未开启，请改用文字输入。',
            'network': '语音识别服务连接失败，请检查网络或改用文字输入。',
            'no-speech': '没有听到声音，请靠近麦克风后重试。',
            'audio-capture': '没有检测到可用麦克风，请检查设备。',
            'aborted': '语音识别已停止。'
          };
          var msg = messages[ev.error] || '语音识别失败，请重试或改用文字输入。';
          setStatus(msg, ev.error === 'aborted' ? 'info' : 'error');
          if (ev.error !== 'aborted') App.toast(msg, 'warn');
        };
        rec.onend = function () {
          active = false;
          rec = null;
          resetButton();
          if (closed || finished || hadError) return;
          var box = document.getElementById('voiceTextResult');
          if (box && box.value.trim()) setStatus('识别结束，请确认下方文字后点击“使用这段文字”。', 'ok');
          else setStatus('没有识别到内容，请重试或直接输入文字。', 'warn');
        };
        setStatus('正在请求麦克风权限，请在浏览器提示中点击“允许”。', 'info');
        rec.start();
      } catch (e) {
        rec = null;
        active = false;
        resetButton();
        setStatus('语音识别启动失败，请检查麦克风权限或改用文字输入。', 'error');
        App.toast('语音识别启动失败，请改用文字输入', 'warn');
      }
    }

    var startBtn = document.getElementById('voiceStart');
    var useTextBtn = document.getElementById('voiceUseText');
    if (useTextBtn) useTextBtn.addEventListener('click', function () {
      finish(document.getElementById('voiceTextResult').value);
    });
    if (!SR) {
      if (startBtn) startBtn.disabled = true;
      setStatus('当前浏览器不支持语音识别，请直接使用下方文字输入。', 'warn');
      App.toast('当前浏览器无法语音识别，已提供文字输入', 'warn');
    } else if (!global.isSecureContext) {
      if (startBtn) startBtn.disabled = true;
      setStatus('当前环境不支持语音识别，请通过 HTTPS 或 localhost 打开，或直接使用文字输入。', 'warn');
      App.toast('当前环境无法语音识别，请使用文字输入', 'warn');
    } else {
      if (startBtn) startBtn.addEventListener('click', startRecognition);
      setStatus('准备就绪。点击“开始说话”后，请在浏览器提示中允许麦克风。', 'info');
      App.toast('语音输入已打开，请按提示允许麦克风权限', 'ok');
    }
    setTimeout(function () {
      var target = !SR || !global.isSecureContext ? document.getElementById('voiceTextResult') : startBtn;
      if (target) target.focus();
    }, 60);
  };

  /* 按住录一句，松开后把识别文字交给搜索框 */
  App.voiceRecord = function (opts) {
    opts = opts || {};
    var SR = global.SpeechRecognition || global.webkitSpeechRecognition;
    var MAX = 60;
    var media = { rec: null, chunks: [], stream: null, startedAt: 0, timer: null };
    var sr = null, transcript = '', busy = false, closed = false, stopped = false;

    var m = App.modal({
      title: opts.title || '语音搜索',
      body: '<div class="stack">' +
        '<div class="alert alert--info">' + App.icon('mic') +
        '<div><strong>按住下面的按钮说话，松开后自动填到搜索栏。</strong><br>第一次使用请允许麦克风，最长录 ' + MAX + ' 秒。</div></div>' +
        '<p class="alert alert--info" id="vrStatus" role="status">准备就绪，按住按钮开始说话。</p>' +
        '<button class="btn btn--primary btn--lg btn--block" id="vrBtn" type="button" style="touch-action:none;user-select:none">' +
        App.icon('mic') + '<span>按住说话</span></button>' +
        '<div id="vrFallback" style="display:none">' +
        (opts.chips && opts.chips.length
          ? '<p class="muted tiny">没听到清楚的话？点下面的常用词直接填入：</p>' +
            '<div class="row wrapflex mt1" id="vrChips">' + opts.chips.map(function (c) {
              return '<button class="btn btn--sm" type="button" data-chip="' + App.esc(c) + '">' + App.esc(c) + '</button>';
            }).join('') + '</div>'
          : '') +
        '<div class="field mt2"><label for="vrText">也可以直接打字</label>' +
        '<input class="input" id="vrText" maxlength="40" placeholder="输入后点下面的按钮">' +
        '<button class="btn btn--block mt1" id="vrUse" type="button">用这段文字搜索</button></div>' +
        '</div></div>',
      onClose: function () {
        closed = true;
        cleanup();
      }
    });

    function status(text, type) {
      var el = document.getElementById('vrStatus');
      if (!el) return;
      el.className = 'alert alert--' + (type || 'info');
      el.textContent = text;
    }
    function btnLabel(text, danger) {
      var b = document.getElementById('vrBtn');
      if (!b) return;
      b.classList.toggle('btn--primary', !danger);
      b.classList.toggle('btn--danger', !!danger);
      b.innerHTML = App.icon('mic') + '<span>' + text + '</span>';
    }
    function showFallback(message) {
      var f = document.getElementById('vrFallback');
      if (f) f.style.display = '';
      if (message) status(message, 'warn');
      var t = document.getElementById('vrText');
      if (t) t.focus();
    }
    function stopStream() {
      if (media.stream) {
        media.stream.getTracks().forEach(function (t) { t.stop(); });
        media.stream = null;
      }
      if (media.timer) { clearInterval(media.timer); media.timer = null; }
    }
    function cleanup() {
      stopStream();
      if (media.rec && media.rec.state === 'recording') { try { media.rec.stop(); } catch (e) { } }
      media.rec = null;
      if (sr) { try { sr.stop(); } catch (e) { } sr = null; }
      busy = false;
    }
    function use(text) {
      text = String(text || '').replace(/[\s。，,.；;！!？?]/g, '');
      if (!text) {
        showFallback('没有识别到文字，请重新录一次，或点常用词、直接打字。');
        return;
      }
      closed = true;
      cleanup();
      m.close();
      if (typeof opts.onResult === 'function') opts.onResult(text);
      App.toast('已填入：' + text, 'ok');
    }
    function finalize() {
      if (closed) return;
      var text = transcript.trim();
      if (text) { use(text); return; }
      btnLabel('按住说话', false);
      showFallback('没有识别到文字。可以再录一次，或点常用词、直接打字。');
    }
    function startRecording() {
      if (busy || closed) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
        showFallback('当前浏览器不支持录音，请使用常用词或直接打字。');
        return;
      }
      busy = true;
      transcript = '';
      stopped = false;
      status('正在请求麦克风权限，请在浏览器提示中点击“允许”。', 'info');
      btnLabel('松开结束', true);
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (closed || stopped || !busy) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
        media.stream = stream;
        media.chunks = [];
        media.startedAt = Date.now();
        try {
          media.rec = new MediaRecorder(stream);
          media.rec.ondataavailable = function (e) { if (e.data && e.data.size) media.chunks.push(e.data); };
          media.rec.start();
        } catch (e) { media.rec = null; }
        status('正在听您说话……说完松开按钮（最长 ' + MAX + ' 秒）。', 'ok');
        media.timer = setInterval(function () {
          var s = Math.floor((Date.now() - media.startedAt) / 1000);
          var el = document.getElementById('vrStatus');
          if (el) el.textContent = '正在听您说话…… 已录 ' + s + ' 秒（最长 ' + MAX + ' 秒）';
          if (s >= MAX) stopRecording();
        }, 200);
        if (SR) {
          try {
            sr = new SR();
            sr.lang = 'zh-CN';
            sr.interimResults = true;
            sr.continuous = true;
            sr.onresult = function (ev) {
              var text = '';
              for (var i = 0; i < ev.results.length; i++) text += ev.results[i][0].transcript;
              transcript = text;
            };
            sr.onerror = function () { };
            sr.start();
          } catch (e) { sr = null; }
        }
      }).catch(function (err) {
        busy = false;
        btnLabel('按住说话', false);
        var name = err && err.name ? err.name : '';
        status(name === 'NotAllowedError' ? '麦克风权限被拒绝。可以点常用词或直接打字。' : '无法使用麦克风。可以点常用词或直接打字。', 'error');
        showFallback();
      });
    }
    function stopRecording() {
      if (!busy || stopped) return;
      stopped = true;
      busy = false;
      stopStream();
      if (media.rec && media.rec.state === 'recording') {
        try { media.rec.stop(); } catch (e) { }
      }
      media.rec = null;
      btnLabel('正在识别…', false);
      status('正在把您说的话转成文字……', 'ok');
      if (sr) {
        try { sr.stop(); } catch (e) { }
      }
      setTimeout(finalize, 900);
    }

    var b = document.getElementById('vrBtn');
    if (b) {
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        startRecording();
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
        b.addEventListener(ev, function (e) { if (e) e.preventDefault(); stopRecording(); });
      });
      b.addEventListener('keydown', function (e) {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); startRecording(); }
      });
      b.addEventListener('keyup', function (e) {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stopRecording(); }
      });
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }
    var chips = document.getElementById('vrChips');
    if (chips) chips.addEventListener('click', function (e) {
      var c = e.target.closest('[data-chip]');
      if (c) use(c.getAttribute('data-chip'));
    });
    var useBtn = document.getElementById('vrUse');
    if (useBtn) useBtn.addEventListener('click', function () {
      use(document.getElementById('vrText').value);
    });
  };

  App.readPage = function () {
    var el = document.querySelector('[data-read]') || document.querySelector('main');
    if (!el) return;
    App.say(el.innerText.replace(/\s+/g, ' ').slice(0, 900));
  };

  /* ---------- 主题 / 字号 ---------- */
  var SCALES = ['1', '1.15', '1.3'];

  App.mode = function () { return document.documentElement.getAttribute('data-mode') || 'normal'; };

  App.applyMode = function () {
    var m = 'normal', s = '1';
    try {
      m = localStorage.getItem('yl:mode') || 'normal';
      s = localStorage.getItem('yl:scale') || '1';
    } catch (e) { }
    if (m !== 'elder') m = 'normal';
    if (SCALES.indexOf(s) === -1) s = '1';
    document.documentElement.setAttribute('data-mode', m);
    document.documentElement.setAttribute('data-scale', s);
    var sw = document.getElementById('modeSwitch');
    if (sw) {
      sw.setAttribute('aria-pressed', m === 'elder' ? 'true' : 'false');
      var txt = document.getElementById('modeSwitchText');
      if (txt) txt.textContent = m === 'elder' ? '老年模式 开' : '老年模式 关';
    }
  };

  App.toggleMode = function () {
    var next = App.mode() === 'elder' ? 'normal' : 'elder';
    try {
      localStorage.setItem('yl:mode', next);
      if (next === 'elder' && !localStorage.getItem('yl:scale')) localStorage.setItem('yl:scale', '1.15');
    } catch (e) { }
    App.applyMode();
    App.toast(next === 'elder' ? '已开启老年模式：字更大、对比度更高' : '已切换回标准模式', 'ok');
  };

  App.bumpScale = function (dir) {
    var cur = document.documentElement.getAttribute('data-scale') || '1';
    var i = SCALES.indexOf(cur);
    if (i < 0) i = 0;
    i = Math.max(0, Math.min(SCALES.length - 1, i + dir));
    try { localStorage.setItem('yl:scale', SCALES[i]); } catch (e) { }
    App.applyMode();
    App.toast('字号：' + { '1': '标准', '1.15': '较大', '1.3': '最大' }[SCALES[i]], 'ok');
  };

  /* ---------- 会话 ---------- */
  App.currentUser = function () { return DB.session(); };

  App.requireLogin = function () {
    var u = DB.session();
    if (u) return u;
    var file = location.pathname.split('/').pop() || 'home.html';
    var next = file + (location.search || '');
    location.replace('index.html?next=' + encodeURIComponent(next));
    return null;
  };

  App.logout = function () {
    App.confirm({ title: '退出登录', message: '确定要退出当前账号吗？', okText: '退出登录', danger: true })
      .then(function (ok) {
        if (!ok) return;
        DB.logout();
        location.replace('index.html');
      });
  };

  /* ---------- 左侧竖向导航 / 顶部工具条 ---------- */
  var TABS = [
    { key: 'home', label: '首页', href: 'home.html', icon: 'home' },
    { key: 'family', label: '家庭空间', href: 'family.html', icon: 'family' },
    { key: 'care', label: '安心照护', href: 'care.html', icon: 'heart' },
    { key: 'medical', label: '就医挂号', href: 'medical.html', icon: 'medical' },
    { key: 'community', label: '生活社区', href: 'community.html', icon: 'community' },
    { key: 'play', label: '颐乐时光', href: 'play.html', icon: 'star' },
    { key: 'shop', label: '安心购物', href: 'shop.html', icon: 'shop' },
    { key: 'safety', label: '防诈课堂', href: 'safety.html', icon: 'shield' }
  ];

  App.mountChrome = function (opts) {
    opts = opts || {};
    var header = document.getElementById('app-header');
    document.body.classList.add('has-side');

    if (header) {
      header.innerHTML =
        '<aside class="sidebar" id="sideBar" aria-label="主要导航">' +
        '<a class="side-brand" href="home.html"><span class="brand__logo">' + App.logo() + '</span>' +
        '<span><strong>银龄相伴</strong><small>老年友好一站式服务平台</small></span></a>' +
        '<p class="side-label">主要功能</p>' +
        '<nav class="side-nav">' + TABS.map(function (t) {
          return '<a class="side-link' + (t.key === opts.active ? ' active' : '') + '" href="' + t.href + '"' +
            (t.key === opts.active ? ' aria-current="page"' : '') + '>' + App.icon(t.icon) + '<span>' + t.label + '</span></a>';
        }).join('') + '</nav>' +
        '<p class="side-label">帮助与安全</p>' +
        '<div class="side-nav">' +
        '<button class="side-link" type="button" data-side="service">' + App.icon('phone') + '<span>人工客服</span></button>' +
        '<button class="side-link" type="button" data-side="read" id="readPageBtn">' + App.icon('volume') + '<span>朗读本页</span></button>' +
        '<button class="side-link side-link--danger" type="button" data-side="sos">' + App.icon('alert') + '<span>紧急求助</span></button>' +
        '</div>' +
        '<div class="side-foot">大字 · 高对比<br>可随时切换老年模式</div>' +
        '</aside>' +
        '<div class="side-mask" id="sideMask" hidden></div>' +
        '<div class="shell-top">' +
        '<button class="icon-btn menu-btn" id="sideToggle" type="button" aria-label="打开菜单" aria-expanded="false">' + App.icon('list') + '<span>菜单</span></button>' +
        '<div class="header-tools">' +
        '<button class="mode-switch" id="modeSwitch" aria-pressed="false">' +
        '<span class="mode-switch__dot" aria-hidden="true"></span><span id="modeSwitchText">老年模式 关</span></button>' +
        '<div class="scale-group" role="group" aria-label="字号调整">' +
        '<button type="button" data-scale="dec" aria-label="缩小字号">A-</button>' +
        '<button type="button" data-scale="inc" aria-label="放大字号">A+</button></div>' +
        (opts.noLogout ? '' : '<button class="icon-btn" id="logoutBtn" aria-label="退出登录">' + App.icon('user') + '<span>退出</span></button>') +
        '</div></div>';
    }
    var tabbar = document.getElementById('app-tabbar');
    if (tabbar) tabbar.innerHTML = '';

    var side = document.getElementById('sideBar');
    var mask = document.getElementById('sideMask');
    var toggle = document.getElementById('sideToggle');
    function closeSide() {
      if (!side) return;
      side.classList.remove('open');
      if (mask) mask.hidden = true;
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    }
    if (toggle) toggle.addEventListener('click', function () {
      if (!side) return;
      var open = side.classList.toggle('open');
      if (mask) mask.hidden = !open;
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    if (mask) mask.addEventListener('click', closeSide);
    if (side) side.addEventListener('click', function (e) {
      var b = e.target.closest('[data-side]');
      if (b) {
        var act = b.getAttribute('data-side');
        closeSide();
        if (act === 'service') { if (App.serviceModal) App.serviceModal(); }
        else if (act === 'sos') App.emergency();
        return;
      }
      if (e.target.closest('a.side-link')) closeSide();
    });

    App.applyMode();

    var sw = document.getElementById('modeSwitch');
    if (sw) sw.addEventListener('click', App.toggleMode);
    var rg = header ? header.querySelector('.scale-group') : null;
    if (rg) {
      rg.addEventListener('click', function (e) {
        var b = e.target.closest('[data-scale]');
        if (!b) return;
        App.bumpScale(b.getAttribute('data-scale') === 'inc' ? 1 : -1);
      });
    }
    var rb = document.getElementById('readPageBtn');
    if (rb) rb.addEventListener('click', function () {
      if (global.speechSynthesis && global.speechSynthesis.speaking) { App.stopSay(); App.toast('已停止朗读'); }
      else App.readPage();
    });
    var lb = document.getElementById('logoutBtn');
    if (lb) lb.addEventListener('click', App.logout);
  };

  /* ---------- 客服 ---------- */
  App.mountService = function () {
    var btn = document.createElement('button');
    btn.className = 'fab';
    btn.type = 'button';
    btn.setAttribute('aria-label', '拨打人工客服电话');
    btn.innerHTML = App.icon('phone') + '<span>人工客服</span>';
    btn.addEventListener('click', App.serviceModal);
    document.body.appendChild(btn);
  };

  App.serviceModal = function () {
    App.modal({
      title: '电话人工客服',
      body: '<div class="stack">' +
        '<div class="alert alert--info">' + App.icon('user') +
        '<div><strong>有不懂的地方，随时打电话问我们。</strong><br>客服人员会用普通话慢慢讲解。</div></div>' +
        '<a class="btn btn--primary btn--lg btn--block" href="tel:4008201234">' + App.icon('phone') + '拨打 400-820-1234</a>' +
        '<p class="muted">服务时间：每天 8:00 – 20:00（演示号码，不会真实拨出）</p>' +
        '<div class="divider"></div>' +
        '<p class="muted tiny">遇到诈骗或紧急情况，请直接拨打 <strong>110</strong> 报警，或拨打反诈专线 <strong>96110</strong>。</p>' +
        '<button class="btn" id="svcRead">' + App.icon('volume') + '朗读客服说明</button>' +
        '</div>'
    });
    setTimeout(function () {
      var b = document.getElementById('svcRead');
      if (b) b.addEventListener('click', function () {
        App.say('人工客服电话是四零零八二零一二三四。服务时间每天早上八点到晚上八点。遇到诈骗请拨打110，反诈专线是96110。');
      });
    }, 30);
  };

  /* ---------- 紧急求助 ---------- */
  App.bindSos = function (btn) {
    if (!btn) return;
    var fill = btn.querySelector('.sos__fill');
    var timer = null, raf = null, startAt = 0;
    var HOLD = 2000;

    function reset() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      clearTimeout(timer);
      timer = null;
      if (fill) fill.style.width = '0%';
    }
    function fire() {
      reset();
      var u = App.currentUser();
      if (!u) { App.toast('请先登录后再使用紧急求助', 'error'); return; }
      App.emergency();
    }
    function tick() {
      var pct = Math.min(100, (Date.now() - startAt) / HOLD * 100);
      if (fill) fill.style.width = pct + '%';
      if (pct >= 100) { fire(); return; }
      raf = requestAnimationFrame(tick);
    }
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      startAt = Date.now();
      tick();
      timer = setTimeout(fire, HOLD + 60);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      btn.addEventListener(ev, function () {
        if (timer || raf) {
          var held = Date.now() - startAt;
          reset();
          if (held < HOLD - 150) shortPress();
        }
      });
    });
    var lastShort = 0;
    function shortPress() {
      if (Date.now() - lastShort < 1200) return;
      lastShort = Date.now();
      App.confirm({
        title: '发送紧急求助',
        message: '将立即通知您家庭组内的所有成员，并提示拨打 120。确定要发送吗？',
        okText: '立即发送', cancelText: '取消', danger: true
      }).then(function (ok) { if (ok) App.emergency(true); });
    }
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shortPress(); }
    });
  };

  App.emergency = function (skipConfirm) {
    var u = App.currentUser();
    if (!u) { App.toast('请先登录后再使用紧急求助', 'error'); return; }
    var fam = DB.myFamily(u.id);
    var sec = 10;
    var m = App.modal({
      title: '紧急求助',
      locked: true,
      body: '<div class="stack center">' +
        '<p style="font-weight:800;font-size:1.05rem">即将通知家人并准备拨打 120</p>' +
        '<div class="countdown" id="cdNum">10</div>' +
        '<p class="muted">倒计时结束后自动发送，若为误触请点击取消。</p>' +
        '</div>',
      actions: [
        { label: '取 消（我没事）', onClick: function () { clearInterval(iv); } },
        { label: '立即发送求助', kind: 'danger', onClick: function () { clearInterval(iv); send(); } }
      ]
    });
    var iv = setInterval(function () {
      sec--;
      var el = document.getElementById('cdNum');
      if (el) el.textContent = String(sec);
      if (sec <= 0) {
        clearInterval(iv);
        m.close();
        send();
      }
    }, 1000);

    function send() {
      var names = fam ? fam.members.filter(function (x) { return x.userId !== u.id; })
        .map(function (x) {
          var mu = DB.userById(x.userId);
          return mu ? mu.name : '家人';
        }) : [];
      var rec = {
        id: DB.uid('sos'), userId: u.id, familyId: fam ? fam.id : null,
        at: Date.now(), notified: names, status: '已发送'
      };
      var list = DB.get('alerts', []);
      list.unshift(rec);
      DB.safeSet('alerts', list);
      App.say('求助已发出，正在通知家人。如需急救，请立即拨打一二零。');
      App.modal({
        title: '求助已发出',
        body: '<div class="stack">' +
          '<div class="alert alert--ok">' + App.icon('check') + '<div><strong>已通知 ' + names.length + ' 位家人</strong><br>' +
          (names.length ? App.esc(names.join('、')) : '您还没有建立家庭，建议先到「家庭」页邀请家人加入。') + '</div></div>' +
          '<p class="muted">这是演示环境，短信通知为模拟。真实场景下平台会同时向家人发送短信与 App 推送。</p>' +
          '<a class="btn btn--danger btn--lg btn--block" href="tel:120">' + App.icon('phone') + '拨打急救电话 120</a>' +
          '<button class="btn btn--block" data-close>我知道了</button>' +
          '</div>'
      });
    }
  };

  /* ---------- 通用：长按 ---------- */
  App.bindLongPress = function (el, ms, cb) {
    var t = null;
    function start(e) {
      if (e) e.preventDefault();
      clearTimeout(t);
      t = setTimeout(function () { t = null; cb(); }, ms);
    }
    function stop() { if (t) { clearTimeout(t); t = null; } }
    el.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { el.addEventListener(ev, stop); });
  };

  /* ---------- 初始化 ---------- */
  DB.seed();
  App.applyMode();

  document.addEventListener('keydown', function (e) {
    if (!e.altKey) return;
    if (e.key === 'e' || e.key === 'E') { e.preventDefault(); App.toggleMode(); }
    if (e.key === 'r' || e.key === 'R') { e.preventDefault(); App.readPage(); }
  });

  /* 页面切换时停止朗读 */
  global.addEventListener('pagehide', App.stopSay);
})(window);
