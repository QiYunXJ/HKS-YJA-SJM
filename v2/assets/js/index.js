/* ============ 登录 / 注册 ============ */
(function () {
  'use strict';

  var params = new URLSearchParams(location.search);
  var next = params.get('next') || 'home.html';
  if (!/^[a-zA-Z0-9_-]+\.html(\?[\w=&%.-]*)?$/.test(next)) next = 'home.html';

  if (DB.session()) {
    location.replace(next);
    return;
  }

  var asidePic = document.getElementById('asidePic');
  if (asidePic) {
    asidePic.innerHTML = App.imgTag(
      'warm candid photo of a chinese family, adult son and granddaughter visiting smiling elderly grandmother at home, sunlight through window, cozy living room',
      'portrait_4_3', '家庭团聚场景', 'thumb');
  }

  var formLogin = document.getElementById('loginForm');
  var formReg = document.getElementById('registerForm');
  var title = document.getElementById('authTitle');
  var sub = document.getElementById('authSub');
  var tabLogin = document.getElementById('tabLogin');
  var tabReg = document.getElementById('tabRegister');
  var loginErr = document.getElementById('loginErr');
  var regErr = document.getElementById('regErr');

  function showErr(el, msg) {
    el.innerHTML = App.icon('alert') + '<span>' + App.esc(msg) + '</span>';
    el.classList.remove('hide');
  }
  function clearErr(el) {
    el.classList.add('hide');
    el.textContent = '';
  }

  function switchTab(which) {
    var isLogin = which === 'login';
    tabLogin.setAttribute('aria-selected', isLogin ? 'true' : 'false');
    tabReg.setAttribute('aria-selected', isLogin ? 'false' : 'true');
    formLogin.hidden = !isLogin;
    formReg.hidden = isLogin;
    title.textContent = isLogin ? '欢迎回来' : '创建您的账号';
    sub.textContent = isLogin
      ? '登录后即可使用家庭、医疗、社区与购物功能。'
      : '只需三步：填称呼、填手机号、设置密码。';
    clearErr(loginErr);
    clearErr(regErr);
    var first = (isLogin ? formLogin : formReg).querySelector('input');
    if (first) first.focus();
  }

  tabLogin.addEventListener('click', function () { switchTab('login'); });
  tabReg.addEventListener('click', function () { switchTab('register'); });

  function validPhone(v) { return /^1\d{10}$/.test(v); }

  function doLogin(phone, pwd) {
    var r = DB.login(phone, pwd);
    if (!r.ok) { showErr(loginErr, r.msg); return; }
    App.toast('登录成功，欢迎回来', 'ok');
    setTimeout(function () { location.replace(next); }, 260);
  }

  formLogin.addEventListener('submit', function (e) {
    e.preventDefault();
    clearErr(loginErr);
    var phone = document.getElementById('loginPhone').value.trim();
    var pwd = document.getElementById('loginPwd').value;
    if (!validPhone(phone)) { showErr(loginErr, '请输入正确的 11 位手机号码。'); return; }
    if (pwd.length < 6) { showErr(loginErr, '密码至少 6 位，请重新输入。'); return; }
    doLogin(phone, pwd);
  });

  document.getElementById('demoLogin').addEventListener('click', function () {
    document.getElementById('loginPhone').value = '13800000000';
    document.getElementById('loginPwd').value = '123456';
    doLogin('13800000000', '123456');
  });

  formReg.addEventListener('submit', function (e) {
    e.preventDefault();
    clearErr(regErr);
    var name = document.getElementById('regName').value.trim();
    var phone = document.getElementById('regPhone').value.trim();
    var pwd = document.getElementById('regPwd').value;
    var pwd2 = document.getElementById('regPwd2').value;
    var agree = document.getElementById('regAgree').checked;

    if (name.length < 2 || name.length > 12) { showErr(regErr, '请填写 2 到 12 个字的称呼，例如"张桂芬"。'); return; }
    if (!validPhone(phone)) { showErr(regErr, '请输入正确的 11 位手机号码。'); return; }
    if (pwd.length < 6) { showErr(regErr, '密码至少 6 位，建议使用数字与字母组合。'); return; }
    if (pwd !== pwd2) { showErr(regErr, '两次输入的密码不一致，请重新确认。'); return; }
    if (!agree) { showErr(regErr, '请先勾选"我已阅读并同意用户协议与隐私说明"。'); return; }

    var r = DB.register(name, phone, pwd);
    if (!r.ok) { showErr(regErr, r.msg); return; }
    App.toast('注册成功，正在进入首页', 'ok');
    setTimeout(function () { location.replace(next); }, 300);
  });

  function openDoc(kind) {
    var isTerms = kind === 'terms';
    App.modal({
      title: isTerms ? '用户协议' : '隐私说明',
      body: '<div class="article__body">' +
        (isTerms
          ? '<p>一、服务说明<br>银龄相伴是一个面向老年群体的家庭与生活服务平台演示作品，提供家庭互动、医疗信息查询、社区交流、老年用品选购与防诈骗科普等功能。</p>' +
          '<p>二、账号使用<br>请妥善保管账号与密码。本演示环境的账号数据仅保存在您本机的浏览器中，清除浏览器数据后将无法找回。</p>' +
          '<p>三、内容规范<br>平台禁止发布违法、辱骂、虚假广告等内容。涉及资金、账号安全的私信会被风控系统拦截并提示。</p>' +
          '<p>四、特别提示<br>本平台不提供真实医疗诊断、真实挂号与真实交易服务，所有医院、商家、商品与订单数据均为演示数据。</p>'
          : '<p>一、我们收集什么<br>为演示功能，平台仅在本机保存您的称呼、手机号、家庭成员关系、留言、相册、订单与挂号记录。</p>' +
          '<p>二、数据存放位置<br>以上信息全部保存在您当前浏览器的 localStorage 中，不会上传到任何服务器。</p>' +
          '<p>三、您的权利<br>您可以随时删除相册照片、语音留言与订单，或清除浏览器数据以彻底删除全部信息。</p>' +
          '<p>四、安全提示<br>演示环境中的密码使用简易哈希处理，请勿使用您在其他网站的真实密码。</p>') +
        '</div>',
      actions: [{ label: '我知道了', kind: 'primary' }]
    });
  }

  document.getElementById('openTerms').addEventListener('click', function (e) { e.preventDefault(); openDoc('terms'); });
  document.getElementById('openPrivacy').addEventListener('click', function (e) { e.preventDefault(); openDoc('privacy'); });

  var sw = document.getElementById('modeSwitch');
  if (sw) sw.addEventListener('click', App.toggleMode);
})();
