/**
 * 后台公共脚本：登录校验（未登录/非管理员直接踢回登录页）
 * 姓名：卜宁   学号：24001010202   日期：2026-11-30
 */
(function () {
  'use strict';
  var B = window.BUNING;

  if (!B.token()) {
    location.replace('../login.html?from=' + encodeURIComponent('admin/index.html'));
    return;
  }
  var u = B.user();
  if (!u || u.role !== 'admin') {
    B.toast('该账号不是管理员，正在返回前台');
    setTimeout(function () { location.replace('../index.html'); }, 900);
    return;
  }

  var host = document.getElementById('bnAdminUser');
  if (host) host.textContent = '当前账号：' + (u.nickname || u.username) + '（管理员）';

  var out = document.getElementById('bnAdminLogout');
  if (out) out.addEventListener('click', function () {
    B.logout();
    location.replace('../login.html');
  });
})();
