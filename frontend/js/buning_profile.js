/**
 * 个人中心脚本：加载用户信息 / 收藏列表 / tab 切换 / 退出登录
 * 姓名：卜宁   学号：24001010202   日期：2026-11-30
 */
(function () {
  'use strict';
  var B = window.BUNING;
  B.header('');

  /* ---------- 未登录直接跳登录页（前端拦截） ---------- */
  if (!B.token()) {
    location.href = 'login.html?from=' + encodeURIComponent('profile.html');
    return;
  }

  /* ---------- 基本信息 ---------- */
  B.api('/api/buning/user/info').then(function (u) {
    document.getElementById('bnNick').textContent = u.nickname || u.username;
    document.getElementById('bnAccount').textContent = '@' + u.username;
    document.getElementById('bnIUser').textContent = u.username;
    document.getElementById('bnINick').textContent = u.nickname || '-';
    document.getElementById('bnIPhone').textContent = u.phone || '未填写';
    document.getElementById('bnIRole').textContent = u.role === 'admin' ? '管理员' : '普通用户';
    document.getElementById('bnICreated').textContent = u.createdAt || '-';
    document.getElementById('bnIFav').textContent = u.favCount + ' 家';
  }).catch(function () { /* 401 已在 common 里统一处理 */ });

  /* ---------- 收藏列表 ---------- */
  B.api('/api/buning/favorite/list').then(function (list) {
    var box = document.getElementById('bnFavList');
    if (!list.length) {
      box.innerHTML = '<p class="bn-empty" style="grid-column:1/-1;">还没有收藏，去列表页逛逛</p>';
      return;
    }
    box.innerHTML = list.map(function (f) {
      return '<a class="bn-card" href="detail.html?id=' + f.shopId + '">' +
        '<img class="bn-card-cover" src="' + B.img(f.cover) + '" alt="' + f.title + '">' +
        '<div class="bn-card-body">' +
        '  <div class="bn-card-title">' + f.title + '</div>' +
        '  <div class="bn-card-intro">' + (f.intro || '') + '</div>' +
        '  <div class="bn-card-meta">' +
        '    <span class="bn-star">★ ' + f.rating + '</span>' +
        '    <span class="bn-price">' + B.price(f.price) + '/人</span>' +
        '  </div></div></a>';
    }).join('');
  });

  /* ---------- tab 切换 ---------- */
  var tabs = document.getElementById('bnTabs');
  tabs.addEventListener('click', function (e) {
    var t = e.target.dataset.tab;
    if (!t) return;
    Array.prototype.forEach.call(tabs.children, function (el) { el.classList.remove('is-on'); });
    e.target.classList.add('is-on');
    document.getElementById('bnPaneInfo').style.display = t === 'info' ? '' : 'none';
    document.getElementById('bnPaneFav').style.display = t === 'fav' ? '' : 'none';
    document.getElementById('bnPaneSet').style.display = t === 'set' ? '' : 'none';
  });

  /* ---------- 退出 / 清除 ---------- */
  function out() {
    B.logout();
    B.toast('已退出登录');
    setTimeout(function () { location.href = 'index.html'; }, 600);
  }
  document.getElementById('bnLogoutBtn').addEventListener('click', out);
  document.getElementById('bnClearBtn').addEventListener('click', out);
})();
