/**
 * 后台实体管理脚本：商家 / 分类 / 用户（列表 + 搜索 + 分页 + 新增 + 编辑 + 删除）
 * 姓名：卜宁   学号：24001010202   日期：2026-11-30
 */
(function () {
  'use strict';
  var B = window.BUNING;

  var type = B.q('type') || 'shop';          // shop | category | user
  var page = 1, size = 10, kw = '';

  /* ---------- 侧栏高亮 ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.bn-admin-side a[data-t]'), function (a) {
    if (a.dataset.t === type) a.classList.add('is-on');
  });

  /* ---------- 三种实体的配置 ---------- */
  var CONF = {
    shop: {
      title: '商家管理',
      api: '/api/admin/buning/shop',
      heads: ['ID', '封面', '商家名', '分类', '人均', '评分', '月售', '操作'],
      cols: function (r) {
        return [
          r.id,
          '<img src="../images/' + (r.cover || 'shop-1.jpg') + '" alt="封面">',
          r.title,
          r.categoryName || r.category_id,
          '￥' + r.price,
          r.rating,
          r.sales
        ];
      },
      fields: [
        { k: 'title', label: '商家名', type: 'text' },
        { k: 'categoryId', label: '分类 ID', type: 'number' },
        { k: 'price', label: '人均价格', type: 'number' },
        { k: 'rating', label: '评分', type: 'number' },
        { k: 'sales', label: '月售', type: 'number' },
        { k: 'cover', label: '封面文件名', type: 'text' },
        { k: 'address', label: '地址', type: 'text' },
        { k: 'tags', label: '标签（逗号分隔）', type: 'text' },
        { k: 'intro', label: '简介', type: 'text' },
        { k: 'content', label: '详情正文', type: 'textarea' }
      ],
      pick: function (r) {
        return {
          title: r.title, categoryId: r.category_id, price: r.price, rating: r.rating,
          sales: r.sales, cover: r.cover, address: r.address, tags: r.tags,
          intro: r.intro, content: r.content
        };
      }
    },
    category: {
      title: '分类管理',
      api: '/api/admin/buning/category',
      heads: ['ID', '分类名', '图标', '排序', '商家数', '操作'],
      cols: function (r) {
        return [r.id, r.name, r.icon, r.sort, r.shopCount];
      },
      fields: [
        { k: 'name', label: '分类名', type: 'text' },
        { k: 'icon', label: '图标文件名', type: 'text' },
        { k: 'sort', label: '排序（越小越前）', type: 'number' }
      ],
      pick: function (r) { return { name: r.name, icon: r.icon, sort: r.sort }; }
    },
    user: {
      title: '用户管理',
      api: '/api/admin/buning/user',
      heads: ['ID', '用户名', '昵称', '手机号', '角色', '注册时间', '操作'],
      cols: function (r) {
        return [r.id, r.username, r.nickname, r.phone, r.role === 'admin' ? '管理员' : '用户', r.createdAt];
      },
      fields: [
        { k: 'nickname', label: '昵称', type: 'text' },
        { k: 'phone', label: '手机号', type: 'text' },
        { k: 'role', label: '角色（user / admin）', type: 'text' }
      ],
      pick: function (r) { return { nickname: r.nickname, phone: r.phone, role: r.role }; }
    }
  };

  var conf = CONF[type];
  document.getElementById('bnTitle').textContent = conf.title;
  document.getElementById('bnHint').textContent =
    type === 'user'
      ? '提示：用户只能编辑与删除（不提供新增，注册请走前台注册页）'
      : '提示：搜索与分页均由后台接口完成，数据来自 MySQL';

  document.getElementById('bnThead').innerHTML =
    '<tr>' + conf.heads.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr>';

  /* ---------- 列表加载 ---------- */
  function load() {
    var url = conf.api + '/list?page=' + page + '&size=' + size;
    if (kw) url += '&kw=' + encodeURIComponent(kw);

    B.api(url).then(function (d) {
      var list = d.list || d;          // 分类接口直接返回数组
      var total = d.total !== undefined ? d.total : list.length;

      document.getElementById('bnTbody').innerHTML = list.map(function (r) {
        var tds = conf.cols(r).map(function (c) { return '<td>' + c + '</td>'; }).join('');
        return '<tr>' + tds +
          '<td><div class="bn-op">' +
          '<button data-act="edit" data-id="' + r.id + '">编辑</button>' +
          '<button class="bn-danger" data-act="del" data-id="' + r.id + '">删除</button>' +
          '</div></td></tr>';
      }).join('') || '<tr><td colspan="' + (conf.heads.length) + '" style="text-align:center;color:#9aa0a6;padding:30px;">暂无数据</td></tr>';

      if (d.total !== undefined) renderPager(d.total, d.page || page, d.size || size);
      else document.getElementById('bnPager').innerHTML = '';
    });
  }

  function renderPager(total, cur, sz) {
    var pages = Math.max(1, Math.ceil(total / sz));
    var html = '<button data-p="' + (cur - 1) + '"' + (cur <= 1 ? ' disabled' : '') + '>上一页</button>';
    for (var i = 1; i <= pages; i++) {
      html += '<button class="' + (i === cur ? 'is-on' : '') + '" data-p="' + i + '">' + i + '</button>';
    }
    html += '<button data-p="' + (cur + 1) + '"' + (cur >= pages ? ' disabled' : '') + '>下一页</button>';
    document.getElementById('bnPager').innerHTML = html;
  }

  document.getElementById('bnPager').addEventListener('click', function (e) {
    var p = e.target.dataset.p;
    if (!p || e.target.disabled) return;
    page = Number(p); load();
  });

  document.getElementById('bnSearchBtn').addEventListener('click', function () {
    kw = document.getElementById('bnKw').value.trim();
    page = 1; load();
  });
  document.getElementById('bnKw').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { kw = this.value.trim(); page = 1; load(); }
  });

  /* ---------- 弹窗：新增 / 编辑 ---------- */
  var mask = document.getElementById('bnMask');
  var editingId = 0;

  function openModal(row) {
    editingId = row ? row.id : 0;
    document.getElementById('bnModalTitle').textContent = row ? '编辑' : '新增';
    var data = row ? conf.pick(row) : {};
    document.getElementById('bnModalBody').innerHTML = conf.fields.map(function (f) {
      var v = data[f.k] !== undefined ? data[f.k] : '';
      var inner = f.type === 'textarea'
        ? '<textarea data-k="' + f.k + '">' + v + '</textarea>'
        : '<input type="' + f.type + '" data-k="' + f.k + '" value="' + v + '">';
      return '<div class="bn-field"><label>' + f.label + '</label>' + inner + '</div>';
    }).join('');
    mask.classList.add('is-on');
  }
  function closeModal() { mask.classList.remove('is-on'); }

  document.getElementById('bnAddBtn').addEventListener('click', function () {
    if (type === 'user') { B.toast('用户不支持后台新增，请走前台注册'); return; }
    openModal(null);
  });
  document.getElementById('bnCancel').addEventListener('click', closeModal);

  document.getElementById('bnSave').addEventListener('click', function () {
    var body = {};
    Array.prototype.forEach.call(document.querySelectorAll('#bnModalBody [data-k]'), function (el) {
      body[el.dataset.k] = el.value;
    });
    var req = editingId
      ? B.api(conf.api + '/' + editingId, { method: 'PUT', body: body })
      : B.api(conf.api, { method: 'POST', body: body });

    req.then(function () {
      B.toast(editingId ? '修改成功' : '新增成功');
      closeModal(); load();
    }).catch(function () { /* 错误提示已在公共脚本 */ });
  });

  /* ---------- 行内操作（编辑 / 删除） ---------- */
  var cache = {};
  document.getElementById('bnTbody').addEventListener('click', function (e) {
    var act = e.target.dataset.act;
    var id = Number(e.target.dataset.id);
    if (!act) return;

    if (act === 'edit') {
      // 从当前列表里找这行数据（简单起见重新拉一次当前页）
      var url = conf.api + '/list?page=' + page + '&size=' + size + (kw ? '&kw=' + encodeURIComponent(kw) : '');
      B.api(url).then(function (d) {
        var list = d.list || d;
        var row = list.filter(function (x) { return x.id === id; })[0];
        if (row) openModal(row);
      });
    }
    if (act === 'del') {
      if (!confirm('确定删除 ID=' + id + ' 这条记录吗？')) return;
      B.api(conf.api + '/' + id, { method: 'DELETE' }).then(function () {
        B.toast('删除成功'); load();
      }).catch(function () {});
    }
  });

  load();
})();
