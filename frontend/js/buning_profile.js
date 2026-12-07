/**
 * 我的：订单 / 待收货 / 待评价 / 退款售后 / 红包卡券 / 收藏 / 浏览记录
 * 姓名：卜宁   学号：24001010202   日期：2026-12-07
 * 数据来源：localStorage（BN_MINE），登录信息走 /api/buning/user/info
 */
(function () {
  'use strict';
  var B = window.BUNING || {};
  if (B.header) B.header('');
  var M = window.BN_MINE;

  var PANES = {
    orders: { title: '我的订单', tip: '全部订单按时间倒序' },
    pending: { title: '待收货', tip: '已下单，等待商家配送' },
    review: { title: '待评价', tip: '收货后可以评价，评价完变已完成' },
    refund: { title: '退款/售后', tip: '对订单有疑问可以申请退款' },
    coupons: { title: '红包卡券', tip: '结算时可用（演示数据）' },
    fav: { title: '我的收藏', tip: '在商家详情页点「收藏这家店」' },
    history: { title: '浏览记录', tip: '最近看过的商家' }
  };
  var current = 'orders';

  function money(n) { return (Math.round(n * 100) / 100).toFixed(2); }
  function esc(s) { return String(s == null ? '' : s).replace(/</g, '&lt;'); }
  function orders() { return M.orders() || []; }
  function saveOrders(v) { M.setOrders(v); }

  function statusText(o) {
    if (o.status === '已完成') return '<span class="bn-status gray">已完成</span>';
    if (o.status === '退款中') return '<span class="bn-status">退款处理中</span>';
    if (o.status === '待评价') return '<span class="bn-status">待评价</span>';
    return '<span class="bn-status">待收货</span>';
  }

  function orderCard(o, acts) {
    var shops = (o.shops || []).map(function (g) {
      return '<div class="bn-order-shop"><h4>' + esc(g.shop) + '</h4>' +
        g.items.map(function (it) {
          return '<div class="bn-order-line"><span>' + esc(it.name) + ' × ' + it.qty + '</span><span>¥' + money(it.price * it.qty) + '</span></div>';
        }).join('') + '</div>';
    }).join('');
    return '<div class="bn-order-card" data-no="' + o.no + '">' +
      '<div class="bn-order-card-head"><b>订单号 ' + o.no + statusText(o) + '</b><span>' + esc(o.time) + '</span></div>' +
      (o.address ? '<div class="bn-order-line" style="color:#888;"><span>送达：' + esc(o.address) + (o.timeSlot ? ' · ' + esc(o.timeSlot) : '') + '</span>' +
        (o.remark ? '<span>备注：' + esc(o.remark) + '</span>' : '') + '</div>' : '') +
      shops +
      '<div class="bn-order-foot"><span class="sum">实付 <b>¥' + money(o.total) + '</b></span>' +
      '<span>' + (acts || '') + '</span></div></div>';
  }

  function renderOrders(filter) {
    var list = orders().filter(function (o) { return !filter || o.status === filter; });
    if (!list.length) return empty('还没有这类订单，去 <a href="list.html">点个菜</a> 吧');
    return list.map(function (o) {
      var acts = '';
      if (o.status === '待收货') {
        acts = '<button class="bn-mini-btn solid" data-act="receive" data-no="' + o.no + '">确认收货</button>';
      } else if (o.status === '待评价') {
        acts = '<button class="bn-mini-btn solid" data-act="review" data-no="' + o.no + '">去评价</button>';
      } else if (o.status === '已完成') {
        acts = '<button class="bn-mini-btn" data-act="again" data-no="' + o.no + '">再来一单</button>';
      }
      if (o.status !== '退款中' && o.status !== '已完成') {
        acts += ' <button class="bn-mini-btn" data-act="refund" data-no="' + o.no + '">申请退款</button>';
      }
      return orderCard(o, acts);
    }).join('');
  }

  function renderCoupons() {
    var list = M.coupons() || [];
    if (!list.length) return empty('暂无可用红包');
    return list.map(function (c) {
      return '<div class="bn-coupon"><div class="amt">¥' + c.amount + '<small> 起用</small></div>' +
        '<div class="info"><b>' + esc(c.name) + '</b><span>满 ' + c.limit + ' 元可用 · 有效期至 ' + esc(c.expire) + '</span></div>' +
        '<button class="use" data-act="usecoupon" data-limit="' + c.limit + '">去使用</button></div>';
    }).join('');
  }

  function renderFav() {
    var list = M.favorites() || [];
    if (!list.length) return empty('还没有收藏，去 <a href="list.html">逛逛商家</a>');
    return '<div class="bn-mini-grid">' + list.map(function (f) {
      return '<a class="bn-mini-item" href="detail.html?id=' + f.id + '">' +
        '<img src="' + (f.cover || './images/shop-1.jpg') + '" alt="">' +
        '<div><b>' + esc(f.title) + '</b><span>' + esc(f.time) + '</span></div></a>';
    }).join('') + '</div>';
  }

  function renderHistory() {
    var list = M.history() || [];
    if (!list.length) return empty('还没有浏览记录，去 <a href="list.html">看看商家</a>');
    return '<div class="bn-mini-grid">' + list.map(function (f) {
      return '<a class="bn-mini-item" href="detail.html?id=' + f.id + '">' +
        '<img src="' + (f.cover || './images/shop-1.jpg') + '" alt="">' +
        '<div><b>' + esc(f.title) + '</b><span>' + esc(f.time) + '</span></div></a>';
    }).join('') + '</div>';
  }

  function empty(txt) { return '<div class="bn-empty-block">' + txt + '</div>'; }

  function counts() {
    var o = orders();
    return {
      all: o.length,
      pending: o.filter(function (x) { return x.status === '待收货'; }).length,
      review: o.filter(function (x) { return x.status === '待评价'; }).length,
      refund: o.filter(function (x) { return x.status === '退款中'; }).length,
      coupons: (M.coupons() || []).length,
      fav: (M.favorites() || []).length,
      history: (M.history() || []).length
    };
  }

  function refreshBadges() {
    var c = counts();
    document.getElementById('cOrders').textContent = c.all;
    document.getElementById('cPending').textContent = c.pending;
    document.getElementById('cReview').textContent = c.review;
    document.getElementById('cRefund').textContent = c.refund;
    document.getElementById('cCoupons').textContent = c.coupons;
    document.getElementById('cFav').textContent = c.fav;
    document.getElementById('cHistory').textContent = c.history;
  }

  function render() {
    var p = PANES[current];
    document.getElementById('bnPaneTitle').textContent = p.title;
    document.getElementById('bnPaneTip').textContent = p.tip;
    var body = document.getElementById('bnPaneBody');
    if (current === 'orders') body.innerHTML = renderOrders('');
    else if (current === 'pending') body.innerHTML = renderOrders('待收货');
    else if (current === 'review') body.innerHTML = renderOrders('待评价');
    else if (current === 'refund') body.innerHTML = renderOrders('退款中');
    else if (current === 'coupons') body.innerHTML = renderCoupons();
    else if (current === 'fav') body.innerHTML = renderFav();
    else if (current === 'history') body.innerHTML = renderHistory();
    refreshBadges();
  }

  document.getElementById('bnMineNav').addEventListener('click', function (e) {
    var a = e.target.closest('a[data-pane]');
    if (!a) return;
    current = a.getAttribute('data-pane');
    Array.prototype.forEach.call(document.querySelectorAll('#bnMineNav a'), function (x) {
      x.classList.toggle('is-on', x === a);
    });
    render();
  });

  document.getElementById('bnPaneBody').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]');
    if (!b) return;
    var act = b.getAttribute('data-act'), no = b.getAttribute('data-no');
    var list = orders();
    var idx = list.map(function (o) { return o.no; }).indexOf(no);

    if (act === 'receive' && idx >= 0) {
      list[idx].status = '待评价';
      saveOrders(list); render();
      if (B.toast) B.toast('已确认收货，去评价一下吧');
    } else if (act === 'review' && idx >= 0) {
      var txt = prompt('给这单打个分吧（1~5 星）：', '5');
      if (txt === null) return;
      var star = Math.min(5, Math.max(1, parseInt(txt, 10) || 5));
      list[idx].status = '已完成';
      list[idx].review = { star: star, time: new Date().toLocaleString('zh-CN') };
      saveOrders(list); render();
      if (B.toast) B.toast('评价成功，感谢反馈');
    } else if (act === 'refund' && idx >= 0) {
      if (!confirm('确定要对订单 ' + no + ' 申请退款吗？')) return;
      list[idx].status = '退款中';
      saveOrders(list); render();
      if (B.toast) B.toast('已提交退款申请，商家会在 24 小时内处理');
    } else if (act === 'again' && idx >= 0) {
      var o = list[idx];
      o.shops.forEach(function (g) {
        g.items.forEach(function (it) { window.BN_CART.add(it.name, it.price); });
      });
      if (B.toast) B.toast('已把商品重新加入购物车');
    } else if (act === 'usecoupon') {
      location.href = 'list.html';
    }
  });

  (function loadUser() {
    var token = (B.token && B.token()) || localStorage.getItem('buning_token');
    if (!token) {
      document.getElementById('bnNick').textContent = '未登录';
      document.getElementById('bnAccount').textContent = '登录后可同步收藏与订单';
      document.getElementById('bnLoginState').textContent = '游客模式（本地数据仍可用）';
      return;
    }
    document.getElementById('bnLoginState').textContent = '已登录';
    if (!B.api) return;
    B.api('/api/buning/user/info').then(function (u) {
      document.getElementById('bnNick').textContent = u.nickname || u.username;
      document.getElementById('bnAccount').textContent = '@' + u.username;
    }).catch(function () {});
  })();

  document.getElementById('bnLogoutBtn').addEventListener('click', function () {
    if (B.logout) { B.logout(); return; }
    localStorage.removeItem('buning_token');
    location.href = 'index.html';
  });

  render();
})();
