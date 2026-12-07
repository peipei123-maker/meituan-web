/**
 * 列表页脚本：分类筛选 / 排序 / 关键词过滤 / 分页
 * 姓名：卜宁   学号：24001010202   日期：2026-11-30
 */
(function () {
  'use strict';
  var B = window.BUNING;
  B.header('');

  /* 业务线：入口在首页，映射到若干分类；没有品类的业务（闪购/买药）先给「即将接入」 */
  var BIZ = {
    takeout: { name: '外卖', ids: [1, 2, 3, 4] },
    groupon: { name: '团购', ids: [5, 7, 8] },
    hotel: { name: '酒店旅行', ids: [6] },
    movie: { name: '电影演出', ids: [5] },
    flash: { name: '闪购', ids: [10] },
    drug: { name: '看病买药', ids: [9] }
  };
  var bizKey = B.q('biz') || '';
  var biz = BIZ[bizKey] || null;

  var state = {
    categoryId: bizKey ? 0 : (Number(B.q('categoryId')) || 0),
    sort: 'default',
    kw: '',
    page: 1,
    size: 8
  };

  if (biz) {
    var h = document.querySelector('.bn-sec-head h3, h2');
    if (h) h.textContent = biz.name + '频道';
    document.title = biz.name + '频道 - 美团生活';
  }

  /* ---------- 分类导航条 ---------- */
  B.api('/api/buning/category/list').then(function (list) {
    var nav = document.getElementById('bnCateNav');
    nav.innerHTML = '<a class="bn-cate-item" href="index.html">首页</a>' +
      list.map(function (c) {
        return '<a class="bn-cate-item' + (state.categoryId === c.id ? ' is-active' : '') +
          '" href="list.html?categoryId=' + c.id + '">' +
          '<img src="./images/' + c.icon + '" alt="' + c.name + '">' + c.name + '</a>';
      }).join('');

    var chips = document.getElementById('bnCateChips');
    chips.innerHTML = '<button class="bn-chip' + (state.categoryId === 0 ? ' is-on' : '') +
      '" data-id="0">全部</button>' + list.map(function (c) {
        return '<button class="bn-chip' + (state.categoryId === c.id ? ' is-on' : '') +
          '" data-id="' + c.id + '">' + c.name + '</button>';
      }).join('');
  });

  /* ---------- 交互 ---------- */
  document.getElementById('bnCateChips').addEventListener('click', function (e) {
    var id = e.target.dataset.id;
    if (id === undefined) return;
    state.categoryId = Number(id); state.page = 1;
    markOn(this, e.target); load();
  });

  document.getElementById('bnSortChips').addEventListener('click', function (e) {
    var s = e.target.dataset.sort;
    if (!s) return;
    state.sort = s; state.page = 1;
    markOn(this, e.target); load();
  });

  document.getElementById('bnKw').addEventListener('input', function () {
    state.kw = this.value.trim(); state.page = 1; load();
  });

  function markOn(box, el) {
    Array.prototype.forEach.call(box.children, function (c) { c.classList.remove('is-on'); });
    el.classList.add('is-on');
  }

  /* ---------- 加载数据 ---------- */
  function load() {
    var box = document.getElementById('bnList');
    box.innerHTML = '<p class="bn-empty">加载中…</p>';

    /* 闪购 / 买药：暂时没有品类数据，直接给「即将接入」，不请求接口 */
    if (biz && !biz.ids.length) {
      box.innerHTML = '<div class="bn-empty-block" style="background:#fff;border-radius:14px;">' + biz.name +
        '业务正在接入，敬请期待<br><span style="font-size:13px;color:#aaa;">其余频道已可用：外卖 / 团购 / 酒店旅行 / 电影演出</span></div>';
      document.getElementById('bnTotal').textContent = '';
      document.getElementById('bnPager').innerHTML = '';
      return;
    }

    // 有关键词就调搜索接口，否则调列表接口（两个接口都真实调用）
    var isSearch = !!state.kw;
    var url = isSearch
      ? '/api/buning/shop/search?kw=' + encodeURIComponent(state.kw) + '&page=' + state.page + '&size=' + state.size
      : '/api/buning/shop/list?page=' + state.page + '&size=' + state.size +
        (state.categoryId ? '&categoryId=' + state.categoryId : '') +
        (biz && biz.ids.length ? '&categoryIds=' + biz.ids.join(',') : '') + '&sort=' + state.sort;

    B.api(url).then(function (data) {
      var list = data.list || [];
      document.getElementById('bnTotal').textContent =
        '共 ' + data.total + ' 家' + (isSearch ? '（关键词：' + state.kw + '）' : '');

      if (!list.length) {
        box.innerHTML = (biz && !biz.ids.length)
          ? '<div class="bn-empty-block" style="background:#fff;border-radius:14px;">' + biz.name +
            '业务正在接入，敬请期待<br><span style="font-size:13px;color:#aaa;">其余频道已可用：外卖 / 团购 / 酒店旅行 / 电影演出</span></div>'
          : '<p class="bn-empty">没有符合条件的商家，换个词试试</p>';
        document.getElementById('bnPager').innerHTML = '';
        return;
      }
      box.innerHTML = list.map(function (s) {
        var tags = B.tags(s.tags).slice(0, 2).map(function (t) {
          return '<span class="bn-tag">' + t + '</span>';
        }).join('');
        return '<a class="bn-card" href="detail.html?id=' + s.id + '">' +
        '<img class="bn-card-cover" src="' + B.img(s.cover) + '" alt="' + s.title + '">' +
        '<div class="bn-card-body">' +
        '  <div class="bn-card-title">' + s.title + '</div>' +
        '  <div class="bn-card-rate"><b>' + (s.rating || '4.8') + '</b><span>月售 ' + (s.sales || 0) + '</span><span class="bn-card-dist">人均 ' + B.price(s.price) + '</span></div>' +
        '  <div class="bn-card-deliver"><span class="bn-tag-mini">美团专送</span> 免配送费 · ' + B.distance(s.id) + ' · 约 ' + B.deliverTime(s.id) + '</div>' +
        '  <div class="bn-card-coupon"><i>券</i>' + B.coupon(s.id) + '</div>' +
        '</div></a>';
        }).join('');

      renderPager(data.total, data.page, data.size);
    });
  }

  /* ---------- 分页 ---------- */
  function renderPager(total, page, size) {
    var pages = Math.max(1, Math.ceil(total / size));
    var box = document.getElementById('bnPager');
    var html = '<button data-p="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>上一页</button>';
    for (var i = 1; i <= pages; i++) {
      html += '<button class="' + (i === page ? 'is-on' : '') + '" data-p="' + i + '">' + i + '</button>';
    }
    html += '<button data-p="' + (page + 1) + '"' + (page >= pages ? ' disabled' : '') + '>下一页</button>';
    box.innerHTML = html;
  }

  document.getElementById('bnPager').addEventListener('click', function (e) {
    var p = e.target.dataset.p;
    if (!p || e.target.disabled) return;
    state.page = Math.max(1, Number(p));
    load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  load();
})();
