/* ============ 防诈骗课堂 ============ */
(function () {
  'use strict';

  var user = App.requireLogin();
  if (!user) return;

  App.mountChrome({ title: '防诈骗课堂', active: 'safety' });
  App.mountService();

  document.getElementById('warnIcon').innerHTML = App.icon('alert');
  document.getElementById('phoneIcon').innerHTML = App.icon('phone');
  document.getElementById('flagIcon').innerHTML = App.icon('flag');
  ['c1', 'c2', 'c3', 'c4'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = App.icon('check');
  });

  var ARTICLES = DB.get('articles', []);
  var TAGS = { 'high': 'tag--danger', '重大': 'tag--danger', '新型': 'tag--warn', '提醒': 'tag--primary', '高发': 'tag--warn' };

  function badgeOf(tag) {
    return TAGS[tag] || 'tag--primary';
  }

  function doneList() {
    return DB.get('quizLog', []).filter(function (q) { return q.userId === user.id; });
  }

  function updateMasterTag() {
    var ids = [];
    doneList().forEach(function (q) { if (ids.indexOf(q.articleId) === -1) ids.push(q.articleId); });
    document.getElementById('masterTag').textContent = '防诈达人 ' + ids.length + '/' + ARTICLES.length;
  }

  function renderList() {
    document.getElementById('articleList').innerHTML = ARTICLES.map(function (a, i) {
      return '<button class="article" data-art="' + a.id + '" type="button">' +
        '<span class="article__cover"><img class="thumb" src="' + a.cover + '" alt="' + App.esc(a.title) +
        '" loading="lazy" onerror="App.imgFail(this)"></span>' +
        '<span class="grow" style="display:block;text-align:left">' +
        '<strong style="font-size:1.05rem;line-height:1.5;display:block">' + (i + 1) + '. ' + App.esc(a.title) + '</strong>' +
        '<span class="row wrapflex" style="gap:.35rem;margin-top:.3rem">' +
        '<span class="tag ' + badgeOf(a.tag) + '">' + App.esc(a.tag) + '</span>' +
        '<span class="tag">3 道自测题</span></span>' +
        '<span class="tiny muted" style="display:block;margin-top:.3rem">' + App.esc(a.paras[0].slice(0, 34)) + '…</span>' +
        '</span></button>';
    }).join('');
  }

  document.getElementById('articleList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-art]');
    if (!b) return;
    var id = b.getAttribute('data-art');
    var a = null;
    ARTICLES.forEach(function (x) { if (x.id === id) a = x; });
    if (a) openArticle(a);
  });

  /* ---------------- 文章详情 + 测验 ---------------- */
  function openArticle(a) {
    var answers = [-1, -1, -1];
    var body = '<div class="stack">' +
      '<div style="border-radius:.8rem;overflow:hidden;background:var(--surface-2)">' +
      '<img class="thumb" src="' + a.cover + '" alt="' + App.esc(a.title) + '" onerror="App.imgFail(this)"></div>' +
      '<div class="row wrapflex"><span class="tag ' + badgeOf(a.tag) + '">' + App.esc(a.tag) + '</span>' +
      '<button class="btn btn--sm" id="readAll" type="button">' + App.icon('volume') + '朗读全文</button></div>' +
      '<h2 style="font-size:1.3rem;font-weight:900;line-height:1.5">' + App.esc(a.title) + '</h2>' +
      a.paras.map(function (p, i) {
        return '<div class="row" style="align-items:flex-start;gap:.6rem">' +
          '<p class="article__body grow">' + App.esc(p) + '</p>' +
          '<button class="icon-btn" data-readp="' + i + '" type="button" aria-label="朗读第 ' + (i + 1) + ' 段">' +
          App.icon('volume') + '</button></div>';
      }).join('') +
      '<div class="divider"></div>' +
      '<h3 style="font-weight:900">小测验（3 题）</h3>' +
      a.quiz.map(function (q, qi) {
        return '<div class="quiz-q">' +
          '<p style="font-weight:800;margin-bottom:.6rem">' + (qi + 1) + '. ' + App.esc(q.q) + '</p>' +
          q.opts.map(function (o, oi) {
            return '<button class="quiz-opt" type="button" data-q="' + qi + '" data-opt="' + oi + '" aria-pressed="false">' +
              '<span class="quiz-opt__key">' + 'ABC'[oi] + '</span><span>' + App.esc(o) + '</span></button>';
          }).join('') +
          '<p class="alert alert--info hide" data-exp="' + qi + '"></p>' +
          '</div>';
      }).join('') +
      '<div id="quizResult"></div>' +
      '<p class="tiny muted">案例内容用于科普演示，如遇真实情况请拨打 110 或 96110。</p>' +
      '</div>';

    var dr = App.drawer({ title: '防诈案例', body: body });

    dr.el.addEventListener('click', function (e) {
      if (e.target.closest('#readAll')) {
        App.say(a.title + '。' + a.paras.join(''));
        return;
      }
      var rp = e.target.closest('[data-readp]');
      if (rp) {
        App.say(a.paras[Number(rp.getAttribute('data-readp'))]);
        return;
      }
      var opt = e.target.closest('[data-opt]');
      if (!opt) return;
      var qi = Number(opt.getAttribute('data-q'));
      var oi = Number(opt.getAttribute('data-opt'));
      if (answers[qi] !== -1) return;
      answers[qi] = oi;
      var q = a.quiz[qi];
      var wrap = opt.parentNode;
      var opts = wrap.querySelectorAll('.quiz-opt');
      for (var i = 0; i < opts.length; i++) {
        var idx = Number(opts[i].getAttribute('data-opt'));
        opts[i].setAttribute('aria-pressed', idx === oi ? 'true' : 'false');
        if (idx === q.answer) opts[i].classList.add('is-right');
        else if (idx === oi) opts[i].classList.add('is-wrong');
      }
      var exp = wrap.querySelector('[data-exp]');
      exp.className = 'alert ' + (oi === q.answer ? 'alert--ok' : 'alert--error');
      exp.innerHTML = App.icon(oi === q.answer ? 'check' : 'alert') +
        '<span><strong>' + (oi === q.answer ? '回答正确' : '再想想') + '</strong>：' + App.esc(q.explain) + '</span>';
      exp.classList.remove('hide');

      var correct = 0;
      for (var k = 0; k < 3; k++) if (answers[k] === a.quiz[k].answer) correct++;
      var answered = answers.filter(function (x) { return x !== -1; }).length;
      var res = dr.el.querySelector('#quizResult');
      if (answered === 3) {
        res.innerHTML = '<div class="alert ' + (correct === 3 ? 'alert--ok' : 'alert--warn') + '">' +
          App.icon(correct === 3 ? 'star' : 'alert') +
          '<div><strong>答对 ' + correct + '/3 题</strong><br>' +
          (correct === 3 ? '您已掌握这篇防诈要点，可以去讲给家人听。' : '建议再读一遍上面的案例，重点看标出的正确答案。') +
          '</div></div>';
        if (correct === 3) {
          var log = DB.get('quizLog', []);
          var has = false;
          log.forEach(function (x) { if (x.userId === user.id && x.articleId === a.id) has = true; });
          if (!has) {
            log.push({ id: DB.uid('q'), userId: user.id, articleId: a.id, at: Date.now() });
            DB.safeSet('quizLog', log);
            updateMasterTag();
            App.toast('恭喜，获得「防诈达人」徽章', 'ok');
          }
        }
      } else {
        res.innerHTML = '<p class="tiny muted">已完成 ' + answered + '/3 题。</p>';
      }
    });
  }

  /* ---------------- 举报 ---------------- */
  document.getElementById('reportBtn').addEventListener('click', function () {
    App.modal({
      title: '举报可疑线索',
      body: '<div class="stack">' +
        '<div class="field"><label for="rpType">可疑类型</label>' +
        '<select class="select" id="rpType">' +
        '<option>电信诈骗（冒充公检法）</option>' +
        '<option>保健品虚假宣传</option>' +
        '<option>以房养老 / 投资返利</option>' +
        '<option>交友诈骗</option>' +
        '<option>商家售假或资质问题</option>' +
        '<option>其他</option>' +
        '</select></div>' +
        '<div class="field"><label for="rpDesc">简单描述一下</label>' +
        '<textarea class="textarea" id="rpDesc" maxlength="300" placeholder="例如：有人打电话说我的账户涉嫌洗钱，让我转到安全账户"></textarea></div>' +
        '<div class="alert alert--info">' + App.icon('shield') +
        '<div>如果正在发生转账，请立即挂断并拨打 110。举报信息仅保存在本机（演示）。</div></div>' +
        '<p id="rpErr" class="alert alert--error hide" role="alert"></p>' +
        '</div>',
      actions: [
        { label: '取消' },
        {
          label: '提交举报', kind: 'primary', onClick: function () {
            var type = document.getElementById('rpType').value;
            var desc = document.getElementById('rpDesc').value.trim();
            var err = document.getElementById('rpErr');
            if (desc.length < 5) {
              err.innerHTML = App.icon('alert') + '<span>请用 5 个字以上描述一下情况。</span>';
              err.classList.remove('hide');
              return true;
            }
            var list = DB.get('alerts', []);
            list.unshift({ id: DB.uid('rp'), userId: user.id, type: type, desc: desc, at: Date.now(), status: '待处理' });
            DB.safeSet('alerts', list);
            App.toast('举报已提交，感谢您帮助更多老人远离诈骗', 'ok');
            return false;
          }
        }
      ]
    });
  });

  renderList();
  updateMasterTag();
})();
