/**
 * 公共脚本：接口请求、登录态、提示、格式化
 * 姓名：卜宁   学号：24001010202   日期：2026-11-30
 */
(function (window) {
  'use strict';

  // 后端与前端同源，直接走相对路径
  var BUNING_API = '';

  /* ---------- 基础请求 ---------- */
  function bnRequest(path, options) {
    options = options || {};
    var headers = { 'Content-Type': 'application/json' };
    var token = bnToken();
    if (token) headers['Authorization'] = 'Bearer ' + token;

    return fetch(BUNING_API + path, {
      method: options.method || 'GET',
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    })
      .then(function (res) { return res.json(); })
      .then(function (json) {
        if (json.code === 401) {
          bnToast('请先登录');
          setTimeout(function () { location.href = 'login.html?from=' + encodeURIComponent(location.pathname + location.search); }, 700);
          return Promise.reject(json);
        }
        if (json.code !== 0) {
          bnToast(json.message || '请求失败');
          return Promise.reject(json);
        }
        return json.data;
      })
      .catch(function (err) {
        if (err && err.code !== undefined) throw err;
        bnToast('网络异常，请确认后端已启动');
        throw err;
      });
  }

  /* ---------- 登录态 ---------- */
  function bnToken() { return localStorage.getItem('buning_token') || ''; }
  function bnUser() {
    try { return JSON.parse(localStorage.getItem('buning_user') || 'null'); }
    catch (e) { return null; }
  }
  function bnSaveLogin(data) {
    localStorage.setItem('buning_token', data.token);
    localStorage.setItem('buning_user', JSON.stringify(data.user));
  }
  function bnLogout() {
    localStorage.removeItem('buning_token');
    localStorage.removeItem('buning_user');
  }

  /* ---------- 提示 ---------- */
  var toastTimer = null;
  function bnToast(msg) {
    var el = document.querySelector('.bn-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'bn-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 1800);
  }

  /* ---------- 格式化 ---------- */
  function bnPrice(v) { return '￥' + Number(v || 0).toFixed(0); }
  function bnImg(name) { return './images/' + (name || 'shop-1.jpg'); }
  function bnTagList(str) { return (str || '').split(',').filter(Boolean); }
  function bnQuery(name) {
    return new URLSearchParams(location.search).get(name) || '';
  }

  /* ---------- 页头渲染（各页共用，避免重复 HTML） ---------- */
  function bnRenderHeader(keyword) {
    var host = document.querySelector('.bn-header-inner');
    if (!host) return;
    var user = bnUser();
    var right = user
      ? '<a href="profile.html">' + (user.nickname || user.username) + '</a><a href="javascript:;" id="bnLogout">退出</a>'
      : '<a href="profile.html">我的</a><a href="login.html">登录</a><a class="bn-btn" href="register.html">注册</a>';

    host.innerHTML =
      '<a class="bn-logo" href="index.html"><span class="bn-logo-mark">美</span>美团生活</a>' +
      '<span class="bn-city">大连</span>' +
      '<form class="bn-search" id="bnSearchForm" onsubmit="return false;">' +
      '  <input id="bnSearchInput" type="text" placeholder="搜商家、美食、电影…" value="' + (keyword || '') + '">' +
      '  <button id="bnSearchBtn" type="button">搜索</button>' +
      '</form>' +
      '<div class="bn-header-nav">' +
      '  <a href="about.html">帮助</a>' + right +
      '</div>';

    var btn = document.getElementById('bnSearchBtn');
    var input = document.getElementById('bnSearchInput');
    function go() {
      var kw = (input.value || '').trim();
      if (!kw) { bnToast('请输入关键词'); return; }
      location.href = 'search.html?kw=' + encodeURIComponent(kw);
    }
    btn.addEventListener('click', go);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });

    var out = document.getElementById('bnLogout');
    if (out) out.addEventListener('click', function () {
      bnLogout(); bnToast('已退出'); setTimeout(function () { location.reload(); }, 500);
    });
  }

  /* ---------- 返回顶部 ---------- */
  function bnInitTop() {
    var btn = document.createElement('button');
    btn.className = 'bn-top';
    btn.innerHTML = '↑';
    btn.title = '返回顶部';
    document.body.appendChild(btn);
    btn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    window.addEventListener('scroll', function () {
      btn.classList.toggle('is-on', window.scrollY > 400);
    });
  }


/* 优惠券与配送时间：按商家 id 生成不同文案，避免全站同一句（看着像假数据） */
var BN_COUPONS = [
  '满 30 减 8　满 50 减 15',
  '满 20 减 5　满 40 减 10',
  '满 50 减 12　满 80 减 20',
  '满 15 减 3　满 30 减 8',
  '满 25 减 6　满 60 减 18'
];
function bnCoupon(id) { return BN_COUPONS[Math.abs(Number(id) || 0) % BN_COUPONS.length]; }
function bnDeliverTime(id) { return (18 + (Math.abs(Number(id) || 0) % 4) * 7) + ' 分钟'; }
function bnDistance(id) { return (0.4 + (Math.abs(Number(id) || 0) % 7) * 0.35).toFixed(1) + ' km'; }

  window.BUNING = {
    api: bnRequest,
    token: bnToken,
    user: bnUser,
    saveLogin: bnSaveLogin,
    logout: bnLogout,
    toast: bnToast,
    price: bnPrice,
    img: bnImg,
    coupon: bnCoupon,
    deliverTime: bnDeliverTime,
    distance: bnDistance,
    tags: bnTagList,
    q: bnQuery,
    header: bnRenderHeader,
    initTop: bnInitTop
  };
})(window);
