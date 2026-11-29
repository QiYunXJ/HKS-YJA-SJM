/* ============ 老年生活社区 ============ */
(function () {
  'use strict';

  var user = App.requireLogin();
  if (!user) return;

  App.mountChrome({ title: '老年社区', active: 'community' });
  App.mountService();
  document.getElementById('pubIcon').innerHTML = App.icon('plus');
  document.getElementById('dmWarnIcon').innerHTML = App.icon('alert');

  var posts = DB.get('posts', []);
  var state = { tag: '推荐' };

  /* ---------------- 话题筛选 ---------------- */
  var tags = ['推荐'];
  posts.forEach(function (p) { if (tags.indexOf(p.tag) === -1) tags.push(p.tag); });

  function renderTagFilters() {
    document.getElementById('tagFilters').innerHTML = tags.map(function (t) {
      return '<button class="btn btn--sm' + (t === state.tag ? ' btn--primary' : '') +
        '" data-tag="' + App.esc(t) + '" aria-pressed="' + (t === state.tag ? 'true' : 'false') + '">' +
        App.esc(t) + '</button>';
    }).join('');
  }

  document.getElementById('tagFilters').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tag]');
    if (!b) return;
    state.tag = b.getAttribute('data-tag');
    renderTagFilters();
    renderPosts();
  });

  /* ---------------- 动态列表 ---------------- */
  function renderPosts() {
    var list = posts.slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
    if (state.tag !== '推荐') list = list.filter(function (p) { return p.tag === state.tag; });
    var grid = document.getElementById('postGrid');
    if (!list.length) {
      grid.innerHTML = '<div class="card empty" style="grid-column:1/-1">' + App.icon('community') +
        '<p>这个话题还没有动态，来发布第一条吧。</p>' +
        '<button class="btn btn--primary" data-publish type="button">发布动态</button></div>';
      return;
    }
    grid.innerHTML = list.map(function (p) {
      var excerpt = String(p.content || '').replace(/\n/g, ' ').slice(0, 52);
      return '<button class="post-card" data-post="' + p.id + '" type="button">' +
        '<span class="post-card__cover">' + postCoverImg(p) + '</span>' +
        '<span class="post-card__bd">' +
        '<span class="post-card__title">' + App.esc(p.title) + '</span>' +
        '<span class="tiny muted">' + App.esc(excerpt) + (String(p.content || '').length > 52 ? '…' : '') + '</span>' +
        '<span class="post-card__meta">' +
        '<span class="tag">' + App.esc(p.tag) + '</span>' +
        '<span>' + App.esc(p.author) + ' · ' + App.ago(p.createdAt) + '</span></span>' +
        '<span class="row" style="gap:.9rem;font-size:.85rem;color:var(--text-muted);font-weight:700">' +
        '<span>' + App.icon('heart') + ' ' + p.likes + '</span>' +
        '<span>' + App.icon('community') + ' ' + (p.comments ? p.comments.length : 0) + '</span>' +
        (p.video ? '<span class="tag tag--primary">含短视频</span>' : '') +
        '</span></span></button>';
    }).join('');
  }

  function coverPrompt(tag) {
    var map = {
      '书法': 'chinese calligraphy practice on rice paper with brush and ink, warm light',
      '太极': 'elderly chinese people practicing tai chi in a green park in the morning',
      '广场舞': 'happy elderly chinese women dancing in a community square in the evening',
      '养花': 'pink roses blooming in pots on a sunny balcony',
      '美食': 'chinese home cooked dishes on a wooden table, warm light',
      '养生': 'elderly couple walking on a tree lined park path, healthy lifestyle',
      '摄影': 'elderly person holding a camera in a park, golden hour',
      '唱歌': 'elderly people singing together in a community activity room'
    };
    return map[tag] || 'warm lifestyle photo of chinese elderly people enjoying hobbies together';
  }

  // 图片直接使用存储的 URL / dataURL，不能用生成提示词覆盖
  function postCoverImg(p) {
    var src = p.cover || App.img(coverPrompt(p.tag), 'landscape_4_3');
    return '<img class="thumb" src="' + src + '" alt="' + App.esc(p.title) + '" loading="lazy" onerror="App.imgFail(this)">';
  }

  document.getElementById('postGrid').addEventListener('click', function (e) {
    if (e.target.closest('[data-publish]')) { openPublish(); return; }
    var b = e.target.closest('[data-post]');
    if (b) openPost(b.getAttribute('data-post'));
  });

  /* ---------------- 动态详情 ---------------- */
  function openPost(id) {
    var p = null;
    posts.forEach(function (x) { if (x.id === id) p = x; });
    if (!p) return;

    var paras = String(p.content || '').split('\n').filter(function (x) { return x.trim(); });
    var body = '<div class="stack">' +
      '<div style="border-radius:.8rem;overflow:hidden;background:var(--surface-2)">' + postCoverImg(p) + '</div>' +
      '<div class="row wrapflex">' +
      '<span class="tag tag--primary">' + App.esc(p.tag) + '</span>' +
      '<span class="tag">' + App.esc(p.author) + (p.authorAge ? ' · ' + p.authorAge + ' 岁' : '') + '</span>' +
      '<span class="tag">' + App.ago(p.createdAt) + '</span></div>' +
      '<h2 style="font-size:1.3rem;font-weight:900;line-height:1.5">' + App.esc(p.title) + '</h2>';

    if (p.images && p.images.length) {
      body += '<div class="album-grid">' + p.images.map(function (src, i) {
        return '<div class="album-item"><img src="' + src + '" alt="动态配图 ' + (i + 1) + '" onerror="App.imgFail(this)"></div>';
      }).join('') + '</div>';
    }
    if (p.video) {
      body += '<video controls playsinline src="' + p.video + '" style="width:100%;border-radius:.8rem;background:#000"></video>';
    }
    body += '<div class="article__body" id="postText">' + paras.map(function (t) {
      return '<p>' + App.esc(t) + '</p>';
    }).join('') + '</div>';

    body += '<div class="btn-row">' +
      '<button class="btn" id="likeBtn" type="button">' + App.icon('heart') +
      (isLiked(p.id) ? '已点赞 ' : '点赞 ') + p.likes + '</button>' +
      '<button class="btn" id="readPost" type="button">' + App.icon('volume') + '朗读全文</button>' +
      (p.author !== user.name ? '<button class="btn" id="dmAuthor" type="button">' + App.icon('send') + '私信作者</button>' : '') +
      '</div>';

    body += '<div class="divider"></div>' +
      '<h3 style="font-weight:900">评论（<span id="cmtCount">' + (p.comments ? p.comments.length : 0) + '</span>）</h3>' +
      '<div id="cmtList"></div>' +
      '<div class="row mt1" style="align-items:stretch">' +
      '<input class="input grow" id="cmtInput" maxlength="100" placeholder="说两句鼓励的话…" aria-label="写评论">' +
      '<button class="btn btn--primary" id="cmtSend" type="button">发送</button></div>' +
      '<p class="tiny muted">温馨提示：评论会展示给所有人，请勿留下电话、住址等个人信息。</p>' +
      '</div>';

    var dr = App.drawer({ title: p.title, body: body });

    function renderComments() {
      var box = dr.el.querySelector('#cmtList');
      if (!box) return;
      if (!p.comments || !p.comments.length) {
        box.innerHTML = '<p class="muted tiny">还没有评论，来说第一句吧。</p>';
        return;
      }
      box.innerHTML = '<ul class="list">' + p.comments.slice().reverse().map(function (c) {
        return '<li class="list-row"><span class="avatar avatar--sm" aria-hidden="true">' +
          App.esc(String(c.from || '网').slice(0, 1)) + '</span>' +
          '<div class="list-row__main"><div class="list-row__title">' + App.esc(c.from) + '</div>' +
          '<p style="font-size:.95rem">' + App.esc(c.text) + '</p>' +
          '<div class="tiny muted">' + App.ago(c.at) + '</div></div></li>';
      }).join('') + '</ul>';
    }
    renderComments();

    function persist() {
      var all = DB.get('posts', []);
      var idx = -1;
      all.forEach(function (x, i) { if (x.id === p.id) idx = i; });
      if (idx === -1) all.unshift(p); else all[idx] = p;
      DB.safeSet('posts', all);
    }

    dr.el.addEventListener('click', function (e) {
      if (e.target.closest('#readPost')) {
        App.say(p.title + '。' + p.content);
        return;
      }
      if (e.target.closest('#likeBtn')) {
        toggleLike(p);
        var lb = dr.el.querySelector('#likeBtn');
        if (lb) lb.innerHTML = App.icon('heart') + '已点赞 ' + p.likes;
        renderPosts();
        return;
      }
      if (e.target.closest('#dmAuthor')) {
        openDmWith(p.author);
        return;
      }
      if (e.target.closest('#cmtSend')) {
        var input = dr.el.querySelector('#cmtInput');
        var text = input.value.trim();
        if (text.length < 1) { App.toast('请先写一句评论', 'warn'); return; }
        if (/(\d{7,}|电话|住址|微信|转账)/.test(text)) {
          App.toast('评论包含私人联系信息或敏感词，请修改后再发', 'warn');
          return;
        }
        p.comments = p.comments || [];
        p.comments.push({ id: DB.uid('c'), from: user.name, text: text, at: Date.now() });
        persist();
        input.value = '';
        renderComments();
        dr.el.querySelector('#cmtCount').textContent = p.comments.length;
        renderPosts();
        App.toast('评论已发送', 'ok');
      }
    });
  }

  /* ---------------- 点赞 ---------------- */
  function likedKey() { return 'yl:liked:' + user.id; }
  function isLiked(pid) {
    try {
      var arr = JSON.parse(localStorage.getItem(likedKey()) || '[]');
      return arr.indexOf(pid) !== -1;
    } catch (e) { return false; }
  }
  function toggleLike(p) {
    try {
      var arr = JSON.parse(localStorage.getItem(likedKey()) || '[]');
      if (arr.indexOf(p.id) === -1) { arr.push(p.id); p.likes++; }
      localStorage.setItem(likedKey(), JSON.stringify(arr));
    } catch (e) { }
  }

  /* ---------------- 发布动态 ---------------- */
  var ADS_WORDS = ['加微信', '私聊我', '代购', '刷单', '返利', '稳赚', '投资群', '二维码', '保健品推销'];

  function openPublish() {
    var draft = { images: [], video: null };
    var m = App.modal({
      title: '发布动态',
      body: '<div class="stack">' +
        '<div class="field"><label for="pubText">说点什么</label>' +
        '<textarea class="textarea" id="pubText" maxlength="500" placeholder="分享您的生活、爱好或小经验，例如：今天在公园练太极的心得"></textarea></div>' +
        '<div class="field"><label for="pubTag">选择话题</label>' +
        '<select class="select" id="pubTag">' +
        tags.filter(function (t) { return t !== '推荐'; }).map(function (t) {
          return '<option value="' + App.esc(t) + '">' + App.esc(t) + '</option>';
        }).join('') +
        '<option value="摄影">摄影</option><option value="唱歌">唱歌</option>' +
        '</select></div>' +
        '<div class="field"><label for="pubImgs">配图（最多 3 张，可选）</label>' +
        '<input class="input" type="file" id="pubImgs" accept="image/*" multiple>' +
        '<div class="album-grid mt1" id="pubPreview"></div></div>' +
        '<div class="field"><label for="pubVideo">短视频（可选）</label>' +
        '<input class="input" type="file" id="pubVideo" accept="video/*">' +
        '<p class="hint">演示环境把视频保存在本机浏览器，为保证保存成功，请选择 2.5MB 以内的短视频。</p></div>' +
        '<div class="alert alert--warn">' + App.icon('shield') +
        '<div>平台禁止发布虚假广告、导流加微信、保健品推销等内容，发布前会自动审核。</div></div>' +
        '</div>',
      actions: [
        { label: '取消' },
        { label: '发布', kind: 'primary', onClick: submit }
      ]
    });

    function renderPreview() {
      var box = document.getElementById('pubPreview');
      if (!box) return;
      box.innerHTML = draft.images.map(function (src, i) {
        return '<div class="album-item"><img src="' + src + '" alt="配图预览 ' + (i + 1) + '">' +
          '<button class="btn btn--sm" data-rmimg="' + i + '" type="button" style="position:absolute;top:.3rem;right:.3rem;min-height:2rem;padding:0 .5rem">删除</button></div>';
      }).join('');
    }

    m.el.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-rmimg]');
      if (rm) {
        draft.images.splice(Number(rm.getAttribute('data-rmimg')), 1);
        renderPreview();
      }
    });

    m.el.addEventListener('change', function (e) {
      if (e.target.id === 'pubImgs') {
        var files = Array.prototype.slice.call(e.target.files || []).slice(0, 3 - draft.images.length);
        files.reduce(function (p, f) {
          return p.then(function () {
            return DB.compressImage(f, 1000, 0.66).then(function (d) { draft.images.push(d); })
              .catch(function (err) { App.toast(err.message, 'error'); });
          });
        }, Promise.resolve()).then(renderPreview);
      }
      if (e.target.id === 'pubVideo') {
        var v = e.target.files && e.target.files[0];
        if (!v) return;
        if (v.size > 2.5 * 1024 * 1024) {
          App.toast('视频超过 2.5MB，请换一个更短的视频', 'warn');
          e.target.value = '';
          draft.video = null;
          return;
        }
        var fr = new FileReader();
        fr.onload = function () {
          draft.video = fr.result;
          App.toast('短视频已就绪（' + Math.round(v.size / 1024) + 'KB）', 'ok');
        };
        fr.onerror = function () { App.toast('视频读取失败', 'error'); };
        fr.readAsDataURL(v);
      }
    });

    function submit() {
      var text = document.getElementById('pubText').value.trim();
      var tag = document.getElementById('pubTag').value;
      if (text.length < 5) { App.toast('请至少写 5 个字再发布', 'warn'); return true; }
      var hit = ADS_WORDS.filter(function (w) { return text.indexOf(w) !== -1; });
      if (hit.length) {
        App.modal({
          title: '内容未通过审核',
          body: '<div class="stack">' +
            '<div class="alert alert--error">' + App.icon('alert') +
            '<div><strong>检测到" ' + App.esc(hit.join('、')) + ' "等导流或广告用语</strong><br>' +
            '平台禁止发布推销、加微信、投资返利类内容，请修改后再发布。</div></div>' +
            '<a class="btn btn--primary btn--block" href="safety.html">了解社区规范与防诈知识</a></div>'
        });
        return true;
      }
      var now = Date.now();
      var post = {
        id: DB.uid('p'),
        title: text.slice(0, 26) + (text.length > 26 ? '…' : ''),
        content: text,
        tag: tag,
        author: user.name,
        authorAge: user.age || '',
        likes: 0,
        comments: [],
        createdAt: now,
        images: draft.images.slice(),
        video: draft.video || null,
        cover: draft.images[0] || App.img(coverPrompt(tag), 'landscape_4_3'),
        coverPrompt: coverPrompt(tag)
      };
      posts.unshift(post);
      try {
        DB.set('posts', posts);
      } catch (e) {
        posts.shift();
        App.toast('本机存储空间不足，请移除视频或减少图片后重试', 'error');
        return true;
      }
      if (tags.indexOf(tag) === -1) { tags.push(tag); renderTagFilters(); }
      state.tag = '推荐';
      renderTagFilters();
      renderPosts();
      App.toast('动态发布成功', 'ok');
      return false;
    }
  }

  document.getElementById('publishBtn').addEventListener('click', openPublish);

  /* ---------------- 私信 ------------ */
  var dms = DB.get('dms', []);
  var currentId = dms.length ? dms[0].id : null;
  var warnedPeers = {};

  function saveDms() {
    try { DB.safeSet('dms', dms); } catch (e) { App.toast('存储空间已满', 'error'); }
  }
  function convById(id) {
    for (var i = 0; i < dms.length; i++) if (dms[i].id === id) return dms[i];
    return null;
  }
  function lastMsg(c) {
    if (!c.messages || !c.messages.length) return '还没有消息';
    var m = c.messages[c.messages.length - 1];
    if (m.status === 'blocked') return '（消息已被风控拦截）';
    return (m.from === 'me' ? '我：' : '') + (m.text || '');
  }
  function peerRiskTags(c) {
    var out = [];
    if (!c.peer || c.peer.realName === false) out.push('<span class="tag tag--danger">未实名</span>');
    if (c.peer && c.peer.days <= 7) out.push('<span class="tag tag--warn">新账号</span>');
    if (c.peer && c.peer.city === '异地登录') out.push('<span class="tag tag--warn">异地</span>');
    return out.join('');
  }

  function updateDmBadge() {
    var n = dms.reduce(function (s, c) { return s + (c.unread || 0); }, 0);
    var b = document.getElementById('dmBadge');
    if (!b) return;
    if (n > 0) { b.textContent = n; b.classList.remove('hide'); }
    else b.classList.add('hide');
  }

  function renderChatList() {
    var box = document.getElementById('chatList');
    if (!dms.length) {
      box.innerHTML = '<div class="empty">' + App.icon('community') + '<p>还没有私信</p></div>';
      return;
    }
    box.innerHTML = dms.map(function (c) {
      var av = c.peerAvatar
        ? '<img class="avatar avatar--sm" src="' + c.peerAvatar + '" alt="' + App.esc(c.peerName) + '" onerror="App.imgFail(this)">'
        : '<span class="avatar avatar--sm">' + App.esc(String(c.peerName).slice(0, 1)) + '</span>';
      return '<button class="chat-item' + (c.id === currentId ? ' is-active' : '') + '" data-conv="' + c.id + '" type="button">' +
        av + '<span class="grow" style="min-width:0;text-align:left;display:block">' +
        '<span class="between"><strong>' + App.esc(c.peerName) + '</strong>' +
        '<span class="tiny muted">' + (c.messages.length ? App.ago(c.messages[c.messages.length - 1].at) : '') + '</span></span>' +
        '<span class="list-row__sub" style="display:block">' + App.esc(lastMsg(c)) + '</span>' +
        '<span class="row" style="gap:.25rem;margin-top:.2rem">' + peerRiskTags(c) +
        (c.unread ? '<span class="badge-live">' + c.unread + ' 条新消息</span>' : '') + '</span>' +
        '</span></button>';
    }).join('');
  }

  function msgHtml(m) {
    if (m.from === 'sys') return '<div class="msg msg--sys">' + App.esc(m.text) + '</div>';
    if (m.status === 'blocked') {
      return '<div class="msg msg--blocked"><strong>该消息已被风控拦截</strong><br>' +
        '<span style="font-weight:600">内容：' + App.esc(m.text) + '</span>' +
        '<span class="msg__meta">' + App.fmtTime(m.at) + ' · 涉及资金/账号安全的私信不允许发送</span></div>';
    }
    var cls = 'msg' + (m.from === 'me' ? ' msg--me' : '');
    var tail = m.status === 'pending' ? ' · 审核中…' : '';
    return '<div class="' + cls + '">' + App.esc(m.text) +
      '<span class="msg__meta">' + App.fmtTime(m.at) + tail + '</span></div>';
  }

  function renderChat() {
    var panel = document.getElementById('chatPanel');
    var c = convById(currentId);
    if (!c) {
      panel.innerHTML = '<div class="empty" style="margin:auto">' + App.icon('community') +
        '<p>选择左边的会话开始聊天</p></div>';
      return;
    }
    panel.innerHTML =
      '<div class="chat-panel__hd">' +
      (c.peerAvatar
        ? '<img class="avatar avatar--sm" src="' + c.peerAvatar + '" alt="' + App.esc(c.peerName) + '" onerror="App.imgFail(this)">'
        : '<span class="avatar avatar--sm">' + App.esc(String(c.peerName).slice(0, 1)) + '</span>') +
      '<div class="grow"><strong>' + App.esc(c.peerName) + '</strong>' +
      '<div class="row" style="gap:.25rem">' + (peerRiskTags(c) || '<span class="tag tag--ok">已实名</span>') + '</div></div>' +
      '<button class="btn btn--sm" id="reportPeer" type="button">' + App.icon('flag') + '举报</button>' +
      '</div>' +
      '<div class="risk-bar">' + App.icon('alert') +
      '<span>谨防交友诈骗：不转账、不扫码、不脱离平台私下交易。</span></div>' +
      '<div class="chat-panel__bd" id="chatBody">' +
      (c.messages.length ? c.messages.map(msgHtml).join('')
        : '<div class="empty" style="margin:auto">' + App.icon('send') + '<p>说句话打个招呼吧</p></div>') +
      '</div>' +
      '<div class="chat-panel__ft">' +
      '<textarea class="textarea grow" id="dmInput" rows="1" maxlength="300" ' +
      'style="min-height:3rem;max-height:7rem" placeholder="输入消息，涉及转账会被自动拦截"></textarea>' +
      '<button class="btn btn--primary" id="dmSend" type="button">发送</button></div>';

    var bodyEl = document.getElementById('chatBody');
    if (bodyEl) bodyEl.scrollTop = bodyEl.scrollHeight;
    var input = document.getElementById('dmInput');
    if (input) {
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSend(); }
      });
    }
    var sendBtn = document.getElementById('dmSend');
    if (sendBtn) sendBtn.addEventListener('click', doSend);
    var rp = document.getElementById('reportPeer');
    if (rp) rp.addEventListener('click', function () { reportPeer(c); });

    function doSend() {
      var el = document.getElementById('dmInput');
      var text = el.value.trim();
      if (!text) return;
      sendText(c, text);
      el.value = '';
    }
  }

  var HIGH = ['转账', '汇款', '银行卡', '验证码', '密码', '安全账户', '公检法', '刷单', '返利', '投资', '中奖', '借钱', '加我微信'];
  var MID = ['红包', '见面', '私下', '微信', '二维码', '链接', '保健品', '代购'];

  function riskCheck(text) {
    var h = HIGH.filter(function (w) { return text.indexOf(w) !== -1; });
    if (h.length) return { level: 'high', words: h };
    var m = MID.filter(function (w) { return text.indexOf(w) !== -1; });
    if (m.length) return { level: 'mid', words: m };
    return { level: 'ok', words: [] };
  }

  function pushSys(c, text) {
    c.messages.push({ id: DB.uid('m'), from: 'sys', text: text, at: Date.now(), status: 'ok' });
  }

  function sendText(c, text) {
    var risk = riskCheck(text);
    var riskyPeer = c.peer && (c.peer.realName === false || c.peer.days <= 7) && !warnedPeers[c.id];

    if (riskyPeer) {
      warnedPeers[c.id] = true;
      App.modal({
        title: '对方账号存在风险',
        body: '<div class="stack">' +
          '<div class="alert alert--warn">' + App.icon('alert') +
          '<div><strong>' + App.esc(c.peerName) + ' 未实名、注册 0 天、最近异地登录</strong><br>' +
          '请勿向其透露身份证、银行卡、验证码，也不要转账。</div></div>' +
          '<button class="btn btn--danger btn--block" id="peerGo">' + App.icon('send') + '我已知晓，仍然发送</button>' +
          '<button class="btn btn--block" data-close>取消</button></div>'
      });
      setTimeout(function () {
        var g = document.getElementById('peerGo');
        if (g) g.addEventListener('click', function () {
          var mask = document.querySelector('.modal-mask');
          if (mask) mask.remove();
          document.body.style.overflow = '';
          sendText(c, text);
        });
      }, 30);
      return;
    }

    if (risk.level === 'high') {
      var msg = { id: DB.uid('m'), from: 'me', text: text, at: Date.now(), status: 'pending' };
      c.messages.push(msg);
      saveDms();
      renderChat();
      var logs = DB.get('dmLog', []);
      logs.unshift({
        id: DB.uid('log'), type: '私信风控', peer: c.peerName, text: text,
        words: risk.words, at: Date.now(), result: '已拦截'
      });
      DB.safeSet('dmLog', logs);
      setTimeout(function () {
        msg.status = 'blocked';
        saveDms();
        renderChat();
        App.modal({
          title: '消息已被风控拦截',
          body: '<div class="stack">' +
            '<div class="alert alert--error">' + App.icon('shield') +
            '<div><strong>检测到" ' + App.esc(risk.words.join('、')) + ' "等敏感内容</strong><br>' +
            '涉及转账、银行卡、验证码等信息的私信已被拦截，对方不会收到。</div></div>' +
            '<p class="muted">真正关心您的人，不会让您转账或投资。如果对方正在这样做，请立即举报。</p>' +
            '<a class="btn btn--primary btn--block" href="safety.html">去防诈课堂学习</a>' +
            '<button class="btn btn--block" data-close>知道了</button></div>'
        });
      }, 1500);
      return;
    }

    c.messages.push({ id: DB.uid('m'), from: 'me', text: text, at: Date.now(), status: 'ok' });
    if (risk.level === 'mid') {
      pushSys(c, '平台提醒：请勿脱离平台私下交易，也不要扫描陌生二维码。');
    }
    saveDms();
    renderChat();
  }

  function reportPeer(c) {
    App.confirm({ title: '举报该用户', message: '举报后平台会进行审核，确定举报「' + c.peerName + '」吗？', okText: '提交举报', danger: true })
      .then(function (ok) {
        if (!ok) return;
        var logs = DB.get('dmLog', []);
        logs.unshift({ id: DB.uid('log'), type: '用户举报', peer: c.peerName, text: '用户主动举报', words: [], at: Date.now(), result: '待处理' });
        DB.safeSet('dmLog', logs);
        App.toast('举报已提交，平台将在 24 小时内处理（演示）', 'ok');
      });
  }

  document.getElementById('chatList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-conv]');
    if (!b) return;
    currentId = b.getAttribute('data-conv');
    var c = convById(currentId);
    if (c) c.unread = 0;
    saveDms();
    renderChatList();
    renderChat();
    updateDmBadge();
  });

  function openDmWith(authorName) {
    var c = null;
    dms.forEach(function (x) { if (x.peerName === authorName) c = x; });
    if (!c) {
      c = {
        id: DB.uid('dm'), peerName: authorName,
        peerAvatar: App.img('friendly portrait illustration of an elderly chinese person, warm watercolor style', 'square'),
        peer: { realName: true, days: 200, city: '同城' },
        unread: 0, messages: []
      };
      pushSys(c, '你已关注「' + authorName + '」，可以开始聊天。平台提醒：谨防交友诈骗，不转账、不扫码。');
      dms.unshift(c);
      saveDms();
    }
    currentId = c.id;
    c.unread = 0;
    saveDms();
    switchView('dm');
    renderChatList();
    renderChat();
    updateDmBadge();
    var mask = document.querySelector('.drawer-mask');
    if (mask) {
      mask.remove();
      document.body.style.overflow = '';
    }
  }

  /* ---------------- 视图切换 ---------------- */
  function switchView(v) {
    var isFeed = v === 'feed';
    document.getElementById('tabFeed').setAttribute('aria-selected', isFeed ? 'true' : 'false');
    document.getElementById('tabDm').setAttribute('aria-selected', isFeed ? 'false' : 'true');
    document.getElementById('feedView').classList.toggle('hide', !isFeed);
    document.getElementById('dmView').classList.toggle('hide', isFeed);
    if (!isFeed) {
      renderChatList();
      renderChat();
      try {
        if (localStorage.getItem('yl:dmNotice') !== '1') {
          localStorage.setItem('yl:dmNotice', '1');
          setTimeout(function () {
            App.modal({
              title: '私信安全须知',
              body: '<div class="stack">' +
                '<div class="alert alert--warn">' + App.icon('shield') +
                '<div><strong>守住三条底线</strong><br>不向陌生人转账；不提供验证码与银行卡；不脱离平台私下交易。</div></div>' +
                '<p class="muted">平台会自动审核私信内容，涉及资金与账号安全的敏感信息将被拦截。</p>' +
                '<button class="btn btn--primary btn--block" data-close>我记住了</button></div>'
            });
          }, 120);
        }
      } catch (e) { }
    }
  }

  document.getElementById('tabFeed').addEventListener('click', function () { switchView('feed'); });
  document.getElementById('tabDm').addEventListener('click', function () { switchView('dm'); });

  /* ---------------- 初始化 ---------------- */
  renderTagFilters();
  renderPosts();
  updateDmBadge();
})();
