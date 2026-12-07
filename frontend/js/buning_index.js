/**
 * 首页脚本：分类导航 / 轮播 / 热门推荐 / canvas 粒子 / AI 推荐
 * 姓名：卜宁   学号：24001010202   日期：2026-11-30
 */
(function () {
  'use strict';
  var B = window.BUNING;
  B.header('');
  B.initTop();

  /* ---------- 1. 分类导航条 + 九宫格 ---------- */
  B.api('/api/buning/category/list').then(function (list) {
    var nav = document.getElementById('bnCateNav');
    nav.innerHTML = list.map(function (c) {
      return '<a class="bn-cate-item" href="list.html?categoryId=' + c.id + '">' +
        '<img src="./images/' + c.icon + '" alt="' + c.name + '">' + c.name + '</a>';
    }).join('');

    var grid = document.getElementById('bnCateGrid');
    grid.innerHTML = list.map(function (c) {
      return '<a href="list.html?categoryId=' + c.id + '">' +
        '<img src="./images/' + c.icon + '" alt="' + c.name + '">' +
        '<em>' + c.name + '</em><i>' + c.shopCount + ' 家</i></a>';
    }).join('');

    var total = list.reduce(function (s, c) { return s + c.shopCount; }, 0);
    document.getElementById('bnShopCount').textContent = total;
  });

  /* ---------- 2. 轮播（自动播放 + 点击指示点） ---------- */
  var bannerIndex = 0, bannerTimer = null, bannerCount = 0;
  B.api('/api/buning/banner/list').then(function (list) {
    bannerCount = list.length;
    var view = document.getElementById('bnBannerView');
    var dots = document.getElementById('bnBannerDots');

    list.forEach(function (b, i) {
      var div = document.createElement('a');
      div.className = 'bn-banner-slide' + (i === 0 ? ' is-on' : '');
      div.href = b.link;
      div.innerHTML = '<img src="./images/' + b.image + '" alt="' + b.title + '">' +
        '<div class="bn-banner-text"><h2>' + b.title + '</h2><p>' + b.sub + '</p></div>';
      view.insertBefore(div, dots);
    });

    /* 右侧两个促销小图（取轮播第 2、3 张） */
    var side = document.getElementById('bnBannerSide');
    if (side && list.length > 1) {
      side.innerHTML = list.slice(1, 3).map(function (b) {
        return '<a href="' + b.link + '"><img src="./images/' + b.image + '" alt="' + b.title + '">' +
          '<div class="bn-side-text"><h3>' + b.title + '</h3><p>' + b.sub + '</p></div></a>';
      }).join('');
    }

    dots.innerHTML = list.map(function (_, i) {
      return '<button class="bn-dot' + (i === 0 ? ' is-on' : '') + '" data-i="' + i + '"></button>';
    }).join('');

    function show(i) {
      bannerIndex = (i + bannerCount) % bannerCount;
      document.querySelectorAll('.bn-banner-slide').forEach(function (el, k) {
        el.classList.toggle('is-on', k === bannerIndex);
      });
      document.querySelectorAll('.bn-dot').forEach(function (el, k) {
        el.classList.toggle('is-on', k === bannerIndex);
      });
    }
    dots.addEventListener('click', function (e) {
      var i = e.target.dataset.i;
      if (i === undefined) return;
      show(Number(i));
      restart();
    });
    function restart() {
      clearInterval(bannerTimer);
      bannerTimer = setInterval(function () { show(bannerIndex + 1); }, 4000);
    }
    restart();
  });

  /* ---------- 3. 热门推荐 ---------- */
  B.api('/api/buning/shop/list?page=1&size=8&sort=sales').then(function (data) {
    var box = document.getElementById('bnHotCards');
    if (!data.list.length) { box.innerHTML = '<p class="bn-empty">暂无商家</p>'; return; }
    box.innerHTML = data.list.map(function (s) {
      return '<a class="bn-card" href="detail.html?id=' + s.id + '">' +
        '<img class="bn-card-cover" src="' + B.img(s.cover) + '" alt="' + s.title + '">' +
        '<div class="bn-card-body">' +
        '  <div class="bn-card-title">' + s.title + '</div>' +
        '  <div class="bn-card-rate"><b>' + (s.rating || '4.8') + '</b><span>月售 ' + (s.sales || 0) + '</span><span class="bn-card-dist">人均 ' + B.price(s.price) + '</span></div>' +
        '  <div class="bn-card-deliver"><span class="bn-tag-mini">美团专送</span> 免配送费 · ' + B.distance(s.id) + ' · 约 ' + B.deliverTime(s.id) + '</div>' +
        '  <div class="bn-card-coupon"><i>券</i>' + B.coupon(s.id) + '</div>' +
        '</div></a>';
    }).join('');
  });

  /* ---------- 4. canvas 粒子（首页动效，共 3 处动画之一） ---------- */
  (function particles() {
    var cv = document.getElementById('bnParticles');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    var dots = [], W = 0, H = 0;

    function resize() {
      var r = cv.parentNode.getBoundingClientRect();
      W = cv.width = r.width; H = cv.height = r.height;
    }
    function build() {
      dots = [];
      var n = Math.round(W / 26);
      for (var i = 0; i < n; i++) {
        dots.push({
          x: Math.random() * W, y: Math.random() * H,
          r: 1 + Math.random() * 2.2,
          vx: (Math.random() - .5) * .35,
          vy: (Math.random() - .5) * .35,
          a: .25 + Math.random() * .45
        });
      }
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        d.x += d.vx; d.y += d.vy;
        if (d.x < 0 || d.x > W) d.vx *= -1;
        if (d.y < 0 || d.y > H) d.vy *= -1;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,' + d.a + ')';
        ctx.fill();
      }
      requestAnimationFrame(draw);
    }
    resize(); build(); draw();
    window.addEventListener('resize', function () { resize(); build(); });
  })();

  /* ---------- 5. AI 推荐（调用后端 LLM 接口） ---------- */
  var aiBtn = document.getElementById('bnAiBtn');
  aiBtn.addEventListener('click', function () {
    var kw = (document.getElementById('bnAiInput').value || '').trim();
    if (!kw) { B.toast('先说说你的需求'); return; }
    var ans = document.getElementById('bnAiAnswer');
    ans.textContent = '正在为你挑选…';
    B.api('/api/buning/ai/chat', { method: 'POST', body: { message: kw } })
      .then(function (d) { ans.textContent = d.answer; })
      .catch(function () { ans.textContent = '推荐服务暂时不可用'; });
  });
})();
