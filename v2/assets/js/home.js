/* ============ 首页 ============ */
(function () {
  'use strict';

  var user = App.requireLogin();
  if (!user) return;

  App.mountChrome({ title: '银龄相伴', active: 'home' });
  App.mountService();

  document.getElementById('speakIcon').innerHTML = App.icon('volume');
  document.getElementById('noteIcon').innerHTML = App.icon('bell');
  document.getElementById('sosIcon').innerHTML = App.icon('alert');
  document.getElementById('warnIcon').innerHTML = App.icon('shield');

  var WEEK = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  var d = new Date();
  document.getElementById('heroDate').textContent =
    d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WEEK[d.getDay()] + ' · 晴 12℃';

  var h = d.getHours();
  var greet = h < 6 ? '夜深了' : h < 9 ? '早上好' : h < 12 ? '上午好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好';
  document.getElementById('greet').textContent = user.name + '，' + greet;

  /* ---------- 汇总数据 ---------- */
  var fam = DB.myFamily(user.id);
  var unread = 0;
  if (fam) {
    unread = DB.get('voice', []).filter(function (v) {
      return v.familyId === fam.id && (v.readBy || []).indexOf(user.id) === -1;
    }).length;
  }
  var appts = DB.get('appointments', []).filter(function (a) {
    return a.userId === user.id && a.status === '待就诊';
  });
  var pendingOrders = DB.get('orders', []).filter(function (o) {
    return o.userId === user.id && (o.status === '待付款' || o.status === '待发货');
  });
  var openAlerts = DB.get('careAlerts', []).filter(function (a) {
    return a.userId === user.id && (a.status === 'OPEN' || a.status === 'HANDLING');
  });
  var todayMeds = todayPendingMeds();

  document.getElementById('heroLead').textContent =
    (todayMeds.length ? '今天还有 ' + todayMeds.length + ' 次用药待确认；' : '今天的用药都已确认；') +
    (unread ? '家人给您留了 ' + unread + ' 条留言，' : '') +
    (openAlerts.length ? '有 ' + openAlerts.length + ' 条照护提醒需要看看。' : '目前一切正常。');
  document.getElementById('heroNote').textContent =
    (fam ? '家庭「' + fam.name + '」共 ' + fam.members.length + ' 位成员' : '还没有组建家庭，可在「家庭」页邀请家人') +
    (openAlerts.length ? ' · ' + openAlerts.length + ' 条待处理提醒' : '');

  /* ---------- 常用功能 ---------- */
  var QUICK = [
    { icon: 'family', name: '家庭空间', desc: '语音留言 · 相册共享', href: 'family.html' },
    { icon: 'heart', name: '安心照护', desc: '用药提醒 · 报平安 · 守望', href: 'care.html' },
    { icon: 'medical', name: '就医挂号', desc: '公立医院 · 老年专科', href: 'medical.html' },
    { icon: 'community', name: '生活社区', desc: '短视频 · 兴趣交流', href: 'community.html' },
    { icon: 'star', name: '颐乐时光', desc: '戏曲相声 · 小游戏', href: 'play.html' },
    { icon: 'shop', name: '安心购物', desc: '资质商家 · 交易风控', href: 'shop.html' },
    { icon: 'shield', name: '防诈课堂', desc: '真实案例 · 自测问答', href: 'safety.html' },
    { icon: 'phone', name: '人工客服', desc: '400-820-1234', action: 'service' }
  ];
  var grid = document.getElementById('quickGrid');
  grid.innerHTML = QUICK.map(function (q) {
    var inner = '<span class="qcard__icon">' + App.icon(q.icon) + '</span>' +
      '<span class="grow"><strong>' + App.esc(q.name) + '</strong><span>' + App.esc(q.desc) + '</span></span>';
    return q.href
      ? '<a class="qcard" href="' + q.href + '">' + inner + '</a>'
      : '<button class="qcard" type="button" data-action="' + q.action + '">' + inner + '</button>';
  }).join('');
  grid.addEventListener('click', function (e) {
    var b = e.target.closest('[data-action="service"]');
    if (b) App.serviceModal();
  });

  /* ---------- 今日推荐 ---------- */
  var hospitals = DB.hospitals();
  var posts = DB.get('posts', []);
  var products = DB.get('products', []);
  var recs = [];
  if (hospitals.length) {
    var hp = hospitals[0];
    recs.push({
      img: hp.photo, tag: '三甲医院 · 老年专科', title: hp.name + ' · ' + hp.depts[0].name,
      desc: '距您 ' + hp.distanceKm + ' 公里 · 无障碍通道 · 支持线上挂号',
      btn: '立即预约挂号', href: 'medical.html'
    });
  }
  if (posts.length) {
    var p = posts[0];
    recs.push({
      img: p.cover, tag: '社区热播', title: p.title,
      desc: p.author + ' · ' + p.likes + ' 人点赞',
      btn: '去看看', href: 'community.html'
    });
  }
  var safeProducts = products.filter(function (x) {
    return ['g1', 'g7', 'g5'].indexOf(x.id) !== -1;
  });
  if (safeProducts.length) {
    var pr = safeProducts[0];
    recs.push({
      img: pr.image, tag: '资质已核验', title: pr.name,
      desc: pr.desc, btn: App.money(pr.price) + ' · 去看看', href: 'shop.html'
    });
  }
  document.getElementById('recGrid').innerHTML = recs.map(function (r) {
    return '<article class="rec-card">' +
      '<img src="' + r.img + '" alt="' + App.esc(r.title) + '" loading="lazy" onerror="App.imgFail(this)">' +
      '<div class="rec-card__bd"><span class="tag tag--primary">' + App.esc(r.tag) + '</span>' +
      '<strong>' + App.esc(r.title) + '</strong>' +
      '<p class="muted">' + App.esc(r.desc) + '</p>' +
      '<a class="btn btn--primary btn--sm" href="' + r.href + '">' + App.esc(r.btn) + '</a></div></article>';
  }).join('');

  /* ---------- 待办 ---------- */
  var TODOS = [
    { num: appts.length, label: '待就诊挂号', href: 'medical.html', tip: '查看我的挂号' },
    { num: unread, label: '未读家庭留言', href: 'family.html', tip: '去听家人的留言' },
    { num: openAlerts.length, label: '照护提醒', href: 'care.html', tip: '去处理提醒' },
    { num: todayMeds.length, label: '待确认用药', href: 'care.html', tip: '确认今日服药' },
    { num: pendingOrders.length, label: '待处理订单', href: 'shop.html', tip: '查看我的订单' }
  ];
  document.getElementById('todos').innerHTML = TODOS.map(function (t) {
    return '<a class="stat" href="' + t.href + '" style="text-decoration:none;color:inherit">' +
      '<span class="stat__num">' + t.num + '</span>' +
      '<span class="stat__label">' + App.esc(t.label) + '</span>' +
      '<span class="tiny muted">' + App.esc(t.tip) + '</span></a>';
  }).join('');

  /* ---------- 语音播报 ---------- */
  document.getElementById('speakToday').addEventListener('click', function () {
    App.say('今日提醒：' + (todayMeds.length
      ? '还有' + todayMeds.length + '次用药待确认，分别是' + todayMeds.map(function (m) { return m.time + '的' + m.drug; }).join('，') + '。'
      : '今天的用药都已确认。') +
      (unread ? '家里有' + unread + '条留言未读。' : '') +
      (openAlerts.length ? '有' + openAlerts.length + '条照护提醒需要处理。' : ''));
  });

  /* ---------- 紧急求助 ---------- */
  App.bindSos(document.getElementById('sosBtn'));

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-say-text]');
    if (b) App.say(b.getAttribute('data-say-text'));
  });

  /* 今日待确认用药 */
  function todayPendingMeds() {
    var key = new Date().toDateString();
    var logs = DB.get('medLog', []).filter(function (l) { return l.userId === user.id && l.date === key; });
    var list = [];
    DB.get('medReminders', []).filter(function (r) { return r.userId === user.id; }).forEach(function (r) {
      String(r.times || '').split(',').forEach(function (time) {
        time = time.trim();
        if (!time) return;
        var done = logs.some(function (l) { return l.drug === r.drug && l.time === time; });
        if (!done) list.push({ drug: r.drug, dosage: r.dosage, time: time });
      });
    });
    return list;
  }

  /* 首次使用引导 */
  try {
    if (localStorage.getItem('yl:guideShown') !== '1') {
      setTimeout(function () {
        App.modal({
          title: '三步就能用起来',
          body: '<div class="stack">' +
            '<div class="alert alert--info">' + App.icon('star') +
            '<div><strong>第一步</strong><br>右上角有「老年模式」开关，点一下就开启大字版。</div></div>' +
            '<div class="alert alert--info">' + App.icon('heart') +
            '<div><strong>第二步</strong><br>「照护」页可以确认服药、报平安，并查看照护提醒。</div></div>' +
            '<div class="alert alert--info">' + App.icon('alert') +
            '<div><strong>第三步</strong><br>紧急情况长按红色按钮 3 秒，家人会立即收到通知。</div></div>' +
            '<button class="btn btn--primary btn--block" data-close>我知道了，开始使用</button>' +
            '</div>',
          actions: []
        });
        localStorage.setItem('yl:guideShown', '1');
      }, 500);
    }
  } catch (e) { }
})();
