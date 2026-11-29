/* ============ 医疗挂号 ============ */
(function () {
  'use strict';

  var user = App.requireLogin();
  if (!user) return;

  App.mountChrome({ title: '医疗挂号', active: 'medical' });
  App.mountService();
  document.getElementById('demoIcon').innerHTML = App.icon('alert');
  document.getElementById('micIcon').innerHTML = App.icon('mic');

  var HOSPITALS = DB.hospitals();
  var state = { q: '', city: '全部', dept: '全部', access: '全部' };

  var ACCESS = [
    { key: '全部', label: '不限' },
    { key: 'wheelchair', label: '轮椅租借' },
    { key: 'elevator', label: '无障碍电梯' },
    { key: 'volunteer', label: '志愿者陪诊' },
    { key: 'restroom', label: '无障碍卫生间' }
  ];

  var cityList = ['全部'];
  HOSPITALS.forEach(function (h) { if (cityList.indexOf(h.city) === -1) cityList.push(h.city); });

  var deptSet = [];
  HOSPITALS.forEach(function (h) {
    h.depts.forEach(function (d) { if (deptSet.indexOf(d.name) === -1) deptSet.push(d.name); });
  });
  var deptList = ['全部'].concat(deptSet);

  /* ---------- 筛选条 ---------- */
  function chips(box, list, key, current) {
    return list.map(function (c) {
      var val = typeof c === 'string' ? c : c.key;
      var label = typeof c === 'string' ? c : c.label;
      return '<button class="btn btn--sm' + (val === current ? ' btn--primary' : '') +
        '" data-filter="' + key + '" data-val="' + App.esc(val) + '" aria-pressed="' +
        (val === current ? 'true' : 'false') + '">' + App.esc(label) + '</button>';
    }).join('');
  }

  function renderFilters() {
    document.getElementById('cityFilters').innerHTML = chips(null, cityList, 'city', state.city);
    document.getElementById('deptFilters').innerHTML = chips(null, deptList, 'dept', state.dept);
    document.getElementById('accessFilters').innerHTML = chips(null, ACCESS, 'access', state.access);
  }

  function bindFilters() {
    ['cityFilters', 'deptFilters', 'accessFilters'].forEach(function (id) {
      document.getElementById(id).addEventListener('click', function (e) {
        var b = e.target.closest('[data-filter]');
        if (!b) return;
        state[b.getAttribute('data-filter')] = b.getAttribute('data-val');
        renderFilters();
        renderHospitals();
      });
    });
  }

  /* ---------- 医院列表 ---------- */
  function filtered() {
    var q = state.q.trim();
    return HOSPITALS.filter(function (h) {
      if (q && h.name.indexOf(q) === -1 && h.city.indexOf(q) === -1 && h.address.indexOf(q) === -1) return false;
      if (state.city !== '全部' && h.city !== state.city) return false;
      if (state.dept !== '全部' && !h.depts.some(function (d) { return d.name === state.dept; })) return false;
      if (state.access !== '全部' && !h.accessible[state.access]) return false;
      return true;
    });
  }

  function renderHospitals() {
    var list = filtered();
    document.getElementById('resultCount').textContent = list.length + ' 家';
    var box = document.getElementById('hospitalList');
    if (!list.length) {
      box.innerHTML = '<div class="card empty">' + App.icon('search') +
        '<p>没有找到符合条件的医院，换个城市或专科试试。</p>' +
        '<button class="btn btn--primary" id="resetFilters" type="button">清除筛选条件</button></div>';
      var r = document.getElementById('resetFilters');
      if (r) r.addEventListener('click', function () {
        state = { q: '', city: '全部', dept: '全部', access: '全部' };
        document.getElementById('searchInput').value = '';
        renderFilters();
        renderHospitals();
      });
      return;
    }
    box.innerHTML = list.map(function (h) {
      var dnames = h.depts.map(function (d) { return d.name.replace('（认知障碍）', ''); }).join('、');
      return '<button class="hospital-card" data-h="' + h.id + '" type="button">' +
        '<span class="hospital-card__pic">' + App.imgTag(
          'exterior of a modern public hospital building in ' + h.city + ', daytime, clean architecture',
          'landscape_4_3', h.name, 'thumb') + '</span>' +
        '<span class="grow" style="display:flex;flex-direction:column;gap:.25rem;align-items:flex-start;text-align:left">' +
        '<strong style="font-size:1.1rem;font-weight:900">' + App.esc(h.name) + '</strong>' +
        '<span class="row wrapflex" style="gap:.35rem">' +
        '<span class="tag tag--primary">' + App.esc(h.level) + '</span>' +
        '<span class="tag">' + h.distanceKm + ' 公里</span>' +
        '<span class="tag tag--ok">无障碍友好</span></span>' +
        '<span class="muted tiny">' + App.esc(h.address) + '</span>' +
        '<span class="tiny" style="color:var(--primary);font-weight:800">老年专科：' + App.esc(dnames) + '</span>' +
        '</span></button>';
    }).join('');
  }

  document.getElementById('hospitalList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-h]');
    if (!b) return;
    var h = DB.hospitalById(b.getAttribute('data-h'));
    if (h) openHospital(h);
  });

  /* ---------- 医院详情 ---------- */
  function openHospital(h) {
    var facilities = [
      { on: h.accessible.ramp, label: '无障碍坡道' },
      { on: h.accessible.elevator, label: '无障碍电梯' },
      { on: h.accessible.wheelchair, label: '轮椅租借' },
      { on: h.accessible.volunteer, label: '志愿者陪诊' },
      { on: h.accessible.restroom, label: '无障碍卫生间' }
    ];
    var body =
      '<div class="stack">' +
      '<div style="border-radius:.8rem;overflow:hidden;aspect-ratio:16/9;background:var(--surface-2)">' +
      App.imgTag('exterior of a modern public hospital building in ' + h.city + ', daytime', 'landscape_16_9', h.name, 'thumb') + '</div>' +
      '<div class="row wrapflex">' +
      '<span class="tag tag--primary">' + App.esc(h.level) + '</span>' +
      '<span class="tag">' + h.distanceKm + ' 公里</span>' +
      '<span class="tag">' + App.esc(h.city) + '</span></div>' +
      '<p style="font-weight:700">' + App.esc(h.address) + '</p>' +
      '<a class="btn btn--primary btn--block" href="tel:' + App.esc(h.phone) + '">' + App.icon('phone') +
      '拨打医院电话 ' + App.esc(h.phone) + '</a>' +
      '<div class="row wrapflex">' + facilities.filter(function (f) { return f.on; }).map(function (f) {
        return '<span class="tag tag--ok">' + App.icon('check') + App.esc(f.label) + '</span>';
      }).join('') + '</div>' +
      '<div class="divider"></div>' +
      '<h3 style="font-weight:900">老年专科</h3>' +
      h.depts.map(function (d, i) {
        return '<div class="dept-item">' +
          '<div class="between"><strong style="font-size:1.05rem">' + App.esc(d.name) + '</strong>' +
          '<span class="tag tag--warn">挂号费 ' + d.price + ' 元</span></div>' +
          '<p class="muted tiny" data-desc="' + h.id + '_' + i + '">' + App.esc(d.desc) + '</p>' +
          '<div class="btn-row">' +
          '<button class="btn btn--sm" data-readdesc="' + h.id + '_' + i + '" type="button">' + App.icon('volume') + '朗读简介</button>' +
          '<button class="btn btn--primary btn--sm" data-book="' + h.id + '|' + d.id + '" type="button">' + App.icon('calendar') + '去挂号</button>' +
          '</div></div>';
      }).join('') +
      '<div class="divider"></div>' +
      '<h3 style="font-weight:900">无障碍出行路线</h3>' +
      h.accessible.route.map(function (r, i) {
        return '<div class="route-step"><span class="route-step__no">' + (i + 1) + '</span>' +
          '<p style="font-weight:700">' + App.esc(r.text) + '</p></div>';
      }).join('') +
      '<button class="btn btn--block" id="readRoute" type="button">' + App.icon('volume') + '朗读整条路线</button>' +
      '<a class="btn btn--block" target="_blank" rel="noopener noreferrer" ' +
      'href="https://uri.amap.com/search?keyword=' + encodeURIComponent(h.name) + '&city=' + encodeURIComponent(h.city) + '">' +
      App.icon('map') + '在地图中打开（需联网）</a>' +
      '<p class="tiny muted">路线与设施信息为演示数据，出行前请以医院现场指引为准。</p>' +
      '</div>';

    var dr = App.drawer({ title: h.name, body: body });
    dr.el.addEventListener('click', function (e) {
      var rd = e.target.closest('[data-readdesc]');
      if (rd) {
        var key = rd.getAttribute('data-readdesc');
        var p = dr.el.querySelector('[data-desc="' + key + '"]');
        var parts = key.split('_');
        var hh = DB.hospitalById(parts[0]);
        var dd = hh && hh.depts[Number(parts[1])];
        if (dd) App.say(dd.name + '。' + dd.desc + '挂号费' + dd.price + '元。');
        return;
      }
      var bk = e.target.closest('[data-book]');
      if (bk) {
        var kv = bk.getAttribute('data-book').split('|');
        var h2 = DB.hospitalById(kv[0]);
        var dept = null;
        if (h2) h2.depts.forEach(function (x) { if (x.id === kv[1]) dept = x; });
        if (h2 && dept) { dr.close(); bookDept(h2, dept); }
        return;
      }
      if (e.target.closest('#readRoute')) {
        App.say('无障碍出行路线。' + h.accessible.route.map(function (r, i) {
          return '第' + (i + 1) + '步，' + r.text;
        }).join(''));
      }
    });
  }

  /* ---------- 挂号 ---------- */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function nextDays(n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var d = new Date();
      d.setDate(d.getDate() + i);
      var week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
      out.push({
        iso: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()),
        label: pad(d.getMonth() + 1) + '-' + pad(d.getDate()),
        week: i === 0 ? '今天' : i === 1 ? '明天' : week
      });
    }
    return out;
  }

  var CAP = 8;

  function used(hid, deptId, date, period) {
    return DB.get('appointments', []).filter(function (a) {
      return a.hospitalId === hid && a.deptId === deptId && a.date === date &&
        a.period === period && a.status === '待就诊';
    }).length;
  }

  function left(hid, deptId, date, period) {
    return Math.max(0, CAP - used(hid, deptId, date, period));
  }

  function bookDept(h, dept) {
    var days = nextDays(7);
    var sel = {
      doctor: dept.doctors[0],
      date: null,
      period: '上午'
    };
    for (var i = 0; i < days.length; i++) {
      if (left(h.id, dept.id, days[i].iso, '上午') + left(h.id, dept.id, days[i].iso, '下午') > 0) {
        sel.date = days[i];
        break;
      }
    }
    if (!sel.date) sel.date = days[0];

    var m = App.modal({
      title: '在线挂号 · ' + dept.name,
      body: '<div id="bkBody"></div>',
      actions: [
        { label: '取消' },
        {
          label: '确认挂号', kind: 'primary', onClick: function () {
            if (!sel.doctor) { App.toast('请选择医生', 'warn'); return true; }
            if (!sel.date) { App.toast('请选择就诊日期', 'warn'); return true; }
            if (left(h.id, dept.id, sel.date.iso, sel.period) <= 0) {
              App.toast('该时段号源已满，请换一个时段', 'warn');
              return true;
            }
            var appt = {
              id: DB.uid('apt'), userId: user.id,
              hospitalId: h.id, hospitalName: h.name,
              deptId: dept.id, deptName: dept.name,
              doctorId: sel.doctor.id, doctorName: sel.doctor.name + ' ' + sel.doctor.title,
              date: sel.date.iso, period: sel.period,
              patient: user.name, phone: user.phone,
              code: String(Math.floor(100000 + Math.random() * 900000)),
              status: '待就诊', createdAt: Date.now()
            };
            var list = DB.get('appointments', []);
            list.unshift(appt);
            DB.safeSet('appointments', list);
            renderAppts();
            setTimeout(function () {
              App.modal({
                title: '挂号成功',
                body: '<div class="stack center">' +
                  '<p class="muted">凭就诊码到院取号</p>' +
                  '<p style="font-size:2.4rem;font-weight:900;letter-spacing:.2em;color:var(--primary)">' + appt.code + '</p>' +
                  '<div class="card" style="text-align:left;background:var(--surface);box-shadow:none">' +
                  '<p><strong>' + App.esc(h.name) + '</strong></p>' +
                  '<p>' + App.esc(dept.name) + ' · ' + App.esc(sel.doctor.name) + '</p>' +
                  '<p>' + sel.date.iso + ' ' + sel.period + '</p>' +
                  '<p class="tiny muted">就诊人：' + App.esc(user.name) + '（演示数据）</p></div>' +
                  '<button class="btn btn--primary btn--block" data-close>知道了</button></div>'
              });
              App.say('挂号成功。就诊码是' + appt.code.split('').join('') + '。');
            }, 240);
            return false;
          }
        }
      ]
    });

    function maskPhone(p) {
      return p ? String(p).replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2') : '';
    }

    function renderBody() {
      var body = document.getElementById('bkBody');
      if (!body) return;
      var datesHtml = days.map(function (d) {
        var rem = left(h.id, dept.id, d.iso, '上午') + left(h.id, dept.id, d.iso, '下午');
        var active = sel.date && sel.date.iso === d.iso;
        return '<button class="slot" type="button" data-date="' + d.iso + '" aria-pressed="' + (active ? 'true' : 'false') + '"' +
          (rem <= 0 ? ' disabled' : '') + '>' + d.label + '<small>' + d.week + ' · ' + (rem > 0 ? '余 ' + rem : '已满') + '</small></button>';
      }).join('');

      var periodsHtml = ['上午', '下午'].map(function (p) {
        var rem = left(h.id, dept.id, sel.date ? sel.date.iso : '', p);
        return '<button class="slot" type="button" data-period="' + p + '" aria-pressed="' +
          (sel.period === p ? 'true' : 'false') + '"' + (rem <= 0 ? ' disabled' : '') + '>' +
          p + '<small>' + (rem > 0 ? '余 ' + rem + ' 个号' : '已满') + '</small></button>';
      }).join('');

      var docsHtml = dept.doctors.map(function (doc) {
        var active = sel.doctor && sel.doctor.id === doc.id;
        return '<button class="btn btn--sm' + (active ? ' btn--primary' : '') + '" type="button" data-doc="' +
          doc.id + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
          App.esc(doc.name) + ' · ' + App.esc(doc.title) + '</button>';
      }).join('');

      body.innerHTML =
        '<div class="stack">' +
        '<div class="card" style="box-shadow:none;background:var(--surface)">' +
        '<strong>' + App.esc(h.name) + '</strong>' +
        '<p class="tiny muted">' + App.esc(dept.name) + ' · 挂号费 ' + dept.price + ' 元 · ' + App.esc(h.city) + '</p></div>' +
        '<div><p class="tiny muted" style="font-weight:800">选择医生</p><div class="row wrapflex mt1">' + docsHtml + '</div></div>' +
        '<div><p class="tiny muted" style="font-weight:800">选择日期</p><div class="slot-grid mt1">' + datesHtml + '</div></div>' +
        '<div><p class="tiny muted" style="font-weight:800">选择时段</p><div class="slot-grid mt1">' + periodsHtml + '</div></div>' +
        '<div class="alert alert--info">' + App.icon('user') +
        '<div><strong>就诊人：' + App.esc(user.name) + '</strong><br>' +
        '<span class="tiny">手机号 ' + App.esc(maskPhone(user.phone)) + ' · 演示环境不会真实扣费</span></div></div>' +
        '<p class="tiny muted">号源为演示数据，每个时段 8 个号。</p>' +
        '</div>';
    }

    renderBody();

    m.el.addEventListener('click', function (e) {
      var db = e.target.closest('[data-doc]');
      if (db) {
        dept.doctors.forEach(function (d) { if (d.id === db.getAttribute('data-doc')) sel.doctor = d; });
        renderBody();
        return;
      }
      var dd = e.target.closest('[data-date]');
      if (dd) {
        days.forEach(function (d) { if (d.iso === dd.getAttribute('data-date')) sel.date = d; });
        renderBody();
        return;
      }
      var pd = e.target.closest('[data-period]');
      if (pd) {
        sel.period = pd.getAttribute('data-period');
        renderBody();
      }
    });
  }

  /* ---------- 我的挂号 ---------- */
  function renderAppts() {
    var box = document.getElementById('apptList');
    var list = DB.get('appointments', []).filter(function (a) { return a.userId === user.id; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
    if (!list.length) {
      box.innerHTML = '<div class="empty">' + App.icon('calendar') +
        '<p>还没有挂号记录，先在上方选择医院和老年专科吧。</p></div>';
      return;
    }
    box.innerHTML = '<ul class="list">' + list.map(function (a) {
      var isPending = a.status === '待就诊';
      return '<li class="list-row">' +
        '<div class="list-row__main">' +
        '<div class="list-row__title">' + App.esc(a.hospitalName) + ' · ' + App.esc(a.deptName) + '</div>' +
        '<div class="list-row__sub">' + a.date + ' ' + a.period + ' · ' + App.esc(a.doctorName) + '</div>' +
        '<div class="tiny" style="margin-top:.2rem">' +
        '<span class="tag ' + (isPending ? 'tag--ok' : '') + '">' + App.esc(a.status) + '</span> ' +
        (isPending ? '<span class="tag tag--primary">就诊码 ' + a.code + '</span>' : '') +
        '</div></div>' +
        (isPending ? '<div style="display:flex;flex-direction:column;gap:.35rem">' +
          '<button class="btn btn--sm" data-code="' + a.id + '" type="button">就诊码</button>' +
          '<button class="btn btn--sm btn--ghost" data-cancel="' + a.id + '" type="button">取消</button>' +
          '</div>' : '') +
        '</li>';
    }).join('') + '</ul>';
  }

  document.getElementById('apptList').addEventListener('click', function (e) {
    var cb = e.target.closest('[data-code]');
    if (cb) {
      var id = cb.getAttribute('data-code');
      var list = DB.get('appointments', []);
      var a = null;
      list.forEach(function (x) { if (x.id === id) a = x; });
      if (!a) return;
      App.modal({
        title: '就诊码',
        body: '<div class="stack center">' +
          '<p class="muted">' + App.esc(a.hospitalName) + ' · ' + App.esc(a.deptName) + '</p>' +
          '<p style="font-size:3rem;font-weight:900;letter-spacing:.2em;color:var(--primary)">' + a.code + '</p>' +
          '<p>' + a.date + ' ' + a.period + '</p>' +
          '<p class="tiny muted">演示就诊码，仅用于展示。</p>' +
          '<button class="btn btn--primary btn--block" data-close>知道了</button></div>'
      });
      return;
    }
    var can = e.target.closest('[data-cancel]');
    if (can) {
      var cid = can.getAttribute('data-cancel');
      App.confirm({ title: '取消挂号', message: '取消后号源会释放给其他患者，确定取消吗？', okText: '确定取消', danger: true })
        .then(function (ok) {
          if (!ok) return;
          var arr = DB.get('appointments', []);
          arr.forEach(function (x) { if (x.id === cid) x.status = '已取消'; });
          DB.safeSet('appointments', arr);
          renderAppts();
          App.toast('已取消挂号，号源已释放', 'ok');
        });
    }
  });

  /* ---------- 搜索 & 语音 ---------- */
  var searchInput = document.getElementById('searchInput');
  var timer = null;
  searchInput.addEventListener('input', function () {
    clearTimeout(timer);
    var v = this.value;
    timer = setTimeout(function () {
      state.q = v;
      renderHospitals();
    }, 180);
  });

  document.getElementById('voiceSearch').addEventListener('click', function () {
    App.voiceInput({
      title: '语音搜索医院',
      initialValue: searchInput.value,
      onResult: function (text) {
        var t = text.replace(/[。，,.；;！!？?]/g, '').trim();
        searchInput.value = t;
        state.q = t;
        renderHospitals();
      }
    });
  });

  renderFilters();
  bindFilters();
  renderHospitals();
  renderAppts();
})();
