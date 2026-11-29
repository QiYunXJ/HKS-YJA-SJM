/* ============ 数据层 · DB + 演示种子数据 ============ */
(function (global) {
  'use strict';

  var NS = 'yl:';

  var DB = {};

  DB.get = function (key, fallback) {
    try {
      var raw = localStorage.getItem(NS + key);
      if (raw === null || raw === undefined) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  };

  DB.set = function (key, value) {
    localStorage.setItem(NS + key, JSON.stringify(value));
    return value;
  };

  /* 写入失败（配额超限）时抛出可读错误 */
  DB.safeSet = function (key, value) {
    try {
      return DB.set(key, value);
    } catch (e) {
      var err = new Error('存储空间已满，请先删除部分照片或语音留言后再试。');
      err.cause = e;
      throw err;
    }
  };

  DB.remove = function (key) {
    localStorage.removeItem(NS + key);
  };

  DB.uid = function (prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };

  /* 仅用于演示，不是安全哈希 */
  DB.hash = function (pwd) {
    var h = 5381;
    var s = 'yl#' + String(pwd);
    for (var i = 0; i < s.length; i++) {
      h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    }
    return 'h' + h.toString(16);
  };

  /* ---------- 用户 / 会话 ---------- */
  DB.users = function () {
    return DB.get('users', []);
  };

  DB.userById = function (id) {
    var list = DB.users();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  };

  DB.userByPhone = function (phone) {
    var list = DB.users();
    for (var i = 0; i < list.length; i++) if (list[i].phone === phone) return list[i];
    return null;
  };

  DB.session = function () {
    var s = DB.get('session', null);
    if (!s || !s.userId) return null;
    return DB.userById(s.userId);
  };

  DB.login = function (phone, pwd) {
    var u = DB.userByPhone(phone);
    if (!u) return { ok: false, msg: '该手机号还没有注册，请先注册账号。' };
    if (u.pwd !== DB.hash(pwd)) return { ok: false, msg: '密码不正确，请重新输入。' };
    DB.set('session', { userId: u.id, at: Date.now() });
    return { ok: true, user: u };
  };

  DB.register = function (name, phone, pwd) {
    if (DB.userByPhone(phone)) return { ok: false, msg: '该手机号已经注册，请直接登录。' };
    var u = {
      id: DB.uid('u'),
      name: name,
      phone: phone,
      pwd: DB.hash(pwd),
      age: '',
      tag: '老人',
      avatar: '',
      createdAt: Date.now()
    };
    var list = DB.users();
    list.push(u);
    DB.set('users', list);
    DB.set('session', { userId: u.id, at: Date.now() });
    return { ok: true, user: u };
  };

  DB.logout = function () {
    DB.remove('session');
  };

  /* ---------- 家庭 ---------- */
  DB.myFamily = function (userId) {
    var list = DB.get('families', []);
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      for (var j = 0; j < f.members.length; j++) if (f.members[j].userId === userId) return f;
    }
    return null;
  };

  DB.familyById = function (id) {
    var list = DB.get('families', []);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  };

  DB.saveFamily = function (fam) {
    var list = DB.get('families', []);
    var found = false;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === fam.id) { list[i] = fam; found = true; }
    }
    if (!found) list.push(fam);
    DB.safeSet('families', list);
  };

  /* ---------- 医疗 ---------- */
  DB.hospitals = function () {
    return DB.get('hospitals', []);
  };

  DB.hospitalById = function (id) {
    var list = DB.hospitals();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  };

  /* ---------- 通用列表读写 ---------- */
  ['voice', 'album', 'appointments', 'posts', 'dms', 'dmLog', 'cart', 'orders', 'alerts', 'quizLog', 'securityLogs', 'medReminders', 'medLog', 'checkins', 'careAlerts', 'tickets', 'plays'].forEach(function (k) {
    DB['get_' + k] = function () { return DB.get(k, []); };
    DB['set_' + k] = function (v) { return DB.safeSet(k, v); };
  });

  /* ---------- 图片压缩 ---------- */
  DB.compressImage = function (file, maxW, quality) {
    maxW = maxW || 1000;
    quality = quality || 0.68;
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) { reject(new Error('请选择图片文件')); return; }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('图片读取失败，请重试')); };
      reader.onload = function () {
        var im = new Image();
        im.onerror = function () { reject(new Error('图片格式不受支持')); };
        im.onload = function () {
          var w = im.width, h = im.height;
          if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
          var cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          var ctx = cv.getContext('2d');
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(im, 0, 0, w, h);
          resolve(cv.toDataURL('image/jpeg', quality));
        };
        im.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  };

  /* ---------- 图片地址 ---------- */
  function img(prompt, size) {
    return 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=' +
      encodeURIComponent(prompt) + '&image_size=' + (size || 'landscape_4_3');
  }
  DB.img = img;

  /* =========================================================
     种子数据（仅在对应键不存在时写入，不覆盖用户数据）
     ========================================================= */
  function seedKey(key, value) {
    if (localStorage.getItem(NS + key) === null) {
      try { localStorage.setItem(NS + key, JSON.stringify(value)); } catch (e) { /* 忽略 */ }
    }
  }

  var now = Date.now();
  var MIN = 60 * 1000;
  var HOUR = 60 * MIN;
  var DAY = 24 * HOUR;

  function seedUsers() {
    var users = [
      { id: 'u1', name: '张桂芬', phone: '13800000000', pwd: DB.hash('123456'), age: 68, tag: '老人',
        avatar: img('warm portrait of a smiling chinese grandmother about 68 years old, soft natural light, headshot', 'square') },
      { id: 'u2', name: '李强', phone: '13800000001', pwd: DB.hash('123456'), age: 45, tag: '晚辈',
        avatar: img('portrait of a friendly chinese man about 45 years old, casual shirt, headshot', 'square') },
      { id: 'u3', name: '李婷', phone: '13800000002', pwd: DB.hash('123456'), age: 22, tag: '晚辈',
        avatar: img('portrait of a cheerful chinese young woman about 22 years old, headshot', 'square') }
    ];
    seedKey('users', users);
  }

  function seedFamily() {
    seedKey('families', [{
      id: 'fam1',
      name: '张家小屋',
      code: '518518',
      ownerId: 'u1',
      createdAt: now - 120 * DAY,
      members: [
        { userId: 'u1', role: '家长', tag: '老人', joinedAt: now - 120 * DAY },
        { userId: 'u2', role: '成员', tag: '晚辈', joinedAt: now - 118 * DAY },
        { userId: 'u3', role: '成员', tag: '晚辈', joinedAt: now - 60 * DAY }
      ]
    }]);
  }

  function seedVoice() {
    seedKey('voice', [
      { id: 'v1', familyId: 'fam1', from: 'u2', durationSec: 12, audio: null, createdAt: now - 3 * HOUR,
        text: '妈，今天降温了，出门记得穿厚外套。我下班了给您打电话。', readBy: ['u1'] },
      { id: 'v2', familyId: 'fam1', from: 'u3', durationSec: 8, audio: null, createdAt: now - 26 * HOUR,
        text: '奶奶，这周末我回家，陪您去公园散步好不好？', readBy: [] }
    ]);
  }

  function seedAlbum() {
    seedKey('album', [
      { id: 'a1', familyId: 'fam1', uploaderId: 'u3', createdAt: now - 2 * DAY, caption: '去年中秋全家团圆饭',
        image: img('warm family dinner table with chinese dishes, elderly grandmother smiling, cozy home interior', 'landscape_4_3') },
      { id: 'a2', familyId: 'fam1', uploaderId: 'u2', createdAt: now - 9 * DAY, caption: '陪妈妈在颐和园散步',
        image: img('elderly chinese woman walking in a sunny park with her son, autumn trees, candid photo', 'landscape_4_3') },
      { id: 'a3', familyId: 'fam1', uploaderId: 'u1', createdAt: now - 20 * DAY, caption: '阳台的月季开了',
        image: img('pink roses blooming on a balcony with morning sunlight, close up, cozy', 'landscape_4_3') }
    ]);
  }

  function seedHospitals() {
    var DEPTS = [
      { name: '老年综合门诊', desc: '针对多病共存、多重用药的老年人，提供综合评估、用药整理与慢病管理建议。', price: 50 },
      { name: '记忆门诊（认知障碍）', desc: '筛查记忆力减退与阿尔茨海默病，提供认知训练、家属照护指导与随访。', price: 80 },
      { name: '康复医学科', desc: '中风后遗症、关节置换术后、平衡能力下降的康复训练与辅具适配。', price: 60 },
      { name: '骨质疏松门诊', desc: '骨密度检测、跌倒风险评估、补钙与抗骨松治疗方案。', price: 50 },
      { name: '老年心血管门诊', desc: '高血压、冠心病、心律失常的长期随访与用药调整。', price: 50 },
      { name: '中医老年调理门诊', desc: '中药调理、针灸推拿，改善睡眠、食欲与关节疼痛。', price: 40 }
    ];
    var DOC_NAMES = ['王建华', '李秀云', '张卫国', '刘文静', '陈志远', '赵慧敏', '孙立新', '周雅琴', '吴国强', '郑晓东'];
    var TITLES = ['主任医师', '副主任医师'];

    var raw = [
      ['h1', '北京协和医院', '北京', '北京市东城区帅府园1号', '010-60000001', 2.4],
      ['h2', '北京大学第一医院', '北京', '北京市西城区西什库大街8号', '010-60000002', 4.1],
      ['h3', '北京朝阳医院', '北京', '北京市朝阳区工人体育场南路8号', '010-60000003', 6.8],
      ['h4', '北京老年医院', '北京', '北京市海淀区温泉镇显龙山路118号', '010-60000004', 12.5],
      ['h5', '复旦大学附属华山医院', '上海', '上海市静安区乌鲁木齐中路12号', '021-60000005', 3.2],
      ['h6', '上海市第六人民医院', '上海', '上海市徐汇区宜山路600号', '021-60000006', 7.6],
      ['h7', '上海交通大学医学院附属瑞金医院', '上海', '上海市黄浦区瑞金二路197号', '021-60000007', 5.4],
      ['h8', '广东省人民医院', '广州', '广州市越秀区中山二路106号', '020-60000008', 3.9],
      ['h9', '广州市第一人民医院', '广州', '广州市越秀区盘福路1号', '020-60000009', 8.2]
    ];

    var list = raw.map(function (r, i) {
      var id = r[0], name = r[1], city = r[2], addr = r[3], phone = r[4], km = r[5];
      var idx = [0, (i % 5) + 1, ((i + 2) % 5) + 1];
      var depts = idx.map(function (di, j) {
        var d = DEPTS[di];
        var deptId = id + '_d' + j;
        return {
          id: deptId,
          name: d.name,
          desc: d.desc,
          price: d.price,
          doctors: [0, 1].map(function (k) {
            return {
              id: deptId + '_doc' + k,
              name: DOC_NAMES[(i * 3 + j * 2 + k) % DOC_NAMES.length],
              title: TITLES[k]
            };
          })
        };
      });
      return {
        id: id,
        name: name,
        city: city,
        level: '三级甲等',
        address: addr,
        phone: phone,
        distanceKm: km,
        photo: img('exterior of a modern public hospital building in ' + (city === '北京' ? 'Beijing' : city === '上海' ? 'Shanghai' : 'Guangzhou') + ', daytime, clean architecture, wide angle', 'landscape_4_3'),
        depts: depts,
        accessible: {
          ramp: true, elevator: true, wheelchair: true, volunteer: i !== 8, restroom: true,
          route: [
            { text: '地铁站 B 口有直达地面的无障碍电梯，出站后沿人行道直行约 200 米。' },
            { text: '医院正门设 1.5 米宽无障碍坡道，坡度缓，轮椅和助行器均可通行，入口处有扶手。' },
            { text: '一层导医台可免费借用轮椅（押金免收），并有志愿者提供陪诊服务。' },
            { text: '乘 3 号无障碍电梯直达 3 层老年科，电梯内有低位按钮和语音报层。' },
            { text: '3 层候诊区设有爱心座椅与无障碍卫生间，护士站可协助取号。' }
          ]
        }
      };
    });
    seedKey('hospitals', list);
  }

  function seedPosts() {
    var posts = [
      {
        id: 'p1', title: '退休后练了三年楷书，给大家看看我的作业', tag: '书法', author: '王守信', authorAge: 72, likes: 128,
        cover: img('chinese calligraphy practice on rice paper with brush and ink stone, warm window light', 'landscape_4_3'),
        createdAt: now - 5 * HOUR,
        content: '我 69 岁那年第一次拿起毛笔，手抖得连横都写不直。后来每天早饭后写半小时，先描红，再临帖，一写就是三年。\n\n现在写得最好的是一幅《陋室铭》，社区书画展还给我挂上了墙。老伴说我这是老来学艺，我觉得只要开始，什么时候都不晚。\n\n给想学书法的老朋友们三个建议：一是别怕写得丑，二是每天固定时间写，三是找个伴一起写，互相看作业才有意思。',
        comments: [
          { id: 'c1', from: '陈美华', text: '写得真精神！我也想去社区学书法了。', at: now - 4 * HOUR },
          { id: 'c2', from: '赵德海', text: '王老师，笔是狼毫还是羊毫？', at: now - 2 * HOUR }
        ]
      },
      {
        id: 'p2', title: '每天早上公园打太极，膝盖不疼了', tag: '太极', author: '陈美华', authorAge: 66, likes: 96,
        cover: img('elderly chinese people practicing tai chi in a green park in the morning, soft sunlight', 'landscape_4_3'),
        createdAt: now - 1 * DAY,
        content: '三年前膝盖上下楼都疼，医生说别爬楼梯、别爬山。后来跟着公园里的老师傅学二十四式太极拳，一天二十分钟，慢慢来。\n\n坚持半年后，蹲下起身没那么费劲了，晚上睡觉腿也不抽筋。关键是动作一定要慢，膝盖不要超过脚尖。\n\n我们每天早上六点半在公园东门集合，欢迎附近的老朋友一起来，免费的，就是图个热闹。',
        comments: [
          { id: 'c3', from: '刘凤兰', text: '明早我也去，膝盖正不舒服呢。', at: now - 20 * HOUR }
        ]
      },
      {
        id: 'p3', title: '我们社区舞蹈队招新啦，欢迎老姐妹加入', tag: '广场舞', author: '刘凤兰', authorAge: 63, likes: 64,
        cover: img('happy elderly chinese women dancing in a community square in the evening, warm lights', 'landscape_4_3'),
        createdAt: now - 2 * DAY,
        content: '每周二、四、六晚上七点，社区文化广场，我们跳一个小时。不要求基础，只要愿意动起来就行。\n\n队里年龄最大的 78 岁，跳的是简单的健身操和民族舞。音响、扇子、服装都是大家凑的，不收费。\n\n想来的直接到广场找穿红马甲的我，或者在评论区留言，我私信告诉您具体位置。',
        comments: [
          { id: 'c4', from: '张桂芬', text: '我家就在旁边，周二晚上去看看！', at: now - 30 * HOUR },
          { id: 'c5', from: '周桂英', text: '有适合膝盖不好的动作吗？', at: now - 26 * HOUR }
        ]
      },
      {
        id: 'p4', title: '阳台月季开花了，分享我的养护小窍门', tag: '养花', author: '赵德海', authorAge: 70, likes: 152,
        cover: img('pink and red roses blooming in pots on a sunny balcony, lush green leaves', 'landscape_4_3'),
        createdAt: now - 3 * DAY,
        content: '我养月季八年了，最大的心得是：别勤快。\n\n一是浇水见干见湿，土面发白再浇透，别天天浇；二是花后及时剪掉残花，从花下第二片叶子处剪；三是每月一次薄肥，宁少勿多。\n\n北阳台光照不够的，可以选微型月季，搬个小凳子每天转一转花盆，让四面都晒到太阳。',
        comments: [
          { id: 'c6', from: '王守信', text: '学习了，我的月季总是黄叶。', at: now - 2 * DAY }
        ]
      },
      {
        id: 'p5', title: '别信"每天一万步"，医生说这样走更护膝', tag: '养生', author: '孙医生', authorAge: 55, likes: 210,
        cover: img('elderly couple walking on a tree lined path in a park, comfortable shoes, healthy lifestyle', 'landscape_4_3'),
        createdAt: now - 4 * DAY,
        content: '门诊里很多老人因为"每天一万步"把膝盖走出了问题。步数不是越多越好。\n\n对 65 岁以上人群，建议每天 4000 到 6000 步，分两三次走，每次 20 分钟，走到微微出汗、还能说话的程度就可以。\n\n走之前热身五分钟，穿有缓冲的鞋，尽量走塑胶跑道或土路，少走水泥地。膝盖已有疼痛的，先看医生再定运动量。\n\n顺便提醒：网上卖的"七天降血糖神药"都是假的，慢病请按医嘱服药。',
        comments: [
          { id: 'c7', from: '陈美华', text: '原来走多了也不好，谢谢孙医生。', at: now - 3 * DAY }
        ]
      },
      {
        id: 'p6', title: '一道软烂好嚼的红烧狮子头，牙口不好也能吃', tag: '美食', author: '周桂英', authorAge: 69, likes: 88,
        cover: img('chinese braised pork meatballs in a clay pot with greens, home style dish, warm light', 'landscape_4_3'),
        createdAt: now - 5 * DAY,
        content: '做法很简单：三分肥七分瘦的肉馅，加葱姜水、一个鸡蛋、少量淀粉，顺着一个方向搅上劲。\n\n手上蘸水，团成大丸子，下锅两面煎定型，再加开水没过一半，放生抽、几粒冰糖，小火炖四十分钟。\n\n最后放几棵青菜，收汁即可。肉丸软到用勺子就能切开，配米饭特别香。盐要少放，高血压的老朋友尤其注意。',
        comments: [
          { id: 'c8', from: '刘凤兰', text: '周末就做，看着就香。', at: now - 4 * DAY }
        ]
      }
    ];
    seedKey('posts', posts);
  }

  function seedShop() {
    seedKey('merchants', [
      { id: 'm1', name: '安行康复器械专营店', since: '2021 年', license: '京市监企 2021-3390', deviceFiling: '京械备 2023-0451',
        foodPermit: '', verifiedAt: '2026-09-12', desc: '主营拐杖、轮椅、助行器，提供免费上门调试。' },
      { id: 'm2', name: '康乐适老家居', since: '2020 年', license: '京市监企 2020-1188', deviceFiling: '',
        foodPermit: '', verifiedAt: '2026-08-30', desc: '床边扶手、防滑地垫、感应夜灯等居家适老化改造。' },
      { id: 'm3', name: '禾谷营养食品', since: '2019 年', license: '京市监企 2019-0088', deviceFiling: '',
        foodPermit: '京食许 2019-10021', verifiedAt: '2026-10-02', desc: '中老年奶粉、无糖冲饮，全部提供检测报告。' },
      { id: 'm4', name: '银龄文娱用品', since: '2022 年', license: '京市监企 2022-7712', deviceFiling: '',
        foodPermit: '', verifiedAt: '2026-07-19', desc: '大字扑克、放大镜、便携音响，专为老年人设计。' },
      { id: 'm5', name: '同仁堂健康生活馆', since: '2018 年', license: '京市监企 2018-0066', deviceFiling: '京械备 2021-0233',
        foodPermit: '京食许 2018-20033', verifiedAt: '2026-10-15', desc: '养生茶饮与健康食品，资质齐全、可查可验。' }
    ]);

    seedKey('products', [
      { id: 'g1', name: '四脚拐杖（高度可调）', price: 129, cat: '助行器械', sellerId: 'm1', hot: true,
        image: img('aluminum four leg walking cane for elderly, product photo on white background', 'square'),
        desc: '铝合金材质，四脚更稳，高度 76-96cm 可调，防滑橡胶脚垫。' },
      { id: 'g2', name: '轻便折叠轮椅', price: 899, cat: '助行器械', sellerId: 'm1', hot: true,
        image: img('lightweight folding wheelchair, product photo on clean white background', 'square'),
        desc: '净重 11.5kg，一秒折叠可放后备箱，带手刹与安全带。' },
      { id: 'g3', name: '浴室防滑洗澡椅', price: 259, cat: '助行器械', sellerId: 'm1',
        image: img('shower chair with backrest for elderly, bathroom safety product photo', 'square'),
        desc: '加宽坐面、带靠背与扶手，四脚防滑吸盘，承重 150kg。' },
      { id: 'g4', name: '床边起身扶手', price: 189, cat: '适老家居', sellerId: 'm2',
        image: img('bed rail support handle for elderly, bedroom safety product, white background', 'square'),
        desc: '免打孔安装，承重 120kg，帮助起身与翻身，适配多数床型。' },
      { id: 'g5', name: '卫生间防滑地垫', price: 69, cat: '适老家居', sellerId: 'm2',
        image: img('non slip bathroom mat, textured surface, product photo on white background', 'square'),
        desc: '背面强力吸盘，正面防滑纹理，可机洗，80×50cm。' },
      { id: 'g6', name: '大字键老人手机', price: 299, cat: '适老家居', sellerId: 'm2', hot: true,
        image: img('senior mobile phone with large buttons and big screen, product photo white background', 'square'),
        desc: '超大按键与字体，语音报号，一键 SOS，超长待机。' },
      { id: 'g7', name: '高钙中老年奶粉', price: 168, cat: '营养食品', sellerId: 'm3',
        image: img('milk powder tin for middle aged and elderly, product photo on white background', 'square'),
        desc: '每 100g 含钙 1200mg，添加维生素 D，无蔗糖配方。' },
      { id: 'g8', name: '无糖黑芝麻糊', price: 49, cat: '营养食品', sellerId: 'm3',
        image: img('black sesame paste powder package, chinese health food product photo', 'square'),
        desc: '低温烘焙研磨，冲调即食，适合控糖人群加餐。' },
      { id: 'g9', name: '大字版扑克牌', price: 25, cat: '文娱用品', sellerId: 'm4',
        image: img('large print playing cards for elderly, product photo on white background', 'square'),
        desc: '数字与花色放大 60%，纸质加厚，手感顺滑不割手。' },
      { id: 'g10', name: '高倍手持放大镜', price: 39, cat: '文娱用品', sellerId: 'm4',
        image: img('handheld magnifying glass with large lens and light, product photo white background', 'square'),
        desc: '3 倍主镜 + 12 倍小镜，带 LED 补光，看药品说明书很轻松。' },
      { id: 'g11', name: '广场舞便携音响', price: 259, cat: '文娱用品', sellerId: 'm4',
        image: img('portable bluetooth speaker for square dancing, product photo white background', 'square'),
        desc: '大音量、按键清晰，支持 U 盘与话筒，续航 8 小时。' },
      { id: 'g12', name: '养生茶饮礼盒', price: 128, cat: '营养食品', sellerId: 'm5',
        image: img('chinese herbal tea gift box, elegant packaging, product photo', 'square'),
        desc: '菊花枸杞决明子组合，独立小包装，可查检测报告。' }
    ]);

    /* 命中黑名单的示例商品：不会展示，仅用于解释屏蔽原因 */
    seedKey('blockedProducts', [
      { id: 'b1', name: '七天降血糖神药', reason: '宣称"根治糖尿病"，属于虚假保健食品宣传' },
      { id: 'b2', name: '包治百病理疗仪', reason: '宣称治疗多种疾病，无医疗器械注册证' },
      { id: 'b3', name: '以房养老高返利项目', reason: '涉嫌非法集资与养老诈骗' }
    ]);
  }

  function seedArticles() {
    seedKey('articles', [
      {
        id: 's1', title: '冒充公检法：说你"涉嫌洗钱"的电话，一律挂断', tag: '高发',
        cover: img('police officer phone call warning concept illustration, professional, blue tones', 'landscape_4_3'),
        paras: [
          '骗子会冒充公安、检察院或法院工作人员，说您的银行卡涉嫌洗钱、被他人冒用，要求您把钱转到所谓的"安全账户"接受审查。',
          '请记住：公检法机关不会通过电话、微信办案，不会让您转账到任何账户，也从来没有"安全账户"这个东西。',
          '接到这类电话，先挂断，再拨 96110 或到附近派出所当面核实。不要按对方要求"保密"，更不要独自去银行转账。',
          '和家人约定一个暗号：遇到大额转账，先打电话给子女确认一次。'
        ],
        quiz: [
          { q: '接到自称公安局的电话，说你的账户涉嫌洗钱，正确做法是？', opts: ['按对方要求把钱转到安全账户', '挂断电话，拨 96110 核实', '加对方微信配合调查'], answer: 1, explain: '公检法不会电话办案，挂断后通过 96110 或派出所核实。' },
          { q: '公检法机关会不会通过电话要求你转账？', opts: ['会', '不会', '视金额大小'], answer: 1, explain: '任何要求转账到"安全账户"的，都是诈骗。' },
          { q: '"安全账户"是什么？', opts: ['官方的资金托管账户', '银行的专用账户', '不存在，是诈骗话术'], answer: 2, explain: '我国没有所谓"安全账户"，听到这三个字就应当警惕。' }
        ]
      },
      {
        id: 's2', title: '保健品套路：免费鸡蛋、免费体检，后面都是高价推销', tag: '高发',
        cover: img('health supplement sales pitch to elderly people in a community room, cautionary, warm light', 'landscape_4_3'),
        paras: [
          '免费领鸡蛋、免费听讲座、免费体检，是保健品销售最常见的引流手段。人被请进会场后，销售人员会用"专家"身份反复强调身体问题。',
          '他们常把普通食品说成"神药"，宣称能根治高血压、糖尿病，甚至抗癌。这些话术没有任何科学依据。',
          '我国法律禁止保健食品宣称疾病预防、治疗功能。凡是说"包治百病""根治""无副作用"的，基本可以判定为虚假宣传。',
          '大额购买前先和子女商量，保留发票和宣传单。发现被骗，拨打 12315 或 110。'
        ],
        quiz: [
          { q: '保健食品可以宣称治疗癌症吗？', opts: ['可以', '不可以', '价格高就可以'], answer: 1, explain: '法律明确禁止保健食品宣称疾病预防、治疗功能。' },
          { q: '遇到"免费领鸡蛋"的健康讲座，应该？', opts: ['多去多领，不吃亏', '提高警惕，不轻易购买', '带更多老朋友一起去'], answer: 1, explain: '免费是引流手段，最终目的往往是高价推销。' },
          { q: '买到虚假宣传的保健品，最该保留什么？', opts: ['发票和宣传材料', '什么都不用留', '只留外包装'], answer: 0, explain: '发票与宣传材料是维权和报案的关键证据。' }
        ]
      },
      {
        id: 's3', title: '以房养老骗局：签了字，房子可能就没了', tag: '重大',
        cover: img('elderly couple signing documents at a table, cautionary tone, paperwork closeup', 'landscape_4_3'),
        paras: [
          '"以房养老"骗局通常让老人把房产抵押给所谓理财公司，承诺每月发放高额养老金，还说"房子还是您住"。',
          '结果房子被过户或被拍卖，钱被卷走，老人最后房财两空。这类案件金额往往高达数百万。',
          '正规的以房养老业务由持牌金融机构办理，合同必须本人到银行网点签署，不会有人上门催着签字。',
          '涉及房产、大额资金的文件，签字前务必让子女或律师一起看一遍，任何"今天不签就没了"的说法都是危险信号。'
        ],
        quiz: [
          { q: '陌生人上门让你签房产抵押合同，说"每月给你高额养老金"，应该？', opts: ['马上签，机会难得', '拒绝，并告知子女', '先签了再告诉家人'], answer: 1, explain: '房产类合同必须谨慎，正规机构不会上门催签。' },
          { q: '正规以房养老业务应在哪里签约？', opts: ['持牌金融机构网点', '老人家里', '茶馆或酒店会议室'], answer: 0, explain: '正规业务需本人到持牌金融机构网点办理。' },
          { q: '以下哪个是危险信号？', opts: ['合同允许带回家看', '"今天不签就作废"', '工作人员出示执业证件'], answer: 1, explain: '制造紧迫感是常见骗术。' }
        ]
      },
      {
        id: 's4', title: '黄昏恋诈骗：先谈感情，后要钱', tag: '高发',
        cover: img('elderly person looking at smartphone with thoughtful expression, soft window light', 'landscape_4_3'),
        paras: [
          '骗子在婚恋网站或社区里扮演"贴心老伴"，每天嘘寒问暖，很快建立感情依赖。',
          '取得信任后，以投资、生病、买礼物、路费等理由要钱，甚至诱导参与"稳赚不赔"的项目。',
          '真正想和你过日子的人，不会在还没见过面时就反复向你借钱，也不会阻止你和子女商量。',
          '大额转账前，先和子女、老友说一说。发现可疑，可在平台举报，并保留聊天记录。'
        ],
        quiz: [
          { q: '网恋对象没见过面就向你借 5 万元，应该？', opts: ['马上转，感情要紧', '拒绝并提高警惕', '先转一半表示诚意'], answer: 1, explain: '未见面即借钱，是典型的情感诈骗信号。' },
          { q: '对方说"别告诉你子女"，这通常意味着？', opts: ['体贴你', '可能有问题，更需要告知家人', '正常现象'], answer: 1, explain: '阻止你与家人沟通，是骗子隔离受害人的常用手段。' },
          { q: '遇到可疑交友账号，应该？', opts: ['拉黑并举报', '继续聊看看', '把身份证照片发过去'], answer: 0, explain: '及时举报可帮助平台拦截，也保护他人。' }
        ]
      },
      {
        id: 's5', title: '免费旅游、低价团：购物返点才是真实目的', tag: '提醒',
        cover: img('tour bus and elderly tourists at a shopping stop, cautionary tone', 'landscape_4_3'),
        paras: [
          '"免费旅游""99 元三日游"常以购物返点盈利，把老人拉到保健品店、玉器店、蚕丝被工厂强制消费。',
          '报名前确认旅行社资质，签订正式旅游合同，看清是否写明"无强制购物"。',
          '旅途中不买高价保健品、不办会员卡、不交"保证金"。导游威胁不购物就不发车时，可直接报警。',
          '遇到强制消费，保留录音录像与购物小票，拨打 12345 或 12315 投诉。'
        ],
        quiz: [
          { q: '"免费旅游"最常见的赚钱方式是？', opts: ['政府补贴', '强制购物返点', '广告收入'], answer: 1, explain: '低价团主要靠购物返点盈利。' },
          { q: '报名旅游团前应该？', opts: ['确认资质并签正式合同', '直接微信转账给导游', '什么都不问就出发'], answer: 0, explain: '正规合同与资质是维权基础。' },
          { q: '导游威胁"不购物就不发车"，应该？', opts: ['忍气吞声购物', '保留证据并报警/投诉', '和导游吵架'], answer: 1, explain: '强制消费违法，保留证据后投诉或报警。' }
        ]
      },
      {
        id: 's6', title: 'AI 换脸换声：视频里的"子女"也可能是假的', tag: '新型',
        cover: img('smartphone video call with a face, digital manipulation concept, cautionary, blue tones', 'landscape_4_3'),
        paras: [
          '骗子用 AI 合成子女的声音甚至视频，打电话说"我出事了急需用钱"，语气急切，还会催你不要挂断。',
          '声音可以合成，画面也可以造假。凡是涉及转账，一定要用其他方式回拨确认。',
          '和家人约定只有彼此知道的暗语，比如"小时候家里那只狗叫什么"。合成的声音答不上来。',
          '接到可疑视频通话，先挂断，直接用手机里存好的号码打回去，或打给其他家人核实。'
        ],
        quiz: [
          { q: '视频里"子女"哭着要你立刻转钱，应该？', opts: ['立刻转账', '挂断后用存好的号码回拨核实', '按对方要求不告诉任何人'], answer: 1, explain: 'AI 可伪造画面与声音，必须另行核实。' },
          { q: '和家人约定暗语的作用是？', opts: ['好玩', '用于核验身份，合成音答不上来', '方便聊天'], answer: 1, explain: '只有真实家人才知道的暗语，可以识破合成声音。' },
          { q: '下列哪个做法最安全？', opts: ['按对方给的账号转账', '使用自己保存的联系方式回拨', '加对方新微信确认'], answer: 1, explain: '使用自己保存的号码，避免被引导到骗子渠道。' }
        ]
      }
    ]);
  }

  function seedDms() {
    seedKey('dms', [
      {
        id: 'dm1',
        peerName: '夕阳红大姐',
        peerAvatar: img('elderly woman avatar illustration, soft watercolor style, square', 'square'),
        peer: { realName: false, days: 0, city: '异地登录' },
        unread: 1,
        messages: [
          { id: 'm1', from: 'peer', text: '老姐姐，看你发的照片真有气质。我这边有个稳赚不赔的养老项目，想跟你聊聊。', at: now - 40 * MIN, status: 'ok' }
        ]
      },
      {
        id: 'dm2',
        peerName: '老同事 · 老赵',
        peerAvatar: img('elderly chinese man avatar illustration, warm watercolor style, square', 'square'),
        peer: { realName: true, days: 320, city: '同城' },
        unread: 0,
        messages: [
          { id: 'm2', from: 'peer', text: '老张，明天上午社区有书画展，一起去看看？', at: now - 2 * DAY, status: 'ok' },
          { id: 'm3', from: 'me', text: '好啊，九点老地方见。', at: now - 2 * DAY + 20 * MIN, status: 'ok' }
        ]
      }
    ]);
  }

  function seedCare() {
    seedKey('medReminders', [
      { id: 'm1', userId: 'u1', drug: '阿司匹林肠溶片', dosage: '100mg', times: '08:00', range: '长期', notes: '早餐后服用' },
      { id: 'm2', userId: 'u1', drug: '苯磺酸氨氯地平片', dosage: '5mg', times: '08:00,20:00', range: '长期', notes: '降压药，每日两次' },
      { id: 'm3', userId: 'u1', drug: '碳酸钙D3片', dosage: '600mg', times: '12:00', range: '长期', notes: '午餐后' }
    ]);
    seedKey('medLog', [{ id: 'ml1', userId: 'u1', date: new Date().toDateString(), drug: '阿司匹林肠溶片', dosage: '100mg', time: '08:00', status: 'TAKEN', confirmedAt: '08:05' }]);
    seedKey('checkins', [{ id: 'ck1', userId: 'u1', at: now - 3 * HOUR, note: '主动报平安' }]);
    seedKey('careAlerts', [{
      id: 'ca1', userId: 'u1', type: 'MISSED_MEDICATION', level: 'WARN',
      title: '降压药漏服提醒', content: '苯磺酸氨氯地平片 5mg（08:00）超过 30 分钟未确认。非诊断，建议就医。',
      status: 'OPEN', createdAt: now - 2 * HOUR, lastActive: now - 3 * HOUR, actions: []
    }]);
    seedKey('tickets', [{
      id: 't1', no: 'T20260512002', userId: 'u1', title: '不会使用视频通话', category: '设备使用',
      source: '本人提交', status: 'PROCESSING', content: '想和孙子视频，但找不到入口',
      phone: '13800000000', createdAt: now - 2 * DAY, remark: '客服已电话指导'
    }]);
    seedKey('watch', { u1: { threshold: 24, silentStart: '22:30', silentEnd: '07:00', enabled: true } });
    seedKey('lastActive', { u1: now - 3 * HOUR });
  }

  DB.seed = function () {
    try {
      seedUsers();
      seedFamily();
      seedVoice();
      seedAlbum();
      seedHospitals();
      seedPosts();
      seedShop();
      seedArticles();
      seedDms();
      seedCare();
      seedKey('orders', []);
      seedKey('cart', []);
      seedKey('appointments', []);
      seedKey('alerts', []);
      seedKey('dmLog', []);
      seedKey('quizLog', []);
      seedKey('securityLogs', []);
      seedKey('seeded', 'v1');
    } catch (e) {
      // 演示环境：种子写入失败不阻断页面
      if (window.console) console.warn('种子数据写入失败', e);
    }
  };

  global.DB = DB;
})(window);
