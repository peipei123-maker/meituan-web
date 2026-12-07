/**
 * 全局购物车 + 本地「我的」数据（收藏 / 浏览记录 / 订单）
 * 姓名：卜宁   学号：24001010202   日期：2026-12-07
 * 用法：所有页面在 buning_common.js 之后引入，自动注入底部购物车栏，任意页面都能结算。
 */
(function () {
  'use strict';
  var CART_KEY = 'bn_cart', ORDER_KEY = 'bn_orders', FAV_KEY = 'bn_fav', HIS_KEY = 'bn_history', COUPON_KEY = 'bn_coupons';

  function read(key, def) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v === null ? def : v; }
    catch (e) { return def; }
  }
  function write(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
  function money(n) { return (Math.round(n * 100) / 100).toFixed(2); }

  function shopInfo() {
    var m = location.search.match(/[?&]id=(\d+)/);
    var sid = m ? m[1] : '0';
    var el = document.querySelector('.bn-panel h1, .bn-panel h2, .bn-detail h1, h1');
    var title = el ? el.textContent.trim() : ('商家 ' + sid);
    var cover = document.querySelector('.bn-detail img, .bn-panel img');
    return { id: sid, title: title.slice(0, 40), cover: cover ? cover.getAttribute('src') : '' };
  }

  /* ---------------- 购物车 ---------------- */
  function cart() { var c = read(CART_KEY, null); return c && c.groups ? c : { groups: {} }; }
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

  function ensureUI() {
    if (document.getElementById('bnCartBar')) return;
    var wrap = document.createElement('div');
    wrap.innerHTML =
      '<div class="bn-cart-bar is-empty" id="bnCartBar">' +
      '  <div class="bn-cart-info">' +
      '    <span class="bn-cart-icon">🛒<em id="bnCartCount">0</em></span>' +
      '    <span class="bn-cart-total">¥<b id="bnCartTotal">0.00</b></span>' +
      '    <span class="bn-cart-shop" id="bnCartShop">还未选购</span>' +
      '  </div>' +
      '  <button class="bn-btn bn-cart-go" id="bnCartGo">去结算</button>' +
      '</div>' +
      '<div class="bn-cart-mask" id="bnCartMask">' +
      '  <div class="bn-cart-panel">' +
      '    <div class="bn-cart-head"><h3>购物车</h3>' +
      '      <a href="orders.html" style="margin-left:auto;margin-right:14px;color:#ff6a00;font-size:13px;">我的订单 ›</a>' +
      '      <button id="bnCartClose">×</button></div>' +
      '    <div class="bn-cart-body" id="bnCartBody"></div>' +
      '    <div class="bn-cart-foot"><span>合计 <b id="bnCartTotal2">¥0.00</b></span>' +
      '      <button class="bn-btn" id="bnCartSubmit">提交订单</button></div>' +
      '  </div></div>';
    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
    bind();
  }

  function render() {
    ensureUI();
    var c = cart(), t = totals(c);
    document.getElementById('bnCartCount').textContent = t.count;
    document.getElementById('bnCartTotal').textContent = money(t.total);
    document.getElementById('bnCartTotal2').textContent = '¥' + money(t.total);
    document.getElementById('bnCartShop').textContent = t.count
      ? (t.shops > 1 ? t.shops + ' 家店 · 共 ' + t.count + ' 件' : '共 ' + t.count + ' 件')
      : '还未选购';
    document.getElementById('bnCartBar').classList.toggle('is-empty', t.count === 0);

    var body = document.getElementById('bnCartBody');
    if (!t.count) { body.innerHTML = '<p class="bn-empty">购物车还是空的，去点几个菜吧</p>'; return; }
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
    var sh = shopInfo();
    if (!sh.id || sh.id === '0') { if (window.B) B.toast('没取到商家信息，刷新页面再试'); return; }
    var c = cart();
    c.groups[sh.id] = c.groups[sh.id] || { title: sh.title, items: [] };
    var hit = c.groups[sh.id].items.filter(function (it) { return it.name === name; })[0];
    if (hit) hit.qty += 1; else c.groups[sh.id].items.push({ name: name, price: price, qty: 1 });
    write(CART_KEY, c); render();
    if (window.B) B.toast('已加入购物车：' + name);
  }

  function change(sid, name, delta) {
    var c = cart(), g = c.groups[sid]; if (!g) return;
    g.items.forEach(function (it) { if (it.name === name) it.qty += delta; });
    g.items = g.items.filter(function (it) { return it.qty > 0; });
    if (!g.items.length) delete c.groups[sid];
    write(CART_KEY, c); render();
  }

  function open() { ensureUI(); document.getElementById('bnCartMask').classList.add('is-on'); render(); }
  function close() { document.getElementById('bnCartMask').classList.remove('is-on'); }

  function submit() {
    var c = cart(), t = totals(c);
    if (!t.count) { if (window.B) B.toast('购物车是空的'); return; }
    var orders = read(ORDER_KEY, []);
    var no = 'BN' + Date.now();
    var shops = Object.keys(c.groups).map(function (sid) {
      var g = c.groups[sid];
      var sub = g.items.reduce(function (a, it) { return a + it.price * it.qty; }, 0);
      return { shopId: Number(sid), shop: g.title, items: g.items.slice(), subtotal: sub };
    });
    orders.unshift({ no: no, time: new Date().toLocaleString('zh-CN'), total: t.total, status: '待收货', shops: shops });
    write(ORDER_KEY, orders.slice(0, 50));
    localStorage.removeItem(CART_KEY);
    render(); close();

    var box = document.createElement('div');
    box.className = 'bn-cart-mask is-on';
    box.innerHTML = '<div class="bn-cart-panel bn-order-ok">' +
      '<h3>下单成功</h3>' +
      '<p class="bn-order-no">订单号 ' + no + '</p>' +
      '<p class="bn-order-amount">实付 <b>¥' + money(t.total) + '</b></p>' +
      '<p class="bn-order-tip">' + shops.length + ' 家店 · ' + t.count + ' 件商品</p>' +
      '<div style="display:flex;gap:10px;justify-content:center;">' +
      '<button class="bn-btn" id="bnOrderOk">继续逛逛</button>' +
      '<a class="bn-btn bn-btn-ghost" href="profile.html">查看我的订单</a></div></div>';
    document.body.appendChild(box);
    box.querySelector('#bnOrderOk').addEventListener('click', function () { box.remove(); });
  }

  function bind() {
    if (window.__BN_CART_BOUND) return;
    window.__BN_CART_BOUND = true;
    /* 用事件委托绑定在 document 上，避免元素被重绘后监听丢失 */
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#bnCartGo')) { e.preventDefault(); open(); return; }
      var bar = t.closest('#bnCartBar');
      if (bar && !bar.classList.contains('is-empty')) { open(); return; }
      if (bar && bar.classList.contains('is-empty')) { open(); return; }
      if (t.closest('#bnCartClose')) { close(); return; }
      if (t.id === 'bnCartMask') { close(); return; }
      var act = t.closest('#bnCartBody button[data-act]');
      if (act) {
        change(act.getAttribute('data-sid'), act.getAttribute('data-name'),
               act.getAttribute('data-act') === 'plus' ? 1 : -1);
        return;
      }
      if (t.closest('#bnCartSubmit')) { submit(); }
    });
  }

  /* ---------------- 收藏 / 浏览记录 / 卡券 ---------------- */
  function visit(sh) {
    if (!sh || !sh.id || sh.id === '0' || !sh.title) return;
    var list = read(HIS_KEY, []);
    list = list.filter(function (x) { return String(x.id) !== String(sh.id); });
    list.unshift({ id: sh.id, title: sh.title, cover: sh.cover || '', time: new Date().toLocaleString('zh-CN') });
    write(HIS_KEY, list.slice(0, 30));
  }
  function favorites() { return read(FAV_KEY, []); }
  function isFav(id) { return favorites().some(function (x) { return String(x.id) === String(id); }); }
  function toggleFav(sh) {
    if (!sh || !sh.id || sh.id === '0') return false;
    var list = favorites(), hit = -1;
    list.forEach(function (x, i) { if (String(x.id) === String(sh.id)) hit = i; });
    if (hit >= 0) list.splice(hit, 1);
    else list.unshift({ id: sh.id, title: sh.title, cover: sh.cover || '', time: new Date().toLocaleString('zh-CN') });
    write(FAV_KEY, list);
    return hit < 0;
  }
  function seedCoupons() {
    if (localStorage.getItem(COUPON_KEY)) return;
    write(COUPON_KEY, [
      { id: 1, amount: 8, limit: 30, name: '美食通用券', expire: '2026-12-31' },
      { id: 2, amount: 15, limit: 50, name: '火锅专享券', expire: '2026-12-31' },
      { id: 3, amount: 5, limit: 20, name: '新客立减券', expire: '2026-12-31' },
      { id: 4, amount: 20, limit: 80, name: '周末大额券', expire: '2027-01-31' }
    ]);
  }

  document.addEventListener('DOMContentLoaded', function () {
    ensureUI();
    render();
    seedCoupons();
  });

  window.BN_CART = { add: add, render: render, open: open, shopInfo: shopInfo };
  window.BN_MINE = {
    visit: visit, favorites: favorites, isFav: isFav, toggleFav: toggleFav,
    orders: function () { return read(ORDER_KEY, []); },
    setOrders: function (v) { write(ORDER_KEY, v); },
    history: function () { return read(HIS_KEY, []); },
    coupons: function () { return read(COUPON_KEY, []); }
  };
})();
