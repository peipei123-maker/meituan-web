/**
 * 详情页脚本：URL 传参取 id → 调详情接口 → 渲染正文/评论/相关推荐
 * 姓名：卜宁   学号：24001010202   日期：2026-11-30
 */
(function () {
  'use strict';
  var B = window.BUNING;
  B.header('');

  var shopId = Number(B.q('id')) || 0;
  if (!shopId) {
    document.getElementById('bnDetail').innerHTML = '<p class="bn-empty">缺少商家 id，请从列表页进入</p>';
  }

  /* ---------- 分类导航 ---------- */
  B.api('/api/buning/category/list').then(function (list) {
    document.getElementById('bnCateNav').innerHTML = '<a class="bn-cate-item" href="index.html">首页</a>' +
      list.map(function (c) {
        return '<a class="bn-cate-item" href="list.html?categoryId=' + c.id + '">' +
          '<img src="./images/' + c.icon + '" alt="' + c.name + '">' + c.name + '</a>';
      }).join('');
  });

  /* ---------- 详情 ---------- */
  B.api('/api/buning/shop/detail?id=' + shopId).then(function (data) {
    var s = data.shop;
    document.title = s.title + ' · 美团生活';

    var gallery = (s.images || s.cover).split(',').filter(Boolean).slice(0, 3);
    document.getElementById('bnDetail').innerHTML =
      '<h1>' + s.title + '</h1>' +
      '<div class="bn-card-meta" style="font-size:14px;">' +
      '  <span class="bn-star">★ ' + s.rating + '</span>' +
      '  <span>月售 ' + s.sales + '</span>' +
      '  <span class="bn-price">' + B.price(s.price) + '/人</span>' +
      '  <span>营业 ' + s.open_time + '</span>' +
      '</div>' +
      '<div class="bn-detail-tags">' +
      B.tags(s.tags).map(function (t) { return '<span class="bn-tag">' + t + '</span>'; }).join('') +
      '</div>' +
      '<div class="bn-detail-gallery">' +
      gallery.map(function (g) { return '<img src="' + B.img(g) + '" alt="' + s.title + '">'; }).join('') +
      '</div>' +
      '<div class="bn-detail-content"><p>' + (s.content || s.intro || '') + '</p></div>' +
      '<div style="margin-top:18px;display:flex;gap:10px;">' +
      '  <button class="bn-btn" id="bnFavBtn">收藏这家店</button>' +
      '  <a class="bn-btn-ghost" href="list.html?categoryId=' + s.category_id + '">看看同类 →</a>' +
      '</div>';

    document.getElementById('bnInfoList').innerHTML =
      '<li><b>分类</b><span>' + (s.categoryName || '-') + '</span></li>' +
      '<li><b>地址</b><span>' + (s.address || '-') + '</span></li>' +
      '<li><b>电话</b><span>' + (s.phone || '-') + '</span></li>' +
      '<li><b>营业时间</b><span>' + (s.open_time || '-') + '</span></li>' +
      '<li><b>人均</b><span>' + B.price(s.price) + '</span></li>';

    document.getElementById('bnRelated').innerHTML = (data.related || []).map(function (r) {
      return '<a href="detail.html?id=' + r.id + '" style="display:flex;gap:10px;padding:8px 0;border-bottom:1px dashed var(--bn-line);">' +
        '<img src="' + B.img(r.cover) + '" alt="' + r.title + '" style="width:72px;height:56px;object-fit:cover;border-radius:6px;">' +
        '<div><div style="font-size:14px;font-weight:700;">' + r.title + '</div>' +
        '<div style="font-size:12px;color:var(--bn-gray);">★ ' + r.rating + ' · ' + B.price(r.price) + '/人</div></div></a>';
    }).join('') || '<p style="color:var(--bn-gray);font-size:13px;">暂无相关推荐</p>';

    /* 收藏按钮（登录后可用） */
    var favBtn = document.getElementById('bnFavBtn');
    favBtn.addEventListener('click', function () {
      if (!B.token()) {
        B.toast('请先登录');
        setTimeout(function () { location.href = 'login.html?from=' + encodeURIComponent(location.pathname + location.search); }, 700);
        return;
      }
      B.api('/api/buning/favorite/toggle', { method: 'POST', body: { shopId: shopId } })
        .then(function (d) { B.toast(d.favorite ? '已收藏' : '已取消收藏'); });
    });

    renderDishes(data.dishes || []);
    renderComments(data.comments || []);
  }).catch(function () {
    document.getElementById('bnDetail').innerHTML = '<p class="bn-empty">商家不存在或加载失败</p>';
  });

  /* ---------- 点菜 ---------- */
  function renderDishes(list) {
    var box = document.getElementById('bnDishes');
    if (!box) return;
    if (!list.length) { box.innerHTML = '<p class="bn-empty">暂无菜品</p>'; return; }
    box.innerHTML = list.map(function (d, i) {
      return '<div class="bn-dish">' +
        '<img src="' + d.img + '" alt="' + d.name + '">' +
        '<div class="bn-dish-info">' +
        '  <h4>' + d.name + '<em class="bn-dish-tag">' + d.tag + '</em></h4>' +
        '  <p class="bn-dish-sales">月售 ' + d.sales + ' · 好评率 9' + (5 + i % 5) + '%</p>' +
        '  <div class="bn-dish-buy">' +
        '    <span class="bn-dish-price">¥' + d.price + '</span>' +
        '    <button class="bn-btn bn-dish-btn" data-name="' + d.name + '" data-price="' + d.price + '">加入购物车</button>' +
        '  </div>' +
        '</div></div>';
    }).join('');
    box.addEventListener('click', function (e) {
      var btn = e.target.closest('.bn-dish-btn');
      if (!btn) return;
      if (window.BN_SPEC) window.BN_SPEC.open(btn.getAttribute('data-name'), Number(btn.getAttribute('data-price')) || 0, btn);
    });
  }

  /* ---------- 评论 ---------- */
  function renderComments(list) {
    document.getElementById('bnCmtCount').textContent = '共 ' + list.length + ' 条';
    var box = document.getElementById('bnComments');
    if (!list.length) { box.innerHTML = '<p class="bn-empty">还没有评价，来做第一个</p>'; return; }
    box.innerHTML = list.map(function (c) {
      return '<div class="bn-comment">' +
        '<div class="bn-comment-head">' +
        '  <img src="./images/avatar-default.png" alt="头像">' +
        '  <span>' + (c.nickname || '匿名用户') + '</span>' +
        '  <span class="bn-star">★ ' + c.score + '</span>' +
        '  <span class="bn-comment-time">' + (c.created_at || '') + '</span>' +
        '</div>' +
        '<div class="bn-comment-body">' + c.content + '</div></div>';
    }).join('');
  }

  document.getElementById('bnCmtBtn').addEventListener('click', function () {
    var input = document.getElementById('bnCmtInput');
    var text = (input.value || '').trim();
    if (!B.token()) {
      B.toast('请先登录后发表评价');
      setTimeout(function () { location.href = 'login.html'; }, 700);
      return;
    }
    if (!text) { B.toast('请先写点内容'); return; }
    B.api('/api/buning/comment/add', { method: 'POST', body: { shopId: shopId, content: text, score: 5 } })
      .then(function () {
        B.toast('发表成功');
        input.value = '';
        return B.api('/api/buning/comment/list?shopId=' + shopId);
      })
      .then(renderComments);
  });
})();


/* ---------- 点菜 / 评价 标签切换（原来只是两个 h3，点了没反应） ---------- */
document.addEventListener('DOMContentLoaded', function () {
  var tDish = document.getElementById('bnTabDish');
  var tCmt = document.getElementById('bnTabCmt');
  var tip = document.getElementById('bnDishTip');
  if (!tDish || !tCmt) return;
  function go(which) {
    var isDish = which === 'dish';
    tDish.classList.toggle('on', isDish);
    tCmt.classList.toggle('on', !isDish);
    if (tip) {
      var n = document.querySelectorAll('#bnComments .bn-comment').length;
      tip.textContent = isDish ? '招牌菜 · 月售最高' : ('按时间倒序 · 共 ' + n + ' 条评价');
    }
    var target = isDish ? document.getElementById('bnDishes') : document.getElementById('bnComments');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  tDish.addEventListener('click', function () { go('dish'); });
  tCmt.addEventListener('click', function () { go('cmt'); });
});


/* 收藏与浏览记录（写入本地，供「我的」页展示） */
document.addEventListener('DOMContentLoaded', function () {
  if (!window.BN_MINE || !window.BN_CART) return;
  var info = window.BN_CART.shopInfo();
  window.BN_MINE.visit(info);

  document.body.addEventListener('click', function (e) {
    var btn = e.target.closest('#bnFavBtn');
    if (!btn) return;
    var added = window.BN_MINE.toggleFav(window.BN_CART.shopInfo());
    btn.textContent = added ? '已收藏 ✓' : '收藏这家店';
    if (window.B) B.toast(added ? '已加入收藏' : '已取消收藏');
  }, true);

  // 进入页面时按本地收藏状态改按钮文案
  setTimeout(function () {
    var btn = document.getElementById('bnFavBtn');
    if (btn && window.BN_MINE.isFav(window.BN_CART.shopInfo().id)) btn.textContent = '已收藏 ✓';
  }, 800);
});


/* ================= 选规格（数量 + 口味） ================= */
(function () {
  var mask = null, cur = null, qty = 1, choice = {};

  function groupsFor(name) {
    if (/奶茶|茶|咖啡|饮|冰|柠檬|甘露|仙草|冰淇淋|拿铁/.test(name)) {
      return [
        { key: '甜度', opts: ['标准糖', '少糖', '无糖'] },
        { key: '温度', opts: ['冰', '常温', '热'] }
      ];
    }
    if (/辣|烤|串|锅|毛肚|鸭肠|肥牛|虾滑|生蚝|茄子|韭菜/.test(name)) {
      return [
        { key: '辣度', opts: ['不辣', '微辣', '中辣', '特辣'] },
        { key: '忌口', opts: ['不要香菜', '不要葱', '不要蒜', '无要求'] }
      ];
    }
    if (/房|床|套餐|票|券/.test(name)) {
      return [{ key: '规格', opts: ['标准', '升级'] }];
    }
    return [{ key: '份量', opts: ['标准份', '大份'] }, { key: '忌口', opts: ['不要香菜', '不要葱', '不要蒜', '无要求'] }];
  }

  function build() {
    mask = document.createElement('div');
    mask.className = 'bn-spec-mask';
    mask.innerHTML = '<div class="bn-spec-panel">' +
      '<div class="bn-spec-head"><h3 id="bnSpecName">-</h3><button id="bnSpecClose">×</button></div>' +
      '<div class="bn-spec-body" id="bnSpecBody"></div>' +
      '<div class="bn-spec-foot">' +
      '  <span class="bn-spec-price">¥<b id="bnSpecPrice">0</b></span>' +
      '  <span class="bn-qty-box"><button id="bnSpecMinus">-</button><b id="bnSpecQty">1</b><button id="bnSpecPlus">+</button></span>' +
      '  <button class="bn-btn" id="bnSpecAdd">加入购物车</button>' +
      '</div></div>';
    document.body.appendChild(mask);

    mask.addEventListener('click', function (e) {
      if (e.target === mask || e.target.id === 'bnSpecClose') { close(); return; }
      if (e.target.id === 'bnSpecMinus') { qty = Math.max(1, qty - 1); sync(); }
      if (e.target.id === 'bnSpecPlus') { qty = Math.min(99, qty + 1); sync(); }
      var chip = e.target.closest('.bn-spec-chip');
      if (chip) {
        var g = chip.getAttribute('data-group');
        choice[g] = chip.getAttribute('data-val');
        mask.querySelectorAll('.bn-spec-chip[data-group="' + g + '"]').forEach(function (x) {
          x.classList.toggle('is-on', x === chip);
        });
      }
      if (e.target.id === 'bnSpecAdd') {
        var spec = Object.keys(choice).map(function (k) {
          return choice[k] === '无要求' ? '' : choice[k];
        }).filter(Boolean).join(' / ');
        if (window.BN_CART) window.BN_CART.add(cur.name, cur.price, { qty: qty, spec: spec });
        if (cur.btn) { cur.btn.textContent = '已加入 ✓'; setTimeout(function () { cur.btn.textContent = '加入购物车'; }, 900); }
        close();
      }
    });
  }

  function sync() {
    document.getElementById('bnSpecQty').textContent = qty;
    document.getElementById('bnSpecPrice').textContent = (cur.price * qty).toFixed(2);
  }

  function open(name, price, btn) {
    if (!mask) build();
    cur = { name: name, price: price, btn: btn };
    qty = 1; choice = {};
    document.getElementById('bnSpecName').textContent = name;
    var groups = groupsFor(name);
    document.getElementById('bnSpecBody').innerHTML = groups.map(function (g) {
      var first = g.opts[0];
      choice[g.key] = first;
      return '<div class="bn-spec-group"><h4>' + g.key + '</h4><div class="bn-spec-chips">' +
        g.opts.map(function (o, i) {
          return '<button class="bn-spec-chip' + (i === 0 ? ' is-on' : '') + '" data-group="' + g.key + '" data-val="' + o + '">' + o + '</button>';
        }).join('') + '</div></div>';
    }).join('');
    mask.classList.add('is-on');
    sync();
  }
  function close() { if (mask) mask.classList.remove('is-on'); }

  window.BN_SPEC = { open: open };
})();
