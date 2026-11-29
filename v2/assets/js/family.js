/* ============ 家庭模块 ============ */
(function () {
  'use strict';

  var user = App.requireLogin();
  if (!user) return;

  App.mountChrome({ title: '家庭', active: 'family' });
  App.mountService();

  var family = DB.myFamily(user.id);
  var head = document.getElementById('familyHead');
  var body = document.getElementById('familyBody');
  var rawInvite = new URLSearchParams(location.search).get('invite') || '';
  var inviteData = decodeInvite(rawInvite);
  var inviteCode = inviteData && inviteData.code ? inviteData.code : '';

  function decodeInvite(raw) {
    if (/^\d{6}$/.test(raw)) return { code: raw };
    if (!raw) return null;
    try {
      var normalized = raw.replace(/-/g, '+').replace(/_/g, '/');
      normalized += '='.repeat((4 - normalized.length % 4) % 4);
      var binary = atob(normalized);
      var bytes = Uint8Array.from(binary, function (c) { return c.charCodeAt(0); });
      var data = JSON.parse(new TextDecoder().decode(bytes));
      if (!data || !data.id || !data.name || !/^\d{6}$/.test(data.code || '')) return null;
      return data;
    } catch (e) {
      return null;
    }
  }

  function encodeInvite(fam) {
    var owner = DB.userById(fam.ownerId);
    var ownerMember = fam.members.filter(function (m) { return m.userId === fam.ownerId; })[0];
    var payload = {
      v: 1, id: fam.id, name: fam.name, code: fam.code, ownerId: fam.ownerId,
      ownerName: owner ? owner.name : (ownerMember && ownerMember.name) || '家长',
      createdAt: fam.createdAt
    };
    try {
      var bytes = new TextEncoder().encode(JSON.stringify(payload));
      var binary = '';
      bytes.forEach(function (b) { binary += String.fromCharCode(b); });
      return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (e) {
      return fam.code;
    }
  }

  function inviteUrl() {
    var url = new URL('family.html', location.href);
    url.search = '?invite=' + encodeURIComponent(encodeInvite(family));
    url.hash = '';
    return url.toString();
  }

  function manualCopy(text) {
    App.modal({
      title: '请手动复制',
      body: '<p class="muted">浏览器没有允许自动复制，请选中下方内容后复制。</p>' +
        '<input class="input mt1" id="manualCopyText" readonly value="' + App.esc(text) + '" aria-label="待复制内容">',
      actions: [{ label: '关闭', kind: 'primary' }]
    });
    setTimeout(function () {
      var input = document.getElementById('manualCopyText');
      if (input) { input.focus(); input.select(); }
    }, 50);
  }

  function copyText(text, successMessage) {
    function legacyCopy() {
      var area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.focus();
      area.select();
      var copied = false;
      try { copied = document.execCommand('copy'); } catch (e) { }
      document.body.removeChild(area);
      if (copied) App.toast(successMessage, 'ok');
      else manualCopy(text);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text)
        .then(function () { App.toast(successMessage, 'ok'); })
        .catch(legacyCopy);
    } else {
      legacyCopy();
    }
  }

  function familyFromInvite(data) {
    return {
      id: data.id, name: data.name, code: data.code, ownerId: data.ownerId || '',
      createdAt: data.createdAt || Date.now(),
      members: [{
        userId: data.ownerId || '', role: '家长', tag: '老人',
        name: data.ownerName || '家长', joinedAt: data.createdAt || Date.now()
      }]
    };
  }


  function randomCode() {
    var codes = DB.get('families', []).map(function (f) { return f.code; });
    for (var i = 0; i < 200; i++) {
      var c = String(Math.floor(100000 + Math.random() * 900000));
      if (codes.indexOf(c) === -1) return c;
    }
    return String(Date.now()).slice(-6);
  }

  /* ---------------- 家庭头 ---------------- */
  function renderHead() {
    if (!family) {
      head.innerHTML =
        '<div class="card">' +
        '<h2 class="card__title">还没有组建家庭</h2>' +
        '<p class="muted mt1">组建家庭后，就能给家人留语音、共享相册，紧急时一键通知全家。</p>' +
        '<div class="field mt2"><label for="famName">给家庭起个名字</label>' +
        '<input class="input" id="famName" maxlength="16" placeholder="例如：张家小屋"></div>' +
        '<button class="btn btn--primary btn--lg btn--block" id="createFam" type="button">创建我的家庭</button>' +
        '</div>' +
        '<div class="card mt2">' +
        '<h2 class="card__title">' + (inviteCode ? '家人邀请你加入家庭' : '已经有家人建好了家庭？') + '</h2>' +
        (inviteCode
          ? '<div class="alert alert--info mt1">' + App.icon('family') + '<div><strong>邀请链接已识别</strong><br>邀请码已自动填好，确认后点击「加入」。</div></div>'
          : '<p class="muted">输入家人告诉您的 6 位邀请码，就能加入。</p>') +
        (rawInvite && !inviteData ? '<p class="alert alert--error mt1" role="alert">邀请链接无效或已损坏，请向家人重新索取。</p>' : '') +
        '<div class="row mt1" style="align-items:stretch">' +
        '<input class="input grow" id="joinCode" maxlength="6" inputmode="numeric" placeholder="6 位邀请码" aria-label="6 位家庭邀请码" value="' + App.esc(inviteCode) + '">' +
        '<button class="btn btn--primary" id="joinFam" type="button">加入</button></div>' +
        '</div>';
      body.classList.add('hide');

      document.getElementById('createFam').addEventListener('click', function () {
        var name = document.getElementById('famName').value.trim();
        if (name.length < 2) { App.toast('请先给家庭起一个 2 个字以上的名字', 'warn'); return; }
        var fam = {
          id: DB.uid('fam'), name: name, code: randomCode(), ownerId: user.id,
          createdAt: Date.now(),
          members: [{ userId: user.id, role: '家长', tag: user.tag || '老人', joinedAt: Date.now() }]
        };
        DB.saveFamily(fam);
        family = fam;
        App.toast('家庭创建成功，复制邀请链接发给家人吧', 'ok');
        renderAll();
      });

      document.getElementById('joinFam').addEventListener('click', function () {
        var code = document.getElementById('joinCode').value.trim();
        if (!/^\d{6}$/.test(code)) { App.toast('请输入 6 位数字邀请码', 'warn'); return; }
        var list = DB.get('families', []);
        var target = null;
        for (var i = 0; i < list.length; i++) if (list[i].code === code) target = list[i];
        if (!target && inviteData && inviteData.code === code && inviteData.id) target = familyFromInvite(inviteData);
        if (!target) { App.toast('没有找到这个邀请码，请和家人再核对一次', 'error'); return; }
        var already = target.members.some(function (m) { return m.userId === user.id; });
        if (already) { App.toast('您已经在这个家庭里了', 'warn'); return; }
        target.members.push({ userId: user.id, role: '成员', tag: user.tag || '晚辈', joinedAt: Date.now() });
        DB.saveFamily(target);
        family = target;
        if (window.history && history.replaceState) history.replaceState(null, '', location.pathname);
        App.toast('已加入「' + target.name + '」', 'ok');
        renderAll();
      });
      return;
    }

    body.classList.remove('hide');
    var shareUrl = inviteUrl();
    var localOnly = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    head.innerHTML =
      '<div class="card">' +
      '<div class="between">' +
      '<div><h2 class="card__title" style="font-size:1.25rem">' + App.esc(family.name) + '</h2>' +
      '<p class="muted tiny">建立于 ' + App.fmtDate(family.createdAt) + ' · ' + family.members.length + ' 位成员</p></div>' +
      '<span class="tag tag--ok">家庭已组建</span>' +
      '</div>' +
      '<div class="mt2" style="background:var(--surface);border:var(--border-w) solid var(--border-color);border-radius:.9rem;padding:.9rem;text-align:center">' +
      '<p class="muted tiny">家庭邀请码，也可以念给家人手动输入</p>' +
      '<p style="font-size:2.2rem;font-weight:900;letter-spacing:.3em;color:var(--primary);margin:.2rem 0">' +
      App.esc(family.code) + '</p>' +
      '<div class="field" style="text-align:left"><label for="inviteLink">家庭邀请链接</label>' +
      '<input class="input" id="inviteLink" readonly value="' + App.esc(shareUrl) + '" aria-label="家庭邀请链接，点击可全选"></div>' +
      '<div class="btn-row" style="justify-content:center">' +
      '<button class="btn btn--primary" id="copyLink" type="button">复制邀请链接</button>' +
      '<button class="btn" id="copyCode" type="button">仅复制邀请码</button>' +
      '</div>' +
      '<p class="tiny muted mt1">家人打开链接后会自动填入邀请码，点击「加入」即可。</p>' +
      (localOnly ? '<div class="alert alert--warn mt1">当前是本机地址，别人无法打开。请从平台的公开网址进入后再复制邀请链接。</div>' : '') +
      '<p class="tiny muted mt1">纯静态演示通过链接携带家庭信息；留言和相册仍保存在各自浏览器。</p>' +
      '</div></div>';

    document.getElementById('copyLink').addEventListener('click', function () {
      copyText(inviteUrl(), '邀请链接已复制，发给家人即可');
    });
    document.getElementById('copyCode').addEventListener('click', function () {
      copyText(family.code, '邀请码已复制：' + family.code);
    });
    document.getElementById('inviteLink').addEventListener('click', function () { this.select(); });
  }

  /* ---------------- 成员 ---------------- */
  function renderMembers() {
    var box = document.getElementById('members');
    if (!family) return;
    document.getElementById('memberCountTag').textContent = family.members.length + ' 人';
    box.innerHTML = family.members.map(function (m) {
      var u = DB.userById(m.userId) || { name: m.name || '家人', avatar: '' };
      var isMe = m.userId === user.id;
      var av = u.avatar
        ? '<img class="avatar" src="' + u.avatar + '" alt="' + App.esc(u.name) + '" onerror="App.imgFail(this)">'
        : '<span class="avatar">' + App.esc(String(u.name).slice(0, 1)) + '</span>';
      return '<div class="member-chip">' + av +
        '<span style="font-weight:800">' + App.esc(u.name) + (isMe ? '（我）' : '') + '</span>' +
        '<span class="tag' + (m.tag === '老人' ? ' tag--primary' : '') + '">' + App.esc(m.role + ' · ' + m.tag) + '</span>' +
        '</div>';
    }).join('');
  }

  /* ---------------- 语音留言 ---------------- */
  var media = { rec: null, chunks: [], stream: null, startedAt: 0, timer: null, pressing: false };
  var recBtn = document.getElementById('recBtn');
  var recLabel = document.getElementById('recLabel');
  var recStatus = document.getElementById('recStatus');
  document.getElementById('recIcon').innerHTML = App.icon('mic');

  function recFallback(msg) {
    recStatus.innerHTML = '<strong style="color:var(--danger)">' + App.esc(msg) + '</strong>，可以改用下面的文字留言。';
    document.getElementById('voiceText').focus();
    App.toast(msg + '，已切换到文字留言', 'warn');
  }

  function setRecUI(on) {
    recBtn.classList.toggle('btn--primary', !on);
    recBtn.classList.toggle('btn--danger', on);
    recLabel.textContent = on ? '正在录音… 松开结束' : '按住说话';
    if (!on) {
      recStatus.textContent = '';
    }
  }

  function stopStream() {
    if (media.stream) {
      media.stream.getTracks().forEach(function (t) { t.stop(); });
      media.stream = null;
    }
  }

  function beginRec() {
    if (media.rec) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      recFallback('当前环境不支持录音');
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      media.stream = stream;
      media.chunks = [];
      var rec = new MediaRecorder(stream);
      media.rec = rec;
      rec.ondataavailable = function (e) { if (e.data && e.data.size) media.chunks.push(e.data); };
      rec.onstop = finishRec;
      rec.start();
      media.startedAt = Date.now();
      setRecUI(true);
      media.timer = setInterval(function () {
        var s = Math.floor((Date.now() - media.startedAt) / 1000);
        recStatus.innerHTML = '<span class="rec-dot" style="display:inline-block;vertical-align:middle"></span> 录音中… ' + s + ' 秒（最长 60 秒）';
        if (s >= 60) endRec();
      }, 200);
      if (!media.pressing) endRec();
    }).catch(function (err) {
      var name = err && err.name ? err.name : '';
      recFallback(name === 'NotAllowedError' ? '麦克风权限被拒绝' : '无法使用麦克风');
    });
  }

  function endRec() {
    if (media.timer) { clearInterval(media.timer); media.timer = null; }
    if (media.rec && media.rec.state === 'recording') {
      try { media.rec.stop(); } catch (e) { }
    }
  }

  function finishRec() {
    var sec = Math.max(1, Math.round((Date.now() - media.startedAt) / 1000));
    var chunks = media.chunks.slice();
    var type = media.rec && media.rec.mimeType ? media.rec.mimeType : 'audio/webm';
    media.rec = null;
    media.chunks = [];
    stopStream();
    setRecUI(false);
    if (!chunks.length) { App.toast('没有录到声音，请再试一次', 'warn'); return; }
    var blob = new Blob(chunks, { type: type });
    var fr = new FileReader();
    fr.onerror = function () { App.toast('录音保存失败，请重试', 'error'); };
    fr.onload = function () {
      saveVoice(fr.result, sec, '');
    };
    fr.readAsDataURL(blob);
  }

  function saveVoice(audio, sec, text) {
    var list = DB.get('voice', []);
    var item = {
      id: DB.uid('v'), familyId: family.id, from: user.id,
      durationSec: sec || 0, audio: audio || null, text: text || '',
      createdAt: Date.now(), readBy: [user.id]
    };
    list.unshift(item);
    try {
      DB.set('voice', list);
    } catch (e) {
      App.toast('存储空间已满，请先删除部分语音或照片', 'error');
      return;
    }
    renderVoice();
    App.toast('留言已发送给家人', 'ok');
  }

  recBtn.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    media.pressing = true;
    beginRec();
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
    recBtn.addEventListener(ev, function () {
      media.pressing = false;
      endRec();
    });
  });
  recBtn.addEventListener('keydown', function (e) {
    if ((e.key === ' ' || e.key === 'Enter') && !media.rec) {
      e.preventDefault();
      media.pressing = true;
      beginRec();
    }
  });
  recBtn.addEventListener('keyup', function (e) {
    if (e.key === ' ' || e.key === 'Enter') { media.pressing = false; endRec(); }
  });

  document.getElementById('sendTextVoice').addEventListener('click', function () {
    var t = document.getElementById('voiceText').value.trim();
    if (!t) { App.toast('请先输入留言内容', 'warn'); return; }
    saveVoice(null, 0, t);
    document.getElementById('voiceText').value = '';
  });

  function markRead(item) {
    var list = DB.get('voice', []);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === item.id) {
        list[i].readBy = list[i].readBy || [];
        if (list[i].readBy.indexOf(user.id) === -1) list[i].readBy.push(user.id);
      }
    }
    DB.set('voice', list);
  }

  function renderVoice() {
    var box = document.getElementById('voiceList');
    if (!family) return;
    var items = DB.get('voice', []).filter(function (v) { return v.familyId === family.id; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
    if (!items.length) {
      box.innerHTML = '<li class="empty">' + App.icon('mic', '') +
        '<p>还没有留言，按住上面的按钮说句话吧。</p></li>';
      return;
    }
    box.innerHTML = items.map(function (v) {
      var from = DB.userById(v.from) || { name: '家人' };
      var mine = v.from === user.id;
      var unread = (v.readBy || []).indexOf(user.id) === -1;
      var bars = '';
      for (var i = 0; i < 14; i++) {
        bars += '<i style="height:' + (25 + ((i * 37) % 65)) + '%"></i>';
      }
      return '<li class="voice-item" data-id="' + v.id + '">' +
        '<button class="btn btn--soft btn--sm" data-play="' + v.id + '" type="button" aria-label="播放这条留言">' +
        App.icon('play') + '播放</button>' +
        '<div class="grow">' +
        '<div class="row" style="gap:.5rem"><span class="wave" data-wave="' + v.id + '">' + bars + '</span>' +
        '<span class="tiny muted">' + (v.durationSec ? v.durationSec + ' 秒' : '文字') + '</span>' +
        (unread ? '<span class="tag tag--danger">未读</span>' : '') + '</div>' +
        '<p style="font-weight:700;margin-top:.2rem">' + (v.text ? App.esc(v.text) : '（一条语音留言）') + '</p>' +
        '<p class="tiny muted">' + App.esc(from.name) + ' · ' + App.ago(v.createdAt) + '</p>' +
        '</div>' +
        (mine ? '<button class="icon-btn" data-del="' + v.id + '" type="button" aria-label="删除这条留言">' + App.icon('trash') + '</button>' : '') +
        '</li>';
    }).join('');
  }

  document.getElementById('voiceList').addEventListener('click', function (e) {
    var playBtn = e.target.closest('[data-play]');
    if (playBtn) {
      var id = playBtn.getAttribute('data-play');
      var list = DB.get('voice', []);
      var item = null;
      for (var i = 0; i < list.length; i++) if (list[i].id === id) item = list[i];
      if (!item) return;
      markRead(item);
      var wave = document.querySelector('[data-wave="' + id + '"]');
      if (wave) wave.classList.add('wave--playing');
      function stopWave() { if (wave) wave.classList.remove('wave--playing'); }
      if (item.audio) {
        var a = new Audio(item.audio);
        a.onended = stopWave;
        a.onerror = stopWave;
        a.play().catch(function () { stopWave(); App.toast('播放失败，请重试', 'error'); });
      } else {
        App.say(item.text || '这是一条语音留言');
        setTimeout(stopWave, Math.max(2000, (item.text || '').length * 220));
      }
      setTimeout(renderVoice, 400);
      return;
    }
    var delBtn = e.target.closest('[data-del]');
    if (delBtn) {
      var did = delBtn.getAttribute('data-del');
      App.confirm({ title: '删除留言', message: '删除后无法恢复，确定删除这条留言吗？', okText: '删除', danger: true })
        .then(function (ok) {
          if (!ok) return;
          var arr = DB.get('voice', []).filter(function (v) { return v.id !== did; });
          DB.set('voice', arr);
          renderVoice();
          App.toast('已删除', 'ok');
        });
    }
  });

  document.getElementById('markAllRead').addEventListener('click', function () {
    if (!family) return;
    var list = DB.get('voice', []);
    list.forEach(function (v) {
      if (v.familyId !== family.id) return;
      v.readBy = v.readBy || [];
      if (v.readBy.indexOf(user.id) === -1) v.readBy.push(user.id);
    });
    DB.set('voice', list);
    renderVoice();
    App.toast('已全部标为已读', 'ok');
  });

  /* ---------------- 相册 ---------------- */
  var photoInput = document.getElementById('photoInput');
  document.getElementById('pickPhoto').addEventListener('click', function () { photoInput.click(); });

  photoInput.addEventListener('change', function () {
    var files = Array.prototype.slice.call(this.files || []);
    this.value = '';
    if (!files.length || !family) return;
    var exist = DB.get('album', []).filter(function (a) { return a.familyId === family.id; }).length;
    if (exist + files.length > 40) {
      App.toast('相册最多 40 张，请先删除部分照片', 'warn');
      return;
    }
    var done = 0;
    files.reduce(function (p, file) {
      return p.then(function () {
        return DB.compressImage(file).then(function (dataUrl) {
          var list = DB.get('album', []);
          list.unshift({
            id: DB.uid('a'), familyId: family.id, uploaderId: user.id,
            createdAt: Date.now(), caption: '', image: dataUrl
          });
          try {
            DB.safeSet('album', list);
            done++;
          } catch (e) {
            App.toast(e.message, 'error');
            throw e;
          }
        }).catch(function (err) {
          if (err && err.message) App.toast(err.message, 'error');
        });
      });
    }, Promise.resolve()).then(function () {
      renderAlbum();
      if (done) App.toast('已上传 ' + done + ' 张照片', 'ok');
    });
  });

  function renderAlbum() {
    var grid = document.getElementById('albumGrid');
    if (!family) return;
    var items = DB.get('album', []).filter(function (a) { return a.familyId === family.id; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
    if (!items.length) {
      grid.innerHTML = '<div class="empty" style="grid-column:1/-1">' + App.icon('camera') +
        '<p>还没有照片，点右上角「上传照片」把家里的美好时刻存进来。</p></div>';
      return;
    }
    grid.innerHTML = items.map(function (a) {
      return '<button class="album-item" data-album="' + a.id + '" type="button" aria-label="查看照片：' +
        App.esc(a.caption || '家庭照片') + '">' +
        '<img src="' + a.image + '" alt="' + App.esc(a.caption || '家庭照片') + '" loading="lazy" onerror="App.imgFail(this)">' +
        (a.caption ? '<span class="album-item__cap">' + App.esc(a.caption) + '</span>' : '') +
        '</button>';
    }).join('');
  }

  document.getElementById('albumGrid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-album]');
    if (!b) return;
    var id = b.getAttribute('data-album');
    var list = DB.get('album', []);
    var item = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) item = list[i];
    if (!item) return;
    var up = DB.userById(item.uploaderId) || { name: '家人' };
    var mine = item.uploaderId === user.id;
    App.modal({
      title: item.caption || '家庭照片',
      body: '<div class="stack">' +
        '<img src="' + item.image + '" alt="' + App.esc(item.caption || '家庭照片') + '" style="width:100%;border-radius:.8rem" onerror="App.imgFail(this)">' +
        '<p class="tiny muted">' + App.esc(up.name) + ' 上传 · ' + App.ago(item.createdAt) + '</p>' +
        (mine ? '<div class="field"><label for="capInput">照片说明</label>' +
          '<input class="input" id="capInput" maxlength="30" value="' + App.esc(item.caption || '') + '" placeholder="给照片加一句话"></div>' +
          '<div class="btn-row"><button class="btn btn--primary grow" id="capSave" type="button">保存说明</button>' +
          '<button class="btn btn--danger" id="capDel" type="button">删除照片</button></div>' : '') +
        '</div>'
    });
    setTimeout(function () {
      var save = document.getElementById('capSave');
      if (save) save.addEventListener('click', function () {
        var cap = document.getElementById('capInput').value.trim();
        var arr = DB.get('album', []);
        arr.forEach(function (a) { if (a.id === id) a.caption = cap; });
        DB.safeSet('album', arr);
        renderAlbum();
        document.querySelector('.modal-mask') && document.querySelector('.modal-mask').remove();
        document.body.style.overflow = '';
        App.toast('说明已保存', 'ok');
      });
      var del = document.getElementById('capDel');
      if (del) del.addEventListener('click', function () {
        App.confirm({ title: '删除照片', message: '删除后无法恢复，确定删除这张照片吗？', okText: '删除', danger: true })
          .then(function (ok) {
            if (!ok) return;
            var arr = DB.get('album', []).filter(function (a) { return a.id !== id; });
            DB.safeSet('album', arr);
            renderAlbum();
            var mask = document.querySelector('.modal-mask');
            if (mask) mask.remove();
            document.body.style.overflow = '';
            App.toast('已删除', 'ok');
          });
      });
    }, 40);
  });

  /* ---------------- 紧急求助 ---------------- */
  App.bindSos(document.getElementById('sosBtn'));

  function renderAlerts() {
    var box = document.getElementById('alertList');
    var list = DB.get('alerts', []).filter(function (a) { return a.userId === user.id; });
    if (!list.length) {
      box.innerHTML = '<li class="muted tiny">暂无求助记录。</li>';
      return;
    }
    box.innerHTML = list.slice(0, 6).map(function (a) {
      return '<li class="list-row"><span class="tag tag--danger">求助</span>' +
        '<div class="list-row__main"><div class="list-row__title">' + App.esc(a.status) + '</div>' +
        '<div class="list-row__sub">已通知 ' + (a.notified || []).length + ' 位家人：' +
        App.esc((a.notified || []).join('、') || '暂无家庭成员') + '</div></div>' +
        '<span class="tiny muted">' + App.fmtDate(a.at) + ' ' + App.fmtTime(a.at) + '</span></li>';
    }).join('');
  }

  function renderAll() {
    renderHead();
    if (family) {
      renderMembers();
      renderVoice();
      renderAlbum();
      renderAlerts();
    }
  }

  renderAll();
})();
