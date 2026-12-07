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
      var name = btn.getAttribute('data-name');
      var price = Number(btn.getAttribute('data-price')) || 0;
      if (window.BN_CART) window.BN_CART.add(name, price);
      btn.textContent = '已加入 ✓';
      setTimeout(function () { btn.textContent = '加入购物车'; }, 900);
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


/* ================= 购物车（localStorage，按店铺分组，支持跨店） ================= */
(function () {
  var KEY = 'bn_cart', ORDER_KEY = 'bn_orders';

  function shopInfo() {
    var m = location.search.match(/[?&]id=(\d+)/);
    var sid = m ? m[1] : '0';
    var el = document.querySelector('.bn-panel h1, .bn-panel h2, .bn-detail h1, h1');
    var title = el ? el.textContent.trim() : ('商家 ' + sid);
    return { id: sid, title: title.slice(0, 40) };
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || { groups: {} }; }
    catch (e) { return { groups: {} }; }
  }
  function save(c) { localStorage.setItem(KEY, JSON.stringify(c)); }
  function money(n) { return (Math.round(n * 100) / 100).toFixed(2); }

  function totals(c) {
    var count = 0, sum = 0, shops = 0;
    Object.keys(c.groups).forEach(function (sid) {
      var g = c.groups[sid];
      if (!g.items.length) { delete c.groups[sid]; return; }
      shops++;
      g.items.forEach(function (it) { count += it.qty; sum += it.price * it.qty; });
    });
    return { count: count, total: sum, shops: shops };
  }

  function render() {
    var c = load(), t = totals(c);
    var bar = document.getElementById('bnCartBar');
    if (!bar) return;
    document.getElementById('bnCartCount').textContent = t.count;
    document.getElementById('bnCartTotal').textContent = money(t.total);
    document.getElementById('bnCartTotal2').textContent = '¥' + money(t.total);
    document.getElementById('bnCartShop').textContent = t.count
      ? (t.shops > 1 ? t.shops + ' 家店 · 共 ' + t.count + ' 件' : '共 ' + t.count + ' 件')
      : '还未选购';
    bar.classList.toggle('is-empty', t.count === 0);

    var body = document.getElementById('bnCartBody');
    if (!body) return;
    if (!t.count) { body.innerHTML = '<p class="bn-empty">购物车还是空的，去上面点几个菜吧</p>'; return; }
    body.innerHTML = Object.keys(c.groups).map(function (sid) {
      var g = c.groups[sid];
      var sub = g.items.reduce(function (a, it) { return a + it.price * it.qty; }, 0);
      return '<div class="bn-cart-group">' +
        '<div class="bn-cart-group-head"><b>' + g.title + '</b><span>小计 ¥' + money(sub) + '</span></div>' +
        g.items.map(function (it) {
          return '<div class="bn-cart-item">' +
            '<span class="bn-cart-item-name">' + it.name + '</span>' +
            '<span class="bn-cart-item-price">¥' + it.price + '</span>' +
            '<span class="bn-cart-qty">' +
            '<button data-act="minus" data-sid="' + sid + '" data-name="' + it.name + '">-</button>' +
            '<b>' + it.qty + '</b>' +
            '<button data-act="plus" data-sid="' + sid + '" data-name="' + it.name + '">+</button>' +
            '</span></div>';
        }).join('') + '</div>';
    }).join('');
  }

  function add(name, price) {
    var shop = shopInfo();
    var sid = shop.id;
    var c = load();
    c.groups[sid] = c.groups[sid] || { title: shop.title, items: [] };
    var hit = c.groups[sid].items.filter(function (it) { return it.name === name; })[0];
    if (hit) hit.qty += 1;
    else c.groups[sid].items.push({ name: name, price: price, qty: 1 });
    save(c); render();
    if (window.B) B.toast('已加入购物车：' + name);
  }

  function change(sid, name, delta) {
    var c = load();
    var g = c.groups[sid]; if (!g) return;
    g.items.forEach(function (it) { if (it.name === name) it.qty += delta; });
    g.items = g.items.filter(function (it) { return it.qty > 0; });
    if (!g.items.length) delete c.groups[sid];
    save(c); render();
  }

  function open() { document.getElementById('bnCartMask').classList.add('is-on'); render(); }
  function close() { document.getElementById('bnCartMask').classList.remove('is-on'); }

  function submit() {
    var c = load(), t = totals(c);
    if (!t.count) { if (window.B) B.toast('购物车是空的'); return; }
    var orders = [];
    try { orders = JSON.parse(localStorage.getItem(ORDER_KEY)) || []; } catch (e) { orders = []; }
    var no = 'BN' + Date.now();
    var detail = Object.keys(c.groups).map(function (sid) {
      var g = c.groups[sid];
      var sub = g.items.reduce(function (a, it) { return a + it.price * it.qty; }, 0);
      return { shopId: Number(sid), shop: g.title, items: g.items.slice(), subtotal: sub };
    });
    orders.unshift({ no: no, time: new Date().toLocaleString('zh-CN'), total: t.total, shops: detail });
    localStorage.setItem(ORDER_KEY, JSON.stringify(orders.slice(0, 50)));
    localStorage.removeItem(KEY);
    render(); close();
    var box = document.createElement('div');
    box.className = 'bn-cart-mask is-on';
    box.innerHTML = '<div class="bn-cart-panel bn-order-ok">' +
      '<h3>下单成功</h3>' +
      '<p class="bn-order-no">订单号 ' + no + '</p>' +
      '<p class="bn-order-amount">实付 <b>¥' + money(t.total) + '</b></p>' +
      '<p class="bn-order-tip">' + detail.length + ' 家店 · ' + t.count + ' 件商品，已保存到「我的订单」</p>' +
      '<div style="display:flex;gap:10px;justify-content:center;">' +
      '<button class="bn-btn" id="bnOrderOk">继续逛逛</button>' +
      '<a class="bn-btn" href="orders.html" style="background:#fff;color:#ff6a00;border:1px solid #ffd4b8;">查看我的订单</a></div></div>';
    document.body.appendChild(box);
    box.querySelector('#bnOrderOk').addEventListener('click', function () { box.remove(); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!document.getElementById('bnCartGo')) return;
    document.getElementById('bnCartGo').addEventListener('click', open);
    document.getElementById('bnCartClose').addEventListener('click', close);
    document.getElementById('bnCartMask').addEventListener('click', function (e) {
      if (e.target.id === 'bnCartMask') close();
    });
    document.getElementById('bnCartBody').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-act]');
      if (!b) return;
      change(b.getAttribute('data-sid'), b.getAttribute('data-name'),
             b.getAttribute('data-act') === 'plus' ? 1 : -1);
    });
    document.getElementById('bnCartSubmit').addEventListener('click', submit);
    render();
  });

  window.BN_CART = { add: add, render: render };
})();
