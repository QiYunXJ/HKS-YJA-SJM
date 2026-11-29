/* ============ 颐乐时光 · 视频 ============ */
(function () {
  'use strict';

  var user = App.requireLogin();
  if (!user) return;

  App.mountChrome({ title: '颐乐时光', active: 'play' });
  App.mountService();
  document.getElementById('readPlayIcon').innerHTML = App.icon('volume');

  var SRC_OPERA = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
  var SRC_TALK = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4';

  function poster(prompt) {
    return 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=' +
      encodeURIComponent(prompt) + '&image_size=landscape_16_9';
  }

  var VIDEOS = [
    {
      id: 'v1', type: '京剧', title: '京剧《贵妃醉酒》选段', sub: '梅派唱腔 · 李胜素', dur: '08:26', src: SRC_OPERA,
      poster: poster('Chinese Peking opera stage performance, actress in ornate phoenix headdress and red embroidered robe, warm golden stage light, red curtain background, cinematic, photorealistic')
    },
    {
      id: 'v2', type: '越剧', title: '越剧《梁祝·十八相送》', sub: '范派 · 袁派', dur: '06:12', src: SRC_OPERA,
      poster: poster('Chinese Yue opera performance, two performers in elegant blue and pink costumes on a garden stage, soft warm lantern light, cinematic, photorealistic')
    },
    {
      id: 'v3', type: '黄梅戏', title: '黄梅戏《天仙配·夫妻双双把家还》', sub: '严凤英 经典唱段', dur: '04:38', src: SRC_OPERA,
      poster: poster('Chinese Huangmei opera duet on a wooden village stage, rural background, warm afternoon light, cinematic, photorealistic')
    },
    {
      id: 'v4', type: '相声', title: '相声《报菜名》', sub: '马三立 经典段子', dur: '12:05', src: SRC_TALK,
      poster: poster('Two elderly Chinese crosstalk comedians in long gowns standing behind a wooden table on a teahouse stage, warm spotlight, audience silhouettes, cinematic, photorealistic')
    },
    {
      id: 'v5', type: '评书', title: '评书《三国演义》第一回', sub: '单田芳 播讲', dur: '15:20', src: SRC_TALK,
      poster: poster('An elderly Chinese storyteller with a folding fan and wooden clapper sitting at a teahouse table, warm lamp light, nostalgic atmosphere, cinematic, photorealistic')
    },
    {
      id: 'v6', type: '京剧', title: '京剧《空城计》选段', sub: '马派 · 张学津', dur: '07:40', src: SRC_OPERA,
      poster: poster('Chinese Peking opera general character with long beard and feathered helmet standing on a city wall stage set, dramatic warm lighting, cinematic, photorealistic')
    }
  ];

  var state = { type: '全部' };
  var types = ['全部'];
  VIDEOS.forEach(function (v) { if (types.indexOf(v.type) === -1) types.push(v.type); });

  function renderFilters() {
    document.getElementById('typeFilters').innerHTML = types.map(function (t) {
      return '<button class="chip' + (t === state.type ? ' active' : '') + '" data-type="' + App.esc(t) +
        '" aria-pressed="' + (t === state.type ? 'true' : 'false') + '">' + App.esc(t) + '</button>';
    }).join('');
  }

  function renderGrid() {
    var list = VIDEOS.filter(function (v) { return state.type === '全部' || v.type === state.type; });
    document.getElementById('videoGrid').innerHTML = list.map(function (v) {
      return '<article class="video-card">' +
        '<div class="video-thumb">' +
        '<img src="' + v.poster + '" alt="' + App.esc(v.title) + ' 封面" loading="lazy" onerror="App.imgFail(this)">' +
        '<span class="video-type">' + App.esc(v.type) + '</span>' +
        '<button class="video-play" type="button" data-play="' + v.id + '" aria-label="播放 ' + App.esc(v.title) + '">' +
        App.icon('play') + '<span>播放</span></button>' +
        '</div>' +
        '<div class="video-bd">' +
        '<h3>' + App.esc(v.title) + '</h3>' +
        '<p class="video-sub">' + App.esc(v.sub) + '</p>' +
        '<p class="video-meta">' + App.icon('clock') + '<span>' + v.dur + '</span>' +
        '<span class="video-auth">' + App.icon('check') + '正版授权</span></p>' +
        '</div></article>';
    }).join('');
  }

  function play(v) {
    var m = App.modal({
      title: v.title,
      body: '<video id="videoPlayer" controls autoplay playsinline preload="metadata" ' +
        'style="width:100%;border-radius:.8rem;background:#000" src="' + v.src + '" poster="' + v.poster + '"></video>' +
        '<p class="muted tiny mt1">' + App.esc(v.sub) + ' · ' + v.dur + '</p>' +
        '<p class="tiny muted">演示视频片段；若网络无法加载，请检查网络后重试。</p>',
      actions: [{ label: '关闭', kind: 'primary' }],
      onClose: function () {
        var el = document.getElementById('videoPlayer');
        if (el) { try { el.pause(); } catch (e) { } }
      }
    });
    var el = document.getElementById('videoPlayer');
    if (el) el.addEventListener('error', function () {
      App.toast('视频加载失败，请检查网络', 'error');
    });
    void m;
  }

  document.getElementById('typeFilters').addEventListener('click', function (e) {
    var b = e.target.closest('[data-type]');
    if (!b) return;
    state.type = b.getAttribute('data-type');
    renderFilters();
    renderGrid();
  });

  document.getElementById('videoGrid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-play]');
    if (!b) return;
    var v = null;
    VIDEOS.forEach(function (x) { if (x.id === b.getAttribute('data-play')) v = x; });
    if (v) play(v);
  });

  document.getElementById('readPlay').addEventListener('click', function () {
    if (global.speechSynthesis && global.speechSynthesis.speaking) { App.stopSay(); return; }
    App.say('颐乐时光。这里有京剧、越剧、黄梅戏、相声和评书视频，点视频上的播放按钮就能观看。');
  });

  renderFilters();
  renderGrid();
})();
