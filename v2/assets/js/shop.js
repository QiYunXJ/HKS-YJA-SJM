/* ============ 安心购物 ============ */
(function () {
  'use strict';

  var user = App.requireLogin();
  if (!user) return;

  App.mountChrome({ title: '安心购物', active: 'shop' });
  App.mountService();

  document.getElementById('safeIcon').innerHTML = App.icon('shield');
  document.getElementById('cartIcon').innerHTML = App.icon('cart');
  ['q1', 'q2', 'q3', 'q4', 'q5'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = App.icon('check');
  });

  var PRODUCTS = DB.get('products', []);
  var MERCHANTS = DB.get('merchants', []);
  var BLOCKED = DB.get('blockedProducts', []);
  var BLOCK_WORDS = ['包治百病', '根治', '神药', '抗癌', '降糖', '壮阳', '祖传秘方', '养老投资', '高额返利', '免费领鸡蛋'];

  var state = { q: '', cat: '全部' };

  var cats = ['全部'];
  PRODUCTS.forEach(function (p) { if (cats.indexOf(p.cat) === -1) cats.push(p.cat); });

  function merchantOf(id) {
    for (var i = 0; i < MERCHANTS.length; i++) if (MERCHANTS[i].id === id) return MERCHANTS[i];
    return { name: '入驻商家' };
  }

  function isBlockedText(t) {
    return BLOCK_WORDS.some(function (w) { return String(t).indexOf(w) !== -1; });
  }

  function visibleProducts() {
    var q = state.q.trim();
    return PRODUCTS.filter(function (p) {
      if (isBlockedText(p.name + p.desc)) return false;
      if (state.cat !== '全部' && p.cat !== state.cat) return false;
      if (q && p.name.indexOf(q) === -1 && p.desc.indexOf(q) === -1 && p.cat.indexOf(q) === -1) return false;
      return true;
    });
  }

  function renderCats() {
    document.getElementById('catFilters').innerHTML = cats.map(function (c) {
      return '<button class="btn btn--sm' + (c === state.cat ? ' btn--primary' : '') +
        '" data-cat="' + App.esc(c) + '" aria-pressed="' + (c === state.cat ? 'true' : 'false') + '">' +
        App.esc(c) + '</button>';
    }).join('');
  }

  document.getElementById('catFilters').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]');
    if (!b) return;
    state.cat = b.getAttribute('data-cat');
    renderCats();
    renderProducts();
  });

  function renderProducts() {
    var list = visibleProducts();
    var grid = document.getElementById('productGrid');
    if (!list.length) {
      grid.innerHTML = '<div class="card empty" style="grid-column:1/-1">' + App.icon('search') +
        '<p>没有找到相关商品，换个关键词试试。</p></div>';
      return;
    }
    grid.innerHTML = list.map(function (p) {
      var m = merchantOf(p.sellerId);
      return '<div class="product-card">' +
        '<div class="product-card__pic"><img class="thumb" src="' + p.image + '" alt="' + App.esc(p.name) + '" loading="lazy" onerror="App.imgFail(this)"></div>' +
        '<div class="product-card__bd">' +
        '<strong style="font-size:1.02rem;line-height:1.45">' + App.esc(p.name) + '</strong>' +
        '<p class="tiny muted">' + App.esc(p.desc) + '</p>' +
        '<div class="row wrapflex" style="gap:.3rem">' +
        '<span class="tag tag--ok">资质已核验</span>' +
        '<span class="tag">' + App.esc(m.name) + '</span>' +
        (p.hot ? '<span class="tag tag--warn">热销</span>' : '') +
        '</div>' +
        '<div class="between mt1">' +
        '<span class="price">' + App.money(p.price) + '</span>' +
        '<button class="btn btn--primary btn--sm" data-add="' + p.id + '" type="button">' + App.icon('cart') + '加入购物车</button>' +
        '</div></div></div>';
    }).join('');
  }

  document.getElementById('productGrid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-add]');
    if (b) addToCart(b.getAttribute('data-add'));
  });

  /* ---------------- 购物车 ---------------- */
  function cartItems() {
    return DB.get('cart', []).filter(function (c) { return c.userId === user.id; });
  }
  function saveCart(items) {
    var others = DB.get('cart', []).filter(function (c) { return c.userId !== user.id; });
    DB.safeSet('cart', others.concat(items));
    updateCartCount();
  }
  function updateCartCount() {
    var n = cartItems().reduce(function (s, i) { return s + i.qty; }, 0);
    var el = document.getElementById('cartCount');
    if (el) el.textContent = n;
  }
  function addToCart(pid) {
    var items = cartItems();
    var hit = null;
    items.forEach(function (i) { if (i.productId === pid) hit = i; });
    if (hit) hit.qty = Math.min(99, hit.qty + 1);
    else items.push({ userId: user.id, productId: pid, qty: 1 });
    saveCart(items);
    App.toast('已加入购物车', 'ok');
  }

  document.getElementById('cartBtn').addEventListener('click', openCart);

  function openCart() {
    var m = App.modal({
      title: '购物车',
      body: '<div id="cartBody"></div>',
      actions: [
        { label: '继续逛逛' },
        {
          label: '去结算', kind: 'primary', onClick: function () {
            if (!cartItems().length) { App.toast('购物车还是空的', 'warn'); return true; }
            setTimeout(openCheckout, 80);
            return false;
          }
        }
      ]
    });

    function renderCartBody() {
      var box = m.el.querySelector('#cartBody');
      var items = cartItems();
      if (!items.length) {
        box.innerHTML = '<div class="empty">' + App.icon('cart') + '<p>购物车还是空的，去挑几件合适的吧。</p></div>';
        return;
      }
      var total = items.reduce(function (s, i) {
        var p = productById(i.productId);
        return s + (p ? p.price * i.qty : 0);
      }, 0);
      box.innerHTML = '<ul class="list">' + items.map(function (i) {
        var p = productById(i.productId);
        if (!p) return '';
        return '<li class="list-row">' +
          '<img src="' + p.image + '" alt="" class="avatar" style="border-radius:.6rem" onerror="App.imgFail(this)">' +
          '<div class="list-row__main"><div class="list-row__title">' + App.esc(p.name) + '</div>' +
          '<div class="tiny muted">' + App.money(p.price) + ' × ' + i.qty + '</div></div>' +
          '<div class="qty"><button type="button" data-minus="' + p.id + '" aria-label="减少数量">－</button>' +
          '<span>' + i.qty + '</span>' +
          '<button type="button" data-plus="' + p.id + '" aria-label="增加数量">＋</button></div>' +
          '<button class="icon-btn" data-rm="' + p.id + '" type="button" aria-label="移除商品">' + App.icon('trash') + '</button>' +
          '</li>';
      }).join('') + '</ul>' +
        '<div class="between mt2"><strong>合计</strong><span class="price">' + App.money(total) + '</span></div>' +
        '<p class="tiny muted mt1">货到付款，收到商品后再付钱（演示）。</p>';
    }

    m.el.addEventListener('click', function (e) {
      var plus = e.target.closest('[data-plus]');
      var minus = e.target.closest('[data-minus]');
      var rm = e.target.closest('[data-rm]');
      if (plus || minus || rm) {
        var pid = (plus || minus || rm).getAttribute(plus ? 'data-plus' : minus ? 'data-minus' : 'data-rm');
        var items = cartItems();
        items = items.map(function (i) {
          if (i.productId !== pid) return i;
          if (plus) i.qty = Math.min(99, i.qty + 1);
          if (minus) i.qty = i.qty - 1;
          return i;
        }).filter(function (i) { return i.qty > 0; });
        if (rm) items = items.filter(function (i) { return i.productId !== pid; });
        saveCart(items);
        renderCartBody();
      }
    });

    renderCartBody();
  }

  function productById(id) {
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i];
    return null;
  }

  /* ---------------- 结算 ---------------- */
  function addrKey() { return 'addr_' + user.id; }

  function assessTransactionRisk(items, total, at) {
    if (Number(user.age) < 65 || !Number.isFinite(Number(user.age))) return null;
    var reasons = [];
    var recentTotal = DB.get('orders', []).filter(function (o) {
      return o.userId === user.id && o.createdAt >= at - 60 * 60 * 1000 && o.createdAt <= at &&
        o.status !== '已取消' && o.status !== '已退款';
    }).reduce(function (sum, o) { return sum + (Number(o.total) || 0); }, 0);

    if (recentTotal + total > 5000) {
      reasons.push({ code: 'cumulative', text: '1 小时内累计消费将达到 ' + App.money(recentTotal + total) + '，超过 5000 元' });
    }

    items.forEach(function (i) {
      var p = productById(i.productId);
      if (!p || (p.cat !== '营养食品' && p.cat !== '保健食品')) return;
      var lineTotal = p.price * i.qty;
      if (lineTotal > 3000) {
        reasons.push({ code: 'supplement', text: '高价保健品「' + p.name + '」合计 ' + App.money(lineTotal) + '，超过 3000 元' });
      }
    });

    if (new Date(at).getHours() < 5) {
      reasons.push({ code: 'night', text: '当前为深夜 0 点至 5 点交易时段' });
    }
    return reasons.length ? { reasons: reasons, recentTotal: recentTotal, cumulativeTotal: recentTotal + total } : null;
  }

  function createSecurityLog(order, assessment) {
    var log = {
      id: DB.uid('security'), userId: user.id, userName: user.name, age: Number(user.age),
      transactionId: order.id, amount: order.total, recentTotal: assessment.recentTotal,
      cumulativeTotal: assessment.cumulativeTotal,
      reasons: assessment.reasons.map(function (r) { return r.text; }),
      status: '待处理', action: '', createdAt: order.createdAt, handledAt: null
    };
    var logs = DB.get('securityLogs', []);
    logs.unshift(log);
    DB.safeSet('securityLogs', logs);
    return log;
  }

  function updateSecurityLog(id, status, action) {
    var logs = DB.get('securityLogs', []);
    logs.forEach(function (log) {
      if (log.id === id) {
        log.status = status;
        log.action = action;
        log.handledAt = Date.now();
      }
    });
    DB.safeSet('securityLogs', logs);
    renderSecurityLogs();
  }

  function showFamilyContacts() {
    var family = DB.myFamily(user.id);
    var contacts = [];
    if (family) {
      family.members.forEach(function (member) {
        if (member.userId === user.id) return;
        var memberUser = DB.userById(member.userId);
        var phone = memberUser && memberUser.phone;
        if (phone) contacts.push({ name: (memberUser && memberUser.name) || member.name || '家人', phone: phone });
      });
    }
    App.modal({
      title: '呼叫子女 / 家人',
      body: '<div class="stack">' +
        '<div class="alert alert--warn">' + App.icon('alert') + '<div><strong>请先暂停交易，与家人核实后再决定。</strong></div></div>' +
        (contacts.length ? contacts.map(function (c) {
          return '<a class="btn btn--primary btn--lg btn--block" href="tel:' + App.esc(c.phone) + '">' +
            App.icon('phone') + '呼叫 ' + App.esc(c.name) + '（' + App.esc(c.phone) + '）</a>';
        }).join('') : '<p class="muted">暂无可拨打的家人电话，请使用自己保存的子女联系方式回拨核实。</p>') +
        '<a class="btn btn--block" href="family.html">查看我的家庭</a></div>'
    });
  }

  function showRiskWarning(order, assessment) {
    var log = createSecurityLog(order, assessment);
    var resolved = false;
    function settle(status, action) {
      resolved = true;
      updateSecurityLog(log.id, status, action);
    }
    var riskModal = App.modal({
      title: '交易风险提醒',
      locked: true,
      body: '<div class="stack">' +
        '<div class="risk-alert" role="alert">' + App.icon('alert') +
        '<div><p class="risk-alert__message">此交易存在风险，请确认是否认识对方或选择呼叫子女/人工客服介入</p>' +
        '<p class="mt1" style="font-size:1.1rem;font-weight:900">本次交易：' + App.money(order.total) + '</p></div></div>' +
        '<ul class="risk-reasons">' + assessment.reasons.map(function (r) {
          return '<li>' + App.esc(r.text) + '</li>';
        }).join('') + '</ul>' +
        '<p style="font-weight:800">请不要轻信陌生“客服”或销售人员。取消交易不会生成订单，也不会扣款。</p></div>',
      onClose: function () {
        if (!resolved) updateSecurityLog(log.id, '已取消', '关闭风险提示');
      },
      actions: [
        { label: '取消交易', onClick: function () {
          settle('已取消', '用户取消交易');
          App.toast('交易已取消，未生成订单', 'ok');
        } },
        { label: '呼叫子女', kind: 'primary', onClick: function () {
          settle('已呼叫子女', '选择呼叫子女介入');
          setTimeout(showFamilyContacts, 80);
        } },
        { label: '人工客服', kind: 'primary', onClick: function () {
          settle('客服介入', '选择人工客服介入');
          setTimeout(App.serviceModal, 80);
        } },
        { label: '我已确认，继续下单', kind: 'danger', onClick: function () {
          settle('已确认继续', '用户确认风险后继续下单');
          setTimeout(function () { finalizeOrder(order); }, 80);
        } }
      ]
    });
    riskModal.el.querySelector('.modal').classList.add('risk-modal');
    renderSecurityLogs();
  }

  function finalizeOrder(order) {
    var orders = DB.get('orders', []);
    orders.unshift(order);
    DB.safeSet('orders', orders);
    saveCart([]);
    setTimeout(function () {
      var list = DB.get('orders', []);
      var flipped = false;
      list.forEach(function (o) {
        if (o.id === order.id && o.status === '待付款') { o.status = '待发货'; flipped = true; }
      });
      DB.safeSet('orders', list);
      renderOrders();
      if (flipped) App.toast('商家已接单，订单进入待发货', 'ok');
    }, 900);
    switchView('orders');
    renderOrders();
    App.toast('下单成功，商家正在接单', 'ok');
  }

  function openCheckout() {
    var items = cartItems();
    if (!items.length) { App.toast('购物车是空的', 'warn'); return; }
    var total = items.reduce(function (s, i) {
      var p = productById(i.productId);
      return s + (p ? p.price * i.qty : 0);
    }, 0);
    var saved = DB.get(addrKey(), { receiver: user.name, phone: user.phone, address: '' });

    var m = App.modal({
      title: '确认订单',
      body: '<div class="stack">' +
        '<div class="card" style="box-shadow:none;background:var(--surface)">' +
        '<div class="between"><span>商品件数</span><strong>' +
        items.reduce(function (s, i) { return s + i.qty; }, 0) + ' 件</strong></div>' +
        '<div class="between"><span>应付金额</span><span class="price">' + App.money(total) + '</span></div>' +
        '</div>' +
        '<div class="field"><label for="ckName">收货人</label>' +
        '<input class="input" id="ckName" maxlength="12" value="' + App.esc(saved.receiver || user.name) + '"></div>' +
        '<div class="field"><label for="ckPhone">联系电话</label>' +
        '<input class="input" id="ckPhone" type="tel" maxlength="11" value="' + App.esc(saved.phone || user.phone) + '"></div>' +
        '<div class="field"><label for="ckAddr">收货地址</label>' +
        '<textarea class="textarea" id="ckAddr" maxlength="120" placeholder="例如：北京市海淀区温泉镇 xx 小区 3 号楼 201">' + App.esc(saved.address || '') + '</textarea></div>' +
        '<div class="field"><label>支付方式</label>' +
        '<div class="alert alert--info">' + App.icon('shield') + '<div><strong>货到付款（演示）</strong><br>事先不收取任何费用，谨防要求您先转账的"客服"。</div></div></div>' +
        '<p id="ckErr" class="alert alert--error hide" role="alert"></p>' +
        '</div>',
      actions: [
        { label: '取消' },
        {
          label: '提交订单', kind: 'primary', onClick: function () {
            var name = document.getElementById('ckName').value.trim();
            var phone = document.getElementById('ckPhone').value.trim();
            var addr = document.getElementById('ckAddr').value.trim();
            var err = document.getElementById('ckErr');
            function fail(msg) {
              err.innerHTML = App.icon('alert') + '<span>' + App.esc(msg) + '</span>';
              err.classList.remove('hide');
            }
            if (name.length < 2) { fail('请填写收货人姓名。'); return true; }
            if (!/^1\d{10}$/.test(phone)) { fail('请填写正确的 11 位手机号。'); return true; }
            if (addr.length < 5) { fail('请填写详细收货地址（不少于 5 个字）。'); return true; }

            DB.set(addrKey(), { receiver: name, phone: phone, address: addr });
            var order = {
              id: DB.uid('o'), userId: user.id,
              items: items.map(function (i) {
                var p = productById(i.productId);
                return { productId: i.productId, name: p ? p.name : '', price: p ? p.price : 0, qty: i.qty, image: p ? p.image : '' };
              }),
              total: total,
              status: '待付款',
              receiver: name, phone: phone, address: addr,
              payMethod: '货到付款',
              createdAt: Date.now()
            };
            var risk = assessTransactionRisk(items, total, order.createdAt);
            if (risk) {
              setTimeout(function () { showRiskWarning(order, risk); }, 80);
              return false;
            }
            finalizeOrder(order);
            return false;
          }
        }
      ]
    });
    void m;
  }

  /* ---------------- 商家 ---------------- */
  function renderMerchants() {
    document.getElementById('merchantList').innerHTML = MERCHANTS.map(function (m) {
      var badges = '<span class="tag tag--ok">营业执照</span>';
      if (m.foodPermit) badges += '<span class="tag tag--ok">食品经营许可</span>';
      if (m.deviceFiling) badges += '<span class="tag tag--ok">医疗器械备案</span>';
      return '<div class="merchant-card">' +
        '<span class="tile__icon" style="width:2.9rem;height:2.9rem;flex:none">' + App.icon('shield') + '</span>' +
        '<div class="grow">' +
        '<div class="between"><strong style="font-size:1.05rem">' + App.esc(m.name) + '</strong>' +
        '<span class="tag tag--ok">已核验</span></div>' +
        '<p class="tiny muted">' + App.esc(m.desc) + '</p>' +
        '<div class="row wrapflex mt1" style="gap:.3rem">' + badges + '</div>' +
        '<p class="tiny muted mt1">营业执照号：' + App.esc(m.license) +
        (m.foodPermit ? ' · 食品许可：' + App.esc(m.foodPermit) : '') +
        (m.deviceFiling ? ' · 器械备案：' + App.esc(m.deviceFiling) : '') +
        ' · 最近核验 ' + App.esc(m.verifiedAt) + '</p>' +
        '<p class="tiny muted">入驻时间：' + App.esc(m.since) + '</p>' +
        '</div></div>';
    }).join('');
  }

  /* ---------------- 已屏蔽商品 ---------------- */
  function renderBlockedNote() {
    var box = document.getElementById('blockedNote');
    box.innerHTML = '<div class="between wrapflex">' +
      '<div class="row"><span class="tag tag--danger">' + App.icon('shield') + ' 已屏蔽</span>' +
      '<strong>已为你屏蔽 ' + BLOCKED.length + ' 件可疑商品</strong></div>' +
      '<button class="btn btn--sm" id="whyBlocked" type="button">查看原因</button></div>' +
      '<p class="tiny muted mt1">平台对"包治百病、根治、神药、高额返利"等关键词做自动拦截，可疑商品不会展示、也无法下单。</p>';

    document.getElementById('whyBlocked').addEventListener('click', function () {
      App.modal({
        title: '被屏蔽的商品',
        body: '<div class="stack">' +
          '<div class="alert alert--warn">' + App.icon('alert') +
          '<div>以下商品因涉嫌虚假宣传或养老诈骗被平台屏蔽：</div></div>' +
          BLOCKED.map(function (b) {
            return '<div class="card" style="box-shadow:none;background:var(--surface)">' +
              '<div class="between"><strong>' + App.esc(b.name) + '</strong><span class="tag tag--danger">已屏蔽</span></div>' +
              '<p class="tiny muted mt1">' + App.esc(b.reason) + '</p></div>';
          }).join('') +
          '<a class="btn btn--primary btn--block" href="safety.html">去防诈课堂学习识别方法</a>' +
          '</div>'
      });
    });
  }

  /* ---------------- 订单 ---------------- */
  function normalizeOrders() {
    var list = DB.get('orders', []);
    var changed = false;
    list.forEach(function (o) {
      if (o.status === '待付款' && Date.now() - o.createdAt > 1000) { o.status = '待发货'; changed = true; }
      if (o.status === '退款中' && o.refundAt && Date.now() - o.refundAt > 1500) { o.status = '已退款'; changed = true; }
    });
    if (changed) DB.safeSet('orders', list);
    return list;
  }

  function renderOrders() {
    var box = document.getElementById('orderList');
    var list = normalizeOrders().filter(function (o) { return o.userId === user.id; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
    if (!list.length) {
      box.innerHTML = '<div class="card empty">' + App.icon('cart') +
        '<p>还没有订单。挑选一件合适的商品，支持货到付款。</p>' +
        '<button class="btn btn--primary" id="goShopping" type="button">去选购</button></div>';
      var g = document.getElementById('goShopping');
      if (g) g.addEventListener('click', function () { switchView('goods'); });
      return;
    }
    box.innerHTML = '<div class="stack">' + list.map(function (o) {
      var statusCls = o.status === '已取消' || o.status === '已退款' ? '' : 'tag--ok';
      var itemsHtml = o.items.map(function (i) {
        return '<div class="row" style="gap:.6rem;padding:.35rem 0">' +
          '<img src="' + i.image + '" alt="" class="avatar" style="border-radius:.5rem" onerror="App.imgFail(this)">' +
          '<div class="grow"><div style="font-weight:800">' + App.esc(i.name) + '</div>' +
          '<div class="tiny muted">' + App.money(i.price) + ' × ' + i.qty + '</div></div></div>';
      }).join('');
      var actions = '';
      if (o.status === '待付款' || o.status === '待发货') {
        actions = '<button class="btn btn--sm btn--ghost" data-cancel="' + o.id + '" type="button">取消订单</button>';
      }
      if (o.status === '待发货') {
        actions += '<button class="btn btn--sm" data-refund="' + o.id + '" type="button">申请退款</button>';
      }
      return '<div class="card">' +
        '<div class="between"><strong>订单 ' + o.id.slice(-6) + '</strong>' +
        '<span class="row" style="gap:.35rem">' +
        (o.status === '待付款' ? '<span class="tag tag--warn">接单中</span>' : '') +
        '<span class="tag ' + statusCls + '">' + App.esc(o.status) + '</span></span></div>' +
        '<p class="tiny muted">' + App.fmtDate(o.createdAt) + ' ' + App.fmtTime(o.createdAt) + ' · 货到付款</p>' +
        '<div class="divider" style="margin:.6rem 0"></div>' +
        itemsHtml +
        '<div class="divider" style="margin:.6rem 0"></div>' +
        '<div class="between"><span><strong>合计</strong> <span class="price">' + App.money(o.total) + '</span></span>' +
        '<div class="btn-row">' + actions + '</div></div>' +
        '<p class="tiny muted mt1">收货：' + App.esc(o.receiver) + ' · ' + App.esc(o.phone) + '<br>' + App.esc(o.address) + '</p>' +
        '</div>';
    }).join('') + '</div>';
  }

  document.getElementById('orderList').addEventListener('click', function (e) {
    var c = e.target.closest('[data-cancel]');
    var r = e.target.closest('[data-refund]');
    if (c) {
      var cid = c.getAttribute('data-cancel');
      App.confirm({ title: '取消订单', message: '确定取消这个订单吗？', okText: '取消订单', danger: true }).then(function (ok) {
        if (!ok) return;
        var list = DB.get('orders', []);
        list.forEach(function (o) { if (o.id === cid) o.status = '已取消'; });
        DB.safeSet('orders', list);
        renderOrders();
        App.toast('订单已取消', 'ok');
      });
    }
    if (r) {
      var rid = r.getAttribute('data-refund');
      App.confirm({ title: '申请退款', message: '确认申请退款吗？退款将原路返回（演示）。', okText: '提交申请' }).then(function (ok) {
        if (!ok) return;
        var list = DB.get('orders', []);
        list.forEach(function (o) {
          if (o.id === rid) { o.status = '退款中'; o.refundAt = Date.now(); }
        });
        DB.safeSet('orders', list);
        renderOrders();
        App.toast('退款申请已提交', 'ok');
        setTimeout(function () {
          normalizeOrders();
          renderOrders();
          App.toast('退款已完成（演示）', 'ok');
        }, 1700);
      });
    }
  });

  /* ---------------- 安全日志 ---------------- */
  function renderSecurityLogs() {
    var box = document.getElementById('securityLogList');
    if (!box) return;
    var logs = DB.get('securityLogs', []).filter(function (log) { return log.userId === user.id; })
      .sort(function (a, b) { return b.createdAt - a.createdAt; });
    if (!logs.length) {
      box.innerHTML = '<div class="card empty">' + App.icon('shield') +
        '<p>暂无交易风险记录。触发风控的交易及处理结果会记录在这里。</p></div>';
      return;
    }
    box.innerHTML = '<div class="stack">' + logs.map(function (log) {
      var statusClass = log.status === '已确认继续' ? 'tag--warn' : log.status === '已取消' ? '' : 'tag--ok';
      return '<div class="card">' +
        '<div class="between wrapflex"><strong>交易风险 · ' + App.money(log.amount) + '</strong>' +
        '<span class="tag ' + statusClass + '">' + App.esc(log.status) + '</span></div>' +
        '<p class="tiny muted mt1">' + App.fmtDate(log.createdAt) + ' ' + App.fmtTime(log.createdAt) +
        ' · 用户年龄 ' + App.esc(log.age) + ' 岁</p>' +
        '<ul class="mt1">' + (log.reasons || []).map(function (reason) {
          return '<li>' + App.esc(reason) + '</li>';
        }).join('') + '</ul>' +
        (log.action ? '<p class="tiny mt1"><strong>处理结果：</strong>' + App.esc(log.action) + '</p>' : '') +
        '</div>';
    }).join('') + '</div>';
  }

  /* ---------------- 视图切换 ---------------- */
  function switchView(v) {
    var map = { goods: 'tabGoods', merchants: 'tabMerchants', orders: 'tabOrders', security: 'tabSecurity' };
    Object.keys(map).forEach(function (k) {
      var tab = document.getElementById(map[k]);
      if (tab) tab.setAttribute('aria-selected', k === v ? 'true' : 'false');
      var view = document.getElementById(k + 'View');
      if (view) view.classList.toggle('hide', k !== v);
    });
    if (v === 'orders') renderOrders();
    if (v === 'security') renderSecurityLogs();
  }

  document.getElementById('tabGoods').addEventListener('click', function () { switchView('goods'); });
  document.getElementById('tabMerchants').addEventListener('click', function () { switchView('merchants'); });
  document.getElementById('tabOrders').addEventListener('click', function () { switchView('orders'); });
  document.getElementById('tabSecurity').addEventListener('click', function () { switchView('security'); });

  /* ---------------- 搜索 ---------------- */
  var shopSearch = document.getElementById('shopSearch');
  var st = null;
  shopSearch.addEventListener('input', function () {
    clearTimeout(st);
    var v = this.value;
    st = setTimeout(function () { state.q = v; renderProducts(); }, 180);
  });

  /* ---------------- 附近超市 / 菜市场 ---------------- */
  var NEARBY = [
    { name: '幸福里社区菜市场', dist: '320 米', addr: '幸福里 3 号楼东侧', hours: '每天 6:00 - 19:00', phone: '010-64001188', keyword: '幸福里社区菜市场' },
    { name: '物美超市（康宁路店）', dist: '650 米', addr: '康宁路 18 号一层', hours: '每天 8:00 - 21:30', phone: '010-64002266', keyword: '物美超市 康宁路' },
    { name: '银龄生鲜便利店', dist: '480 米', addr: '安泰街 6 号底商', hours: '每天 7:00 - 20:00', phone: '010-64003399', keyword: '银龄生鲜便利店' }
  ];

  function renderNearby() {
    var box = document.getElementById('nearbyList');
    if (!box) return;
    box.innerHTML = NEARBY.map(function (p) {
      var nav = 'https://uri.amap.com/search?keyword=' + encodeURIComponent(p.keyword) +
        '&city=' + encodeURIComponent('北京') + '&src=yinling&coordinate=gaode&callnative=1';
      return '<div class="place-item">' +
        '<div class="between wrapflex"><strong style="font-size:1.05rem">' + App.esc(p.name) + '</strong>' +
        '<span class="tag tag--primary">' + App.esc(p.dist) + '</span></div>' +
        '<p class="tiny muted mt1">' + App.esc(p.addr) + ' · ' + App.esc(p.hours) + '</p>' +
        '<div class="btn-row mt1">' +
        '<a class="btn btn--sm btn--primary" href="' + nav + '" target="_blank" rel="noopener">导航过去</a>' +
        '<a class="btn btn--sm" href="tel:' + App.esc(p.phone) + '">打电话</a>' +
        '<button class="btn btn--sm btn--ghost" type="button" data-say="' + App.esc(p.name + '，距离您' + p.dist + '，' + p.addr + '，营业时间' + p.hours) + '">朗读</button>' +
        '</div></div>';
    }).join('');
  }

  var nearbyBox = document.getElementById('nearbyList');
  if (nearbyBox) nearbyBox.addEventListener('click', function (e) {
    var b = e.target.closest('[data-say]');
    if (b) App.say(b.getAttribute('data-say'));
  });

  /* ---------------- 初始化 ---------------- */
  renderCats();
  renderProducts();
  renderMerchants();
  renderBlockedNote();
  renderOrders();
  renderSecurityLogs();
  renderNearby();
  updateCartCount();
})();
