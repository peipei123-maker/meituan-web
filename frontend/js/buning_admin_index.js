/**
 * 仪表盘脚本：拉统计接口 → 画卡片 / 柱状图 / 折线图 / Top5 表格
 * 姓名：卜宁   学号：24001010202   日期：2026-11-30
 */
(function () {
  'use strict';
  var B = window.BUNING;

  B.api('/api/admin/buning/stat/overview').then(function (d) {
    /* ---------- 统计卡片 ---------- */
    var cards = [
      { label: '商家总数', value: d.cards.shop, unit: '家' },
      { label: '分类数', value: d.cards.category, unit: '个' },
      { label: '用户数', value: d.cards.user, unit: '人' },
      { label: '评价数', value: d.cards.comment, unit: '条' }
    ];
    document.getElementById('bnStatRow').innerHTML = cards.map(function (c) {
      return '<div class="bn-stat"><h4>' + c.label + '</h4><strong>' +
        c.value + '</strong><em>' + c.unit + '</em></div>';
    }).join('');

    /* ---------- 柱状图：各分类商家数 ---------- */
    var c1 = echarts.init(document.getElementById('bnChartCate'));
    c1.setOption({
      grid: { left: 40, right: 16, top: 20, bottom: 40 },
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: d.byCategory.map(function (x) { return x.name; }),
               axisLabel: { interval: 0, fontSize: 11 } },
      yAxis: { type: 'value' },
      series: [{
        type: 'bar', barWidth: 26,
        data: d.byCategory.map(function (x) { return x.value; }),
        itemStyle: { color: '#ff7a18', borderRadius: [6, 6, 0, 0] }
      }]
    });

    /* ---------- 折线图：近 7 天评价数 ---------- */
    var c2 = echarts.init(document.getElementById('bnChartWeek'));
    c2.setOption({
      grid: { left: 40, right: 16, top: 20, bottom: 40 },
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: d.weekComments.map(function (x) { return String(x.day).slice(5); }),
               axisLabel: { fontSize: 11 } },
      yAxis: { type: 'value' },
      series: [{
        type: 'line', smooth: true, symbolSize: 7,
        areaStyle: { opacity: .18 }, itemStyle: { color: '#2b6cb0' },
        data: d.weekComments.map(function (x) { return x.value; })
      }]
    });

    window.addEventListener('resize', function () { c1.resize(); c2.resize(); });

    /* ---------- Top5 表格 ---------- */
    document.getElementById('bnTopBody').innerHTML = d.topSales.map(function (s, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + s.title + '</td><td>' + s.sales + '</td></tr>';
    }).join('');
  }).catch(function () { /* 401 由公共脚本处理 */ });
})();
