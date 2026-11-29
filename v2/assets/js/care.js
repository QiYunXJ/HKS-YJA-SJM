/* ============ 安心照护 ============ */
(function () {
  'use strict';

  var user = App.requireLogin();
  if (!user) return;

  App.mountChrome({ title: '安心照护', active: 'care' });
  App.mountService();

  document.getElementById('careIcon').innerHTML = App.icon('heart');
  document.getElementById('ckIcon').innerHTML = App.icon('check');

  var LAST = 'lastActive';
  var WATCH = 'watch';

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function today() { return new Date().toDateString(); }
  function hhmm(ts) {
    var d = new Date(ts || Date.now());
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function fmt(ts) {
    return App.fmtDate(ts) + ' ' + App.fmtTime(ts);
  }

  function touchActive() {
    var map = DB.get(LAST, {});
    map[user.id] = Date.now();
    DB.safeSet(LAST, map);
  }
  function lastActive() {
    return DB.get(LAST, {})[user.id] || 0;
  }

  function myReminders() {
    return DB.get('medReminders', []).filter(function (r) { return r.userId === user.id; });
  }
  function saveReminders(list) {
    var others = DB.get('medReminders', []).filter(function (r) { return r.userId !== user.id; });
    DB.safeSet('medReminders', others.concat(list));
  }
  function todayLogs() {
    return DB.get('medLog', []).filter(function (l) {
      return l.userId === user.id && l.date === today();
    });
  }
  function saveLogs(list) {
    var others = DB.get('medLog', []).filter(function (l) {
      return !(l.userId === user.id && l.date === today());
    });
    DB.safeSet('medLog', others.concat(list));
  }

  /* ---------------- 今日用药 ---------------- */
  function schedule() {
    var logs = todayLogs();
    var out = [];
    myReminders().forEach(function (r) {
      String(r.times || '').split(',').forEach(function (t) {
        t = t.trim();
        if (!t) return;
        var log = null;
        logs.forEach(function (l) { if (l.drug === r.drug && l.time === t) log = l; });
        out.push({
          drug: r.drug, dosage: r.dosage, time: t,
          status: log ? 'TAKEN' : 'PENDING',
          confirmedAt: log ? log.confirmedAt : ''
        });
      });
    });
    return out.sort(function (a, b) { return a.time < b.time ? -1 : 1; });
  }

  function renderMeds() {
    var list = schedule();
    var box = document.getElementById('todayMeds');
    document.getElementById('medDate').textContent = (new Date().getMonth() + 1) + '月' + new Date().getDate() + '日 · 共 ' + list.length + ' 次';
    if (!list.length) {
      box.innerHTML = '<div class="empty">' + App.icon('clock') + '<p>还没有用药提醒，点右上角「管理提醒」添加。</p></div>';
      return;
    }
    box.innerHTML = list.map(function (m, i) {
      return '<div class="med-item">' +
        '<div class="med-top"><span class="med-name">' + App.esc(m.drug) + '</span>' +
        (m.status === 'TAKEN'
          ? '<span class="tag tag--ok">已服药</span>'
          : '<span class="tag tag--warn">待确认</span>') + '</div>' +
        '<div class="med-line">剂量：' + App.esc(m.dosage || '按医嘱') + '　提醒时间：' + App.esc(m.time) + '</div>' +
        (m.status === 'TAKEN'
          ? '<div class="med-line" style="color:var(--ok)">✓ 已确认（' + App.esc(m.confirmedAt || '') + '）</div>'
          : '<div class="mt1"><button class="btn btn--sm btn--primary" data-med="' + i + '" type="button">确认已服药</button></div>') +
        '</div>';
    }).join('');
    box.onclick = function (e) {
      var b = e.target.closest('[data-med]');
      if (!b) return;
      var m = schedule()[Number(b.getAttribute('data-med'))];
      if (m) confirmMed(m);
    };
  }

  function confirmMed(m) {
    var logs = todayLogs();
    if (logs.some(function (l) { return l.drug === m.drug && l.time === m.time; })) return;
    logs.push({
      id: DB.uid('ml'), userId: user.id, date: today(), drug: m.drug, dosage: m.dosage,
      time: m.time, status: 'TAKEN', confirmedAt: hhmm()
    });
    saveLogs(logs);
    touchActive();
    closeAlerts('MISSED_MEDICATION', m.drug);
    renderMeds();
    renderCheckin();
    renderAlerts();
    App.toast('已确认服药：' + m.drug, 'ok');
    App.say('已确认服药，请继续保持。');
  }

  /* ---------------- 提醒管理 ---------------- */
  function openManager() {
    var list = myReminders();
    var m = App.modal({
      title: '用药提醒管理',
      body: '<div class="stack" id="medMgr">' +
        (list.length ? list.map(function (r) {
          return '<div class="card" style="box-shadow:none;background:var(--surface-2)">' +
            '<div class="between"><strong>' + App.esc(r.drug) + '</strong>' +
            '<span class="row" style="gap:.4rem">' +
            '<button class="btn btn--sm" data-edit="' + r.id + '" type="button">编辑</button>' +
            '<button class="btn btn--sm btn--ghost" data-del="' + r.id + '" type="button">删除</button></span></div>' +
            '<p class="med-line">' + App.esc(r.dosage || '按医嘱') + ' · 每天 ' + App.esc(r.times) + ' · ' + App.esc(r.range || '长期') + '</p>' +
            (r.notes ? '<p class="tiny muted">' + App.esc(r.notes) + '</p>' : '') +
            '</div>';
        }).join('') : '<p class="muted">还没有提醒，点击下方按钮添加。</p>') +
        '<button class="btn btn--primary btn--block" id="addMed" type="button">+ 添加用药提醒</button>' +
        '<p class="tiny muted">新增或修改后立即生效，仅作提醒，用药请遵医嘱。</p>' +
        '</div>'
    });
    m.el.addEventListener('click', function (e) {
      var add = e.target.closest('#addMed');
      if (add) { m.close(); setTimeout(function () { openForm(null); }, 80); return; }
      var ed = e.target.closest('[data-edit]');
      if (ed) {
        var r = null;
        list.forEach(function (x) { if (x.id === ed.getAttribute('data-edit')) r = x; });
        m.close();
        setTimeout(function () { openForm(r); }, 80);
        return;
      }
      var del = e.target.closest('[data-del]');
      if (del) {
        var id = del.getAttribute('data-del');
        App.confirm({ title: '删除提醒', message: '确定删除这条用药提醒吗？', okText: '删除', danger: true }).then(function (ok) {
          if (!ok) return;
          saveReminders(myReminders().filter(function (x) { return x.id !== id; }));
          m.close();
          setTimeout(openManager, 80);
          renderMeds();
          App.toast('已删除提醒', 'ok');
        });
      }
    });
  }

  function openForm(r) {
    var isEdit = !!r;
    var m = App.modal({
      title: isEdit ? '编辑用药提醒' : '添加用药提醒',
      body: '<div class="stack">' +
        '<div class="field"><label for="mfDrug">药品名称</label>' +
        '<input class="input" id="mfDrug" maxlength="20" placeholder="例如：阿司匹林肠溶片" value="' + App.esc(isEdit ? r.drug : '') + '"></div>' +
        '<div class="field"><label for="mfDosage">剂量</label>' +
        '<input class="input" id="mfDosage" maxlength="20" placeholder="例如：100mg" value="' + App.esc(isEdit ? r.dosage : '') + '"></div>' +
        '<div class="field"><label for="mfTimes">提醒时间（多个用逗号分隔）</label>' +
        '<input class="input" id="mfTimes" maxlength="40" placeholder="例如：08:00,20:00" value="' + App.esc(isEdit ? r.times : '') + '"></div>' +
        '<div class="field"><label for="mfRange">起止</label>' +
        '<input class="input" id="mfRange" maxlength="30" placeholder="例如：长期" value="' + App.esc(isEdit ? (r.range || '') : '长期') + '"></div>' +
        '<div class="field"><label for="mfNotes">备注</label>' +
        '<input class="input" id="mfNotes" maxlength="30" placeholder="选填，例如：早餐后" value="' + App.esc(isEdit ? (r.notes || '') : '') + '"></div>' +
        '<p class="tiny muted">仅作提醒，不提供诊断，用药请遵医嘱。</p></div>',
      actions: [
        { label: '取消' },
        {
          label: '保存', kind: 'primary', onClick: function () {
            var drug = document.getElementById('mfDrug').value.trim();
            var times = document.getElementById('mfTimes').value.trim();
            if (!drug) { App.toast('请填写药品名称', 'warn'); return true; }
            if (!/^\d{1,2}:\d{2}(,\s*\d{1,2}:\d{2})*$/.test(times)) {
              App.toast('时间格式请写成 08:00 或 08:00,20:00', 'warn');
              return true;
            }
            var data = {
              drug: drug,
              dosage: document.getElementById('mfDosage').value.trim(),
              times: times.replace(/\s+/g, ''),
              range: document.getElementById('mfRange').value.trim() || '长期',
              notes: document.getElementById('mfNotes').value.trim()
            };
            var list = myReminders();
            if (isEdit) {
              list = list.map(function (x) { return x.id === r.id ? Object.assign({}, x, data) : x; });
            } else {
              list.push(Object.assign({ id: DB.uid('med'), userId: user.id }, data));
            }
            saveReminders(list);
            touchActive();
            renderMeds();
            App.toast('已保存用药提醒', 'ok');
            return false;
          }
        }
      ]
    });
    void m;
  }

  document.getElementById('manageMeds').addEventListener('click', openManager);

  /* ---------------- 报平安 ---------------- */
  function renderCheckin() {
    var list = DB.get('checkins', []).filter(function (c) { return c.userId === user.id; })
      .sort(function (a, b) { return b.at - a.at; });
    var el = document.getElementById('ckLast');
    el.textContent = (list.length ? '最近报平安：' + fmt(list[0].at) : '还没有报平安记录') +
      ' · 最近活跃：' + (lastActive() ? fmt(lastActive()) : '暂无');
  }

  document.getElementById('checkinBtn').addEventListener('click', function () {
    var list = DB.get('checkins', []);
    list.unshift({ id: DB.uid('ck'), userId: user.id, at: Date.now(), note: '主动报平安' });
    DB.safeSet('checkins', list);
    touchActive();
    var closed = closeAlerts('INACTIVE');
    renderCheckin();
    renderAlerts();
    renderWatchStatus();
    App.say('已向家人报平安。');
    App.toast('已向家人报平安' + (closed ? '，并关闭 ' + closed + ' 条未活跃提醒' : ''), 'ok');
  });

  /* ---------------- 安全守望 ---------------- */
  function watchOf() {
    var map = DB.get(WATCH, {});
    return map[user.id] || { threshold: 24, silentStart: '22:30', silentEnd: '07:00', enabled: true };
  }
  function renderWatch() {
    var w = watchOf();
    document.getElementById('wfThreshold').value = w.threshold;
    document.getElementById('wfStart').value = w.silentStart;
    document.getElementById('wfEnd').value = w.silentEnd;
    document.getElementById('wfEnabled').checked = !!w.enabled;
    renderWatchStatus();
  }
  function renderWatchStatus() {
    var w = watchOf();
    var la = lastActive();
    var txt = w.enabled
      ? '已开启：超过 ' + w.threshold + ' 小时未活跃会生成提醒；静默时段 ' + w.silentStart + ' - ' + w.silentEnd + '。'
      : '当前未开启安全守望。';
    if (w.enabled && la) txt += ' 最近活跃：' + fmt(la) + '。';
    document.getElementById('watchStatus').textContent = txt;
  }
  document.getElementById('saveWatch').addEventListener('click', function () {
    var v = parseInt(document.getElementById('wfThreshold').value, 10);
    if (!v || v < 1 || v > 72) { App.toast('未活跃时长需在 1 到 72 小时之间', 'warn'); return; }
    var map = DB.get(WATCH, {});
    map[user.id] = {
      threshold: v,
      silentStart: document.getElementById('wfStart').value || '22:30',
      silentEnd: document.getElementById('wfEnd').value || '07:00',
      enabled: document.getElementById('wfEnabled').checked
    };
    DB.safeSet(WATCH, map);
    renderWatchStatus();
    App.toast('安全守望设置已保存', 'ok');
  });

  function inSilent(w) {
    function mins(t) { var p = String(t || '00:00').split(':'); return Number(p[0]) * 60 + Number(p[1] || 0); }
    var d = new Date();
    var cur = d.getHours() * 60 + d.getMinutes();
    var s = mins(w.silentStart), e = mins(w.silentEnd);
    return s > e ? (cur >= s || cur < e) : (cur >= s && cur < e);
  }

  function autoWatch() {
    var w = watchOf();
    if (!w.enabled) return;
    var la = lastActive();
    if (!la) { touchActive(); return; }
    if (Date.now() - la < w.threshold * 3600 * 1000) return;
    if (inSilent(w)) return;
    var list = DB.get('careAlerts', []);
    var exists = list.some(function (a) {
      return a.userId === user.id && a.type === 'INACTIVE' && (a.status === 'OPEN' || a.status === 'HANDLING');
    });
    if (exists) return;
    list.unshift({
      id: DB.uid('ca'), userId: user.id, type: 'INACTIVE', level: 'WARN',
      title: '已超过 ' + w.threshold + ' 小时未活跃', status: 'OPEN',
      content: '最近一次活跃：' + fmt(la) + '，请确认老人状况。非诊断，建议及时联系。',
      lastActive: la, createdAt: Date.now(), actions: []
    });
    DB.safeSet('careAlerts', list);
  }

  /* ---------------- 照护提醒 ---------------- */
  function alertTag(a) {
    if (a.type === 'INACTIVE') return '未活跃';
    if (a.type === 'MISSED_MEDICATION') return '漏服用药';
    if (a.type === 'SOS') return '紧急求助';
    return '照护提醒';
  }
  function statusTag(s) {
    var map = { OPEN: '待处理', HANDLING: '处理中', CLOSED: '已关闭', FALSE_ALARM: '误报' };
    var cls = s === 'OPEN' ? 'tag--danger' : s === 'HANDLING' ? 'tag--warn' : 'tag--ok';
    return '<span class="tag ' + cls + '">' + App.esc(map[s] || s) + '</span>';
  }

  function renderAlerts() {
    var box = document.getElementById('alertList');
    var list = DB.get('careAlerts', []).filter(function (a) { return a.userId === user.id; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
    if (!list.length) {
      box.innerHTML = '<div class="card empty">' + App.icon('shield') + '<p>暂无照护提醒，一切正常。</p></div>';
      return;
    }
    box.innerHTML = list.map(function (a) {
      var open = a.status === 'OPEN' || a.status === 'HANDLING';
      return '<div class="alert-card' + (a.level === 'URGENT' ? ' alert-card--urgent' : '') + '">' +
        '<div class="between wrapflex"><strong>' + App.esc(a.title) + '</strong>' +
        '<span class="row" style="gap:.35rem"><span class="tag tag--primary">' + alertTag(a) + '</span>' + statusTag(a.status) + '</span></div>' +
        '<p class="med-line">' + App.esc(a.content) + '</p>' +
        '<p class="tiny muted mt1">告警时间：' + fmt(a.createdAt) + '</p>' +
        (a.actions && a.actions.length
          ? '<p class="tiny mt1" style="color:var(--primary);font-weight:800">处置记录：' +
            a.actions.map(function (x) { return App.esc(x.action + '（' + App.fmtTime(x.time) + '）'); }).join('；') + '</p>'
          : '') +
        (open ? '<div class="btn-row mt2">' +
          '<button class="btn btn--sm btn--primary" data-alert="' + a.id + '|MARK_SAFE" type="button">标记已安全</button>' +
          '<button class="btn btn--sm" data-alert="' + a.id + '|CONTACTING" type="button">联系中</button>' +
          '<button class="btn btn--sm" data-alert="' + a.id + '|ESCALATE" type="button">转客服工单</button>' +
          '<button class="btn btn--sm btn--ghost" data-alert="' + a.id + '|FALSE_ALARM" type="button">标记误报</button>' +
          '</div>' : '') +
        '</div>';
    }).join('');
  }

  function closeAlerts(type, drug) {
    var list = DB.get('careAlerts', []);
    var n = 0;
    list.forEach(function (a) {
      if (a.userId !== user.id || a.type !== type) return;
      if (a.status !== 'OPEN' && a.status !== 'HANDLING') return;
      if (drug && a.content.indexOf(drug) === -1) return;
      a.status = 'CLOSED';
      a.actions = a.actions || [];
      a.actions.unshift({ action: '已自动关闭', time: Date.now() });
      n++;
    });
    if (n) DB.safeSet('careAlerts', list);
    return n;
  }

  document.getElementById('alertList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-alert]');
    if (!b) return;
    var parts = b.getAttribute('data-alert').split('|');
    handleAlert(parts[0], parts[1]);
  });

  function handleAlert(id, action) {
    var list = DB.get('careAlerts', []);
    var a = null;
    list.forEach(function (x) { if (x.id === id) a = x; });
    if (!a) return;
    var names = { MARK_SAFE: '标记已安全', CONTACTING: '联系中', ESCALATE: '转客服工单', FALSE_ALARM: '标记误报' };
    if (action === 'MARK_SAFE') a.status = 'CLOSED';
    else if (action === 'FALSE_ALARM') a.status = 'FALSE_ALARM';
    else a.status = 'HANDLING';
    a.actions = a.actions || [];
    a.actions.unshift({ action: names[action], time: Date.now() });
    DB.safeSet('careAlerts', list);
    if (action === 'ESCALATE') {
      addTicket({
        title: '守望提醒转客服 - ' + a.title, category: '其他', source: '照护提醒转办',
        content: a.content, phone: user.phone
      });
      App.toast('已转客服工单，客服会尽快回电', 'ok');
    } else {
      App.toast('已处置：' + names[action], 'ok');
    }
    renderAlerts();
    renderTickets();
  }

  /* ---------------- 工单 ---------------- */
  function addTicket(data) {
    var list = DB.get('tickets', []);
    var no = 'T' + String(Date.now()).slice(-9);
    list.unshift({
      id: DB.uid('t'), no: no, userId: user.id, title: data.title, category: data.category,
      source: data.source || '本人提交', status: 'PENDING', content: data.content || '',
      phone: data.phone || user.phone, createdAt: Date.now(), remark: ''
    });
    DB.safeSet('tickets', list);
  }

  function renderTickets() {
    var box = document.getElementById('ticketList');
    var list = DB.get('tickets', []).filter(function (t) { return t.userId === user.id; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
    if (!list.length) {
      box.innerHTML = '<div class="card empty">' + App.icon('phone') + '<p>还没有工单记录。</p></div>';
      return;
    }
    var label = { PENDING: '待受理', PROCESSING: '处理中', RESOLVED: '已解决', CLOSED: '已关闭' };
    var cls = { PENDING: 'tag--warn', PROCESSING: 'tag--primary', RESOLVED: 'tag--ok', CLOSED: '' };
    box.innerHTML = '<div class="stack">' + list.map(function (t) {
      return '<div class="ticket-card">' +
        '<div class="between wrapflex"><strong>' + App.esc(t.title) + '</strong>' +
        '<span class="tag ' + (cls[t.status] || '') + '">' + App.esc(label[t.status] || t.status) + '</span></div>' +
        '<p class="tiny muted mt1">工单号 ' + App.esc(t.no) + ' ｜ ' + App.esc(t.category) + ' ｜ 来源：' + App.esc(t.source) + '</p>' +
        '<p class="tiny muted">提交时间：' + fmt(t.createdAt) + ' ｜ 联系电话：' + App.esc(t.phone) + '</p>' +
        (t.content ? '<p class="med-line">描述：' + App.esc(t.content) + '</p>' : '') +
        (t.remark ? '<p class="med-line" style="color:var(--ok)">处理结果：' + App.esc(t.remark) + '</p>' : '') +
        '<div class="btn-row mt2">' +
        (t.status === 'PENDING' ? '<button class="btn btn--sm btn--primary" data-ticket="' + t.id + '|PROCESSING" type="button">客服受理</button>' : '') +
        ((t.status === 'PENDING' || t.status === 'PROCESSING')
          ? '<button class="btn btn--sm" data-ticket="' + t.id + '|RESOLVED" type="button">标记已解决</button>' +
            '<button class="btn btn--sm btn--ghost" data-ticket="' + t.id + '|CLOSED" type="button">关闭</button>' : '') +
        '</div></div>';
    }).join('') + '</div>';
  }

  document.getElementById('ticketList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ticket]');
    if (!b) return;
    var parts = b.getAttribute('data-ticket').split('|');
    var list = DB.get('tickets', []);
    list.forEach(function (t) {
      if (t.id !== parts[0]) return;
      t.status = parts[1];
      if (parts[1] === 'RESOLVED') t.remark = '客服已处理完成';
      if (parts[1] === 'PROCESSING') t.remark = '客服已受理，将尽快回电';
    });
    DB.safeSet('tickets', list);
    renderTickets();
    App.toast('工单状态已更新', 'ok');
  });

  document.getElementById('ticketSubmit').addEventListener('click', function () {
    var cat = document.getElementById('tfCat').value;
    var title = document.getElementById('tfTitle').value.trim();
    var content = document.getElementById('tfContent').value.trim();
    var phone = document.getElementById('tfPhone').value.trim();
    if (!cat) { App.toast('请选择问题分类', 'warn'); return; }
    if (!title) { App.toast('请填写标题', 'warn'); return; }
    if (!/^1\d{10}$/.test(phone)) { App.toast('请填写正确的 11 位手机号', 'warn'); return; }
    addTicket({ title: title, category: cat, content: content, phone: phone });
    document.getElementById('tfCat').value = '';
    document.getElementById('tfTitle').value = '';
    document.getElementById('tfContent').value = '';
    touchActive();
    renderTickets();
    App.toast('工单已提交，客服会尽快回电', 'ok');
  });

  /* ---------------- 初始化 ---------------- */
  document.getElementById('tfPhone').value = user.phone || '';
  autoWatch();
  renderMeds();
  renderCheckin();
  renderWatch();
  renderAlerts();
  renderTickets();
})();
