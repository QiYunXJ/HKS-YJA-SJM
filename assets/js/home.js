/* ============ 首页 ============ */
(function () {
  'use strict';

  var user = App.requireLogin();
  if (!user) return;

  App.mountChrome({ title: '银龄相伴', active: 'home' });
  App.mountService();

  /* 头像与问候 */
  var av = document.getElementById('userAvatar');
  if (av) {
    if (user.avatar) {
      av.textContent = '';
      av.style.background = 'url("' + user.avatar + '") center/cover no-repeat';
    } else {
      av.textContent = String(user.name || '您').slice(0, 1);
    }
  }
  var h = new Date().getHours();
  var greet = h < 6 ? '夜深了' : h < 9 ? '早上好' : h < 12 ? '上午好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好';
  document.getElementById('greet').textContent = user.name + '，' + greet;

  /* 功能宫格 */
  var TILES = [
    { icon: 'family', name: '家庭', desc: '语音留言、共享相册、紧急求助', href: 'family.html' },
    { icon: 'medical', name: '医疗挂号', desc: '查公立医院、老年专科、无障碍路线', href: 'medical.html' },
    { icon: 'community', name: '老年社区', desc: '短视频、兴趣爱好、私信交流', href: 'community.html' },
    { icon: 'shop', name: '安心购物', desc: '资质商家、屏蔽虚假保健品', href: 'shop.html' },
    { icon: 'shield', name: '防诈课堂', desc: '6 篇真实案例与自测小问答', href: 'safety.html' },
    { icon: 'phone', name: '人工客服', desc: '一个电话，客服慢慢教您', action: 'service' }
  ];
  var tiles = document.getElementById('tiles');
  tiles.innerHTML = TILES.map(function (t) {
    var inner = '<span class="tile__icon">' + App.icon(t.icon) + '</span>' +
      '<span class="tile__name">' + App.esc(t.name) + '</span>' +
      '<span class="tile__desc">' + App.esc(t.desc) + '</span>';
    return t.href
      ? '<a class="tile" href="' + t.href + '">' + inner + '</a>'
      : '<button class="tile" type="button" data-action="' + t.action + '">' + inner + '</button>';
  }).join('');
  tiles.addEventListener('click', function (e) {
    var b = e.target.closest('[data-action]');
    if (b && b.getAttribute('data-action') === 'service') App.serviceModal();
  });

  /* 我的待办 */
  var fam = DB.myFamily(user.id);
  var appts = DB.get('appointments', []).filter(function (a) {
    return a.userId === user.id && a.status === '待就诊';
  });
  var unread = 0;
  if (fam) {
    unread = DB.get('voice', []).filter(function (v) {
      return v.familyId === fam.id && (v.readBy || []).indexOf(user.id) === -1;
    }).length;
  }
  var pendingOrders = DB.get('orders', []).filter(function (o) {
    return o.userId === user.id && (o.status === '待付款' || o.status === '待发货');
  }).length;

  var TODOS = [
    { num: appts.length, label: '待就诊挂号', href: 'medical.html', tip: '查看我的挂号' },
    { num: unread, label: '未读家庭留言', href: 'family.html', tip: '去听家人的留言' },
    { num: pendingOrders, label: '待处理订单', href: 'shop.html', tip: '查看我的订单' }
  ];
  document.getElementById('todos').innerHTML = TODOS.map(function (t) {
    return '<a class="stat" href="' + t.href + '" style="text-decoration:none;color:inherit">' +
      '<span class="stat__num">' + t.num + '</span>' +
      '<span class="stat__label">' + App.esc(t.label) + '</span>' +
      '<span class="tiny muted">' + App.esc(t.tip) + '</span></a>';
  }).join('');

  /* 紧急求助 */
  App.bindSos(document.getElementById('sosBtn'));

  /* 朗读按钮（data-say-text） */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-say-text]');
    if (b) App.say(b.getAttribute('data-say-text'));
  });

  /* 首次使用引导 */
  try {
    if (localStorage.getItem('yl:guideShown') !== '1') {
      setTimeout(function () {
        App.modal({
          title: '三步就能用起来',
          body: '<div class="stack">' +
            '<div class="alert alert--info">' + App.icon('star') +
            '<div><strong>第一步</strong><br>顶部右侧有「老年模式」开关，点一下就开启大字版。</div></div>' +
            '<div class="alert alert--info">' + App.icon('home') +
            '<div><strong>第二步</strong><br>底部导航可以在家庭、医疗、社区、购物之间切换。</div></div>' +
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
