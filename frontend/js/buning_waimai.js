/**
 * 外卖频道脚本：神抢手/拼好饭 促销位 + 附近商家 feed（照美团外卖首页）
 * 姓名：卜宁   学号：24001010202   日期：2026-12-08
 */
(function () {
  'use strict';
  var B = window.BUNING;
  B.header('');

  /* 外卖 / 自取 切换 */
  var mode = localStorage.getItem('wm_mode') || 'delivery';
  function walkMinutes(id) { return 3 + (Math.abs(Number(id) || 0) % 6); }
  function applyMode() {
    document.getElementById('wmEta').textContent = mode === 'pickup'
      ? '· 到店自取 · 立减 2 元'
      : '· 约 30 分钟送达';
    Array.prototype.forEach.call(document.querySelectorAll('#wmMode button'), function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-mode') === mode);
    });
    var fast = document.querySelector('.wm-fast');
    if (fast) {
      fast.innerHTML = mode === 'pickup'
        ? '<b>到店自取</b><span>免配送费，到店直接取走</span><a href="javascript:;">看自取商家 ›</a>'
        : '<b>极速送达</b><span>这些商家 15 分钟送达</span><a href="list.html?biz=takeout">马上点 ›</a>';
    }
  }

  /* 配送与距离：与购物车同口径，保证卡片和结算一致 */
  function shopMeta(id) {
    var n = Math.abs(Number(id) || 0);
    return {
      fee: (n % 5 === 0) ? 0 : (2 + (n % 4)),
      min: 20 + (n % 3) * 10,
      km: (0.4 + (n % 7) * 0.35).toFixed(1),
      min2: 18 + (n % 4) * 7
    };
  }

  var PROMO1 = [
    { t: 'CoCo 双倍芋泥奶绿', p: '¥9.9', o: '¥15.9', img: './images/shop-4.jpg', tag: '正在秒杀', sid: 4 },
    { t: '熏肉大饼（含粥）', p: '¥20.7', o: '¥35', img: './images/shop-3.jpg', tag: '免配送费', sid: 3 }
  ];
  var PROMO2 = [
    { t: '挪瓦咖啡 吨吨桶', p: '¥12.4', img: './images/shop-11.jpg', tag: '免配送费', sid: 11 },
    { t: '炸串盖码饭', p: '¥13.4', img: './images/shop-1.jpg', tag: '开业特惠', sid: 1 }
  ];

  function promoHtml(list) {
    return list.map(function (d) {
      return '<a class="wm-promo-item" href="detail.html?id=' + d.sid + '">' +
        '<img src="' + d.img + '" alt="' + d.t + '">' +
        '<div class="wm-promo-info"><h4>' + d.t + '</h4>' +
        '<p class="wm-promo-price">' + d.p + (d.o ? ' <em>' + d.o + '</em>' : '') + '</p>' +
        '<span class="wm-promo-tag">' + d.tag + '</span></div></a>';
    }).join('');
  }
  document.getElementById('wmPromo1').innerHTML = promoHtml(PROMO1);
  document.getElementById('wmPromo2').innerHTML = promoHtml(PROMO2);

  applyMode();
  document.getElementById('wmMode').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-mode]');
    if (!b) return;
    mode = b.getAttribute('data-mode');
    localStorage.setItem('wm_mode', mode);
    applyMode();
    renderShops();
  });

  /* 附近商家：外卖分类 = 美食/火锅/烧烤/甜点饮品 */
  var shopsCache = null;
  function renderShops() {
    if (!shopsCache) return;
    var data = shopsCache;
    var list = data.list || [];
    document.getElementById('wmCount').textContent = '共 ' + data.total + ' 家 · 按销量排序';
    if (!list.length) {
      document.getElementById('wmShops').innerHTML = '<p class="bn-empty">附近暂时没有商家</p>';
      return;
    }
    document.getElementById('wmShops').innerHTML = list.map(function (s) {
      var m = shopMeta(s.id);
      var tags = (s.tags || '').split(',').filter(Boolean).slice(0, 3);
      return '<a class="wm-shop" href="detail.html?id=' + s.id + '">' +
        '<div class="wm-shop-cover"><span class="wm-shop-badge">' + (s.rating >= 4.7 ? '品质优选' : '自取好价') + '</span>' +
        '<img src="' + B.img(s.cover) + '" alt="' + s.title + '"></div>' +
        '<div class="wm-shop-main">' +
        '  <h3 class="wm-shop-title">' + s.title + (s.rating >= 4.8 ? '<span>金牌商家</span>' : '') + '</h3>' +
        '  <div class="wm-shop-meta"><span>月售 ' + s.sales + '+</span>' +
        (mode === 'pickup'
          ? '<span>0 元起送</span><span>到店自取 · 立减 2 元</span><span>' + m.km + 'km · 步行 ' + walkMinutes(s.id) + ' 分钟</span>'
          : '<span>起送 ¥' + m.min + '</span><span>配送' + (m.fee ? '约 ¥' + m.fee : '免配送费') + '</span><span>' + m.km + 'km · 约 ' + m.min2 + ' 分钟</span>') +
        '</div>' +
        '  <div class="wm-shop-tags">' + tags.map(function (t) { return '<em>' + t + '</em>'; }).join('') + '</div>' +
        '  <div class="wm-hot">热销：<b>¥' + Number(s.price).toFixed(1) + '</b> 招牌套餐 等 ' + (3 + (s.id % 5)) + ' 件</div>' +
        '</div></a>';
    }).join('');
  }

  B.api('/api/buning/shop/list?page=1&size=24&categoryIds=1,2,3,4&sort=sales').then(function (data) {
    shopsCache = data;
    renderShops();
  }).catch(function () {
    document.getElementById('wmShops').innerHTML = '<p class="bn-empty">加载失败，刷新试试</p>';
  });
})();
