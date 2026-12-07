/**
 * 搜索页脚本：关键词搜索 + 结果内过滤 + 排序 + 搜索历史（localStorage）
 * 姓名：卜宁   学号：24001010202   日期：2026-11-30
 */
(function () {
  'use strict';
  var B = window.BUNING;
  var kw = B.q('kw');
  B.header(kw);

  var state = { kw: kw, filter: '', sort: 'default', page: 1, size: 8 };
  var rawList = [];

  document.getElementById('bnSearchTip').textContent = '关键词：' + (kw || '（空）');

  /* ---------- 搜索历史（localStorage 读写） ---------- */
  var HKEY = 'buning_search_history';
  function readHistory() {
    try { return JSON.parse(localStorage.getItem(HKEY) || '[]'); } catch (e) { return []; }
  }
  function pushHistory(word) {
    if (!word) return;
    var list = readHistory().filter(function (x) { return x !== word; });
    list.unshift(word);
    localStorage.setItem(HKEY, JSON.stringify(list.slice(0, 8)));
    renderHistory();
  }
  function renderHistory() {
    var box = document.getElementById('bnHistory');
    var list = readHistory();
    if (!list.length) { box.innerHTML = '<span style="color:var(--bn-gray);font-size:13px;">暂无历史</span>'; return; }
    box.innerHTML = list.map(function (w) {
      return '<a class="bn-chip" href="search.html?kw=' + encodeURIComponent(w) + '">' + w + '</a>';
    }).join('');
  }
  renderHistory();

  /* ---------- 加载搜索结果 ---------- */
  function load() {
    var box = document.getElementById('bnSearchList');
    box.innerHTML = '<p class="bn-empty">搜索中…</p>';

    B.api('/api/buning/shop/search?kw=' + encodeURIComponent(state.kw) +
          '&page=' + state.page + '&size=' + state.size)
      .then(function (data) {
        rawList = data.list || [];
        if (state.kw) pushHistory(state.kw);
        render(data.total);
        renderPager(data.total, data.page, data.size);
      })
      .catch(function () {
        box.innerHTML = '<p class="bn-empty">搜索失败，请稍后再试</p>';
      });
  }

  /* ---------- 渲染（含本地过滤与排序） ---------- */
  function render(total) {
    var list = rawList.slice();

    if (state.filter) {
      var f = state.filter.toLowerCase();
      list = list.filter(function (s) {
        return (s.title + s.intro + s.tags).toLowerCase().indexOf(f) >= 0;
      });
    }
    if (state.sort === 'price') list.sort(function (a, b) { return a.price - b.price; });
    if (state.sort === 'rating') list.sort(function (a, b) { return b.rating - a.rating; });
    if (state.sort === 'sales') list.sort(function (a, b) { return b.sales - a.sales; });

    var box = document.getElementById('bnSearchList');
    if (!list.length) {
      box.innerHTML = '<p class="bn-empty">没有匹配的商家' +
        (state.filter ? '（过滤词：' + state.filter + '）' : '') + '</p>';
      return;
    }
    box.innerHTML = list.map(function (s) {
      return '<a class="bn-card" href="detail.html?id=' + s.id + '">' +
        '<img class="bn-card-cover" src="' + B.img(s.cover) + '" alt="' + s.title + '">' +
        '<div class="bn-card-body">' +
        '  <div class="bn-card-title">' + s.title + '</div>' +
        '  <div class="bn-card-rate"><b>' + (s.rating || '4.8') + '</b><span>月售 ' + (s.sales || 0) + '</span><span class="bn-card-dist">人均 ' + B.price(s.price) + '</span></div>' +
        '  <div class="bn-card-deliver"><span class="bn-tag-mini">美团专送</span> 免配送费 · ' + B.distance(s.id) + ' · 约 ' + B.deliverTime(s.id) + '</div>' +
        '  <div class="bn-card-coupon"><i>券</i>' + B.coupon(s.id) + '</div>' +
        '</div></a>';
        }).join('');
  }

  /* ---------- 分页 ---------- */
  function renderPager(total, page, size) {
    var pages = Math.max(1, Math.ceil(total / size));
    var box = document.getElementById('bnSearchPager');
    var html = '<button data-p="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>上一页</button>';
    for (var i = 1; i <= pages; i++) {
      html += '<button class="' + (i === page ? 'is-on' : '') + '" data-p="' + i + '">' + i + '</button>';
    }
    html += '<button data-p="' + (page + 1) + '"' + (page >= pages ? ' disabled' : '') + '>下一页</button>';
    box.innerHTML = html;
  }

  document.getElementById('bnSearchPager').addEventListener('click', function (e) {
    var p = e.target.dataset.p;
    if (!p || e.target.disabled) return;
    state.page = Number(p);
    load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---------- 结果内过滤 + 排序 ---------- */
  document.getElementById('bnFilterKw').addEventListener('input', function () {
    state.filter = this.value.trim();
    render();
  });
  document.getElementById('bnSortSel').addEventListener('change', function () {
    state.sort = this.value;
    render();
  });

  if (kw) load();
  else document.getElementById('bnSearchList').innerHTML = '<p class="bn-empty">请输入关键词再搜索</p>';
})();
