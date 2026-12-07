/**
 * 全局购物车 + 本地「我的」数据（收藏 / 浏览记录 / 订单 / 优惠券）
 * 姓名：卜宁   学号：24001010202   日期：2026-12-07
 * 功能：规格与数量、跨店分组、优惠券抵扣、结算下单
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

  /* 配送费与起送价（按商家 id 稳定生成，免配送费的店 id%5==0） */
  function shopMeta(sid) {
    var n = Math.abs(Number(sid) || 0);
    var fee = (n % 5 === 0) ? 0 : (2 + (n % 4));
    var min = 20 + (n % 3) * 10;
    return { fee: fee, min: min };
  }

  function shopInfo() {
    var m = location.search.match(/[?&]id=(\d+)/);
    var sid = m ? m[1] : '0';
    var el = document.querySelector('.bn-panel h1, .bn-panel h2, .bn-detail h1, h1');
    var title = el ? el.textContent.trim() : ('商家 ' + sid);
    var cover = document.querySelector('.bn-detail img, .bn-panel img');
    return { id: sid, title: title.slice(0, 40), cover: cover ? cover.getAttribute('src') : '' };
  }

  /* ---------------- 购物车数据 ---------------- */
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
      '      <a href="profile.html" style="margin-left:auto;margin-right:14px;color:#ff6a00;font-size:13px;">我的订单 ›</a>' +
      '      <button id="bnCartClose">×</button></div>' +
      '    <div class="bn-cart-body" id="bnCartBody"></div>' +
      '    <div class="bn-cart-addr">' +
      '      <span>收货地址</span>' +
      '      <input id="bnAddrInput" type="text" placeholder="请填写楼栋-门牌号，例如 7C-318" maxlength="60">' +
      '    </div>' +
      '    <div class="bn-cart-addr">' +
      '      <span>送达时间</span>' +
      '      <select id="bnTimeSel"><option>尽快送达</option><option>12:00-12:30</option><option>18:00-18:30</option><option>19:00-19:30</option></select>' +
      '    </div>' +
      '    <div class="bn-cart-addr">' +
      '      <span>备注</span>' +
      '      <input id="bnRemarkInput" type="text" placeholder="口味、忌口、放门口等（选填）" maxlength="60">' +
      '    </div>' +
      '    <div class="bn-cart-coupon" id="bnCartCouponRow"></div>' +
      '    <div class="bn-cart-foot"><span>合计 <b id="bnCartTotal2">¥0.00</b></span>' +
      '      <button class="bn-btn" id="bnCartSubmit">提交订单</button></div>' +
      '  </div></div>';
    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
  }

  var picked = null; // 当前选中的券

  function coupons() { return read(COUPON_KEY, []); }
  function usable(total) { return coupons().filter(function (c) { return total >= c.limit; }); }

  function fillAddr() {
    var a = document.getElementById('bnAddrInput');
    if (!a) return;
    a.value = localStorage.getItem('bn_address') || '';
    var t = document.getElementById('bnTimeSel');
    if (t) t.value = localStorage.getItem('bn_time') || '尽快送达';
    var r = document.getElementById('bnRemarkInput');
    if (r) r.value = localStorage.getItem('bn_remark') || '';
  }

  function renderCouponRow(total) {
    var row = document.getElementById('bnCartCouponRow');
    if (!row) return;
    var list = usable(total);
    if (!list.length) {
      row.innerHTML = '<span class="bn-coupon-none">优惠券：本单暂无可用（满减券未达门槛）</span>';
      return;
    }
    if (!picked || picked.limit > total) picked = list[0];
    row.innerHTML = '<span>优惠券</span>' +
      '<select id="bnCouponSel">' + list.map(function (c) {
        return '<option value="' + c.id + '"' + (picked && picked.id === c.id ? ' selected' : '') + '>' +
          c.name + '（满 ' + c.limit + ' 减 ' + c.amount + '）</option>';
      }).join('') + '</select>' +
      '<b id="bnCouponCut">-¥' + money(picked.amount) + '</b>';
    var sel = document.getElementById('bnCouponSel');
    if (sel) {
      sel.addEventListener('change', function () {
        var id = Number(this.value);
        picked = list.filter(function (c) { return c.id === id; })[0] || list[0];
        document.getElementById('bnCouponCut').textContent = '-¥' + money(picked.amount);
        showPay(total);
      });
    }
    showPay(total);
  }

  function showPay(goods) {
    var fee = cartFee();
    var cut = picked ? Math.min(picked.amount, goods) : 0;
    var pay = Math.max(0, goods + fee - cut);
    var foot = document.querySelector('#bnCartMask .bn-cart-foot span');
    if (foot) {
      foot.innerHTML = '商品 ¥' + money(goods) +
        (fee ? ' <span class="bn-fee">+ 配送费 ¥' + money(fee) + '</span>' : ' <span class="bn-fee">免配送费</span>') +
        (cut ? ' <span class="bn-cut">- 券 ¥' + money(cut) + '</span>' : '') +
        '　实付 <b id="bnCartTotal2">¥' + money(pay) + '</b>';
    }
  }


  /* 未达起送价时置灰提交按钮，并提示还差多少 */
  function syncSubmitState() {
    var btn = document.getElementById('bnCartSubmit');
    if (!btn) return;
    var bad = belowMin();
    btn.disabled = !!bad;
    btn.style.opacity = bad ? .55 : 1;
    btn.style.cursor = bad ? 'not-allowed' : 'pointer';
    btn.textContent = bad ? ('还差 ¥' + money(bad.min - bad.sub) + ' 起送') : '提交订单';
  }

  function cartFee() {
    var c = cart(), fee = 0;
    Object.keys(c.groups).forEach(function (sid) {
      if (c.groups[sid].items.length) fee += shopMeta(sid).fee;
    });
    return fee;
  }

  /* 返回第一个未达起送价的商家名，全部达标返回 null */
  function belowMin() {
    var c = cart(), bad = null;
    Object.keys(c.groups).forEach(function (sid) {
      var g = c.groups[sid];
      if (!g.items.length) return;
      var sub = g.items.reduce(function (a, it) { return a + it.price * it.qty; }, 0);
      if (!bad && sub < shopMeta(sid).min) bad = { title: g.title, min: shopMeta(sid).min, sub: sub };
    });
    return bad;
  }

  function render() {
    ensureUI();
    var c = cart(), t = totals(c);
    document.getElementById('bnCartCount').textContent = t.count;
    document.getElementById('bnCartTotal').textContent = money(t.total);
    document.getElementById('bnCartShop').textContent = t.count
      ? (t.shops > 1 ? t.shops + ' 家店 · 共 ' + t.count + ' 件' : '共 ' + t.count + ' 件')
      : '还未选购';
    document.getElementById('bnCartBar').classList.toggle('is-empty', t.count === 0);

    var body = document.getElementById('bnCartBody');
    var couponRow = document.getElementById('bnCartCouponRow');
    if (!t.count) {
      body.innerHTML = '<p class="bn-empty">购物车还是空的，去点几个菜吧</p>';
      if (couponRow) couponRow.innerHTML = '<span class="bn-coupon-none">优惠券：暂无可用</span>';
      var f = document.querySelector('#bnCartMask .bn-cart-foot span');
      if (f) f.innerHTML = '合计 <b>¥0.00</b>';
      return;
    }
    body.innerHTML = Object.keys(c.groups).map(function (sid) {
      var g = c.groups[sid];
      var sub = g.items.reduce(function (a, it) { return a + it.price * it.qty; }, 0);
      return '<div class="bn-cart-group">' +
        '<div class="bn-cart-group-head"><b>' + g.title + '</b><span>小计 ¥' + money(sub) + '</span></div>' +
        '<div class="bn-cart-group-meta">配送费 ' + (shopMeta(sid).fee ? '¥' + shopMeta(sid).fee : '免配送费') +
        ' · 起送 ¥' + shopMeta(sid).min +
        (sub < shopMeta(sid).min ? ' <em>（还差 ¥' + money(shopMeta(sid).min - sub) + ' 起送）</em>' : '') + '</div>' +
        g.items.map(function (it) {
          var spec = it.spec ? '<em class="bn-cart-spec">' + it.spec + '</em>' : '';
          return '<div class="bn-cart-item">' +
            '<span class="bn-cart-item-name">' + it.name + spec + '</span>' +
            '<span class="bn-cart-item-price">¥' + it.price + '</span>' +
            '<span class="bn-cart-qty">' +
            '<button data-act="minus" data-sid="' + sid + '" data-name="' + it.name + '" data-spec="' + (it.spec || '') + '">-</button>' +
            '<b>' + it.qty + '</b>' +
            '<button data-act="plus" data-sid="' + sid + '" data-name="' + it.name + '" data-spec="' + (it.spec || '') + '">+</button>' +
            '</span></div>';
        }).join('') + '</div>';
    }).join('');

    picked = null;
    renderCouponRow(t.total);
    syncSubmitState();
  }

  /* opts: {qty, spec} */
  function add(name, price, opts) {
    opts = opts || {};
    var qty = Math.max(1, parseInt(opts.qty, 10) || 1);
    var spec = opts.spec || '';
    var sh = shopInfo();
    if (!sh.id || sh.id === '0') { if (window.B) B.toast('没取到商家信息，刷新页面再试'); return; }
    var c = cart();
    c.groups[sh.id] = c.groups[sh.id] || { title: sh.title, items: [] };
    var hit = c.groups[sh.id].items.filter(function (it) { return it.name === name && (it.spec || '') === spec; })[0];
    if (hit) hit.qty += qty;
    else c.groups[sh.id].items.push({ name: name, price: price, qty: qty, spec: spec });
    write(CART_KEY, c); render();
    if (window.B) B.toast('已加入购物车：' + name + (spec ? '（' + spec + '）' : '') + ' × ' + qty);
  }

  function change(sid, name, spec, delta) {
    var c = cart(), g = c.groups[sid]; if (!g) return;
    g.items.forEach(function (it) {
      if (it.name === name && (it.spec || '') === (spec || '')) it.qty += delta;
    });
    g.items = g.items.filter(function (it) { return it.qty > 0; });
    if (!g.items.length) delete c.groups[sid];
    write(CART_KEY, c); render();
  }

  function open() { ensureUI(); document.getElementById('bnCartMask').classList.add('is-on'); render(); fillAddr(); }
  function close() { document.getElementById('bnCartMask').classList.remove('is-on'); }

  function submit() {
    var c = cart(), t = totals(c);
    if (!t.count) { if (window.B) B.toast('购物车是空的'); return; }
    var bad = belowMin();
    if (bad) {
      if (window.B) B.toast('「' + bad.title + '」还差 ¥' + money(bad.min - bad.sub) + ' 才到起送价 ¥' + bad.min);
      return;
    }
    var addr = (document.getElementById('bnAddrInput') || {}).value || '';
    addr = addr.trim();
    if (!addr) {
      if (window.B) B.toast('请先填写收货地址');
      var el = document.getElementById('bnAddrInput');
      if (el) el.focus();
      return;
    }
    var timeSlot = (document.getElementById('bnTimeSel') || {}).value || '尽快送达';
    var remark = ((document.getElementById('bnRemarkInput') || {}).value || '').trim();
    localStorage.setItem('bn_address', addr);
    localStorage.setItem('bn_time', timeSlot);
    localStorage.setItem('bn_remark', remark);

    var fee = cartFee();
    var cut = picked ? Math.min(picked.amount, t.total) : 0;
    var pay = Math.max(0, t.total + fee - cut);
    var orders = read(ORDER_KEY, []);
    var no = 'BN' + Date.now();
    var shops = Object.keys(c.groups).map(function (sid) {
      var g = c.groups[sid];
      var sub = g.items.reduce(function (a, it) { return a + it.price * it.qty; }, 0);
      return { shopId: Number(sid), shop: g.title, items: g.items.slice(), subtotal: sub };
    });
    orders.unshift({
      no: no, time: new Date().toLocaleString('zh-CN'), goods: t.total, delivery: fee, total: t.total + fee, discount: cut, pay: pay,
      coupon: picked ? (picked.name + ' 满' + picked.limit + '减' + picked.amount) : '',
      status: '待收货', address: addr, timeSlot: timeSlot, remark: remark, shops: shops
    });
    write(ORDER_KEY, orders.slice(0, 50));
    if (picked) write(COUPON_KEY, coupons().filter(function (x) { return x.id !== picked.id; }));
    localStorage.removeItem(CART_KEY);
    picked = null;
    render(); close();

    var box = document.createElement('div');
    box.className = 'bn-cart-mask is-on';
    box.innerHTML = '<div class="bn-cart-panel bn-order-ok">' +
      '<h3>下单成功</h3>' +
      '<p class="bn-order-no">订单号 ' + no + '</p>' +
      '<p class="bn-order-amount">实付 <b>¥' + money(pay) + '</b></p>' +
      '<p class="bn-order-tip">商品 ¥' + money(t.total) + (fee ? ' + 配送费 ¥' + money(fee) : '') + (cut ? ' - 券 ¥' + money(cut) : '') + '</p>' +
      (cut ? '<p class="bn-order-tip">原价 ¥' + money(t.total) + '，优惠券抵扣 ¥' + money(cut) + '</p>' : '') +
      '<p class="bn-order-tip">送达：' + addr + ' · ' + timeSlot + '</p>' +
      (remark ? '<p class="bn-order-tip">备注：' + remark + '</p>' : '') +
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
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#bnCartGo')) { e.preventDefault(); open(); return; }
      if (t.closest('#bnCartBar')) { open(); return; }
      if (t.closest('#bnCartClose')) { close(); return; }
      if (t.id === 'bnCartMask') { close(); return; }
      var act = t.closest('#bnCartBody button[data-act]');
      if (act) {
        change(act.getAttribute('data-sid'), act.getAttribute('data-name'),
               act.getAttribute('data-spec'), act.getAttribute('data-act') === 'plus' ? 1 : -1);
        return;
      }
      if (t.closest('#bnCartSubmit')) { submit(); }
    });
  }

  /* ---------------- 收藏 / 浏览记录 / 卡券 ---------------- */
  function visit(sh) {
    if (!sh || !sh.id || sh.id === '0' || !sh.title) return;
    var list = read(HIS_KEY, []).filter(function (x) { return String(x.id) !== String(sh.id); });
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
    ensureUI(); bind(); seedCoupons(); render();
  });

  window.BN_CART = { add: add, render: render, open: open, shopInfo: shopInfo, coupons: coupons };
  window.BN_MINE = {
    visit: visit, favorites: favorites, isFav: isFav, toggleFav: toggleFav,
    orders: function () { return read(ORDER_KEY, []); },
    setOrders: function (v) { write(ORDER_KEY, v); },
    history: function () { return read(HIS_KEY, []); },
    coupons: function () { return read(COUPON_KEY, []); }
  };
})();
