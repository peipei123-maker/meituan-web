/**
 * 美团生活（PC 端）后端服务
 * 姓名：卜宁   学号：24001010202   日期：2026-11-30
 * 技术：Node.js + Express + MySQL（路径 A）
 * 统一响应：{ code, message, data }
 */
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const pool = require('./db');
require('dotenv').config();

const app = express();
const PORT = Number(process.env.PORT || 8330);
const SECRET = process.env.TOKEN_SECRET || 'buning_secret';
const TOKEN_HOURS = Number(process.env.TOKEN_HOURS || 24);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ---------- 统一响应 ----------
const ok = (res, data = null, message = 'ok') => res.json({ code: 0, message, data });
const fail = (res, message = '参数错误', code = 400) =>
  res.status(code === 401 ? 401 : 200).json({ code, message, data: null });

// ---------- 密码：sha256(盐+明文) ----------
const SALT = 'buning_2026';
const hashPwd = (pwd) => crypto.createHash('sha256').update(SALT + pwd).digest('hex');

// ---------- token：base64url(payload).签名 ----------
function signToken(user) {
  const payload = { uid: user.id, role: user.role, exp: Date.now() + TOKEN_HOURS * 3600 * 1000 };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sign = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return body + '.' + sign;
}
function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [body, sign] = token.split('.');
  const expect = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  if (sign !== expect) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (p.exp < Date.now()) return null;
    return p;
  } catch { return null; }
}
function getToken(req) {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7) : (req.query.token || '');
}
// 普通登录校验
function authUser(req, res, next) {
  const p = verifyToken(getToken(req));
  if (!p) return fail(res, '未登录或登录已过期', 401);
  req.user = p; next();
}
// 后台管理员校验
function authAdmin(req, res, next) {
  const p = verifyToken(getToken(req));
  if (!p) return fail(res, '未登录或登录已过期', 401);
  if (p.role !== 'admin') return fail(res, '无权限访问后台', 403);
  req.user = p; next();
}

// ======================================================
//  前台接口
// ======================================================

// 轮播
app.get('/api/buning/banner/list', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM buning_banner ORDER BY sort ASC');
  ok(res, rows);
});

// 分类
app.get('/api/buning/category/list', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.*, (SELECT COUNT(*) FROM buning_shop s WHERE s.category_id = c.id) AS shopCount
     FROM buning_category c ORDER BY c.sort ASC`);
  ok(res, rows);
});

// 商家列表（分页 + 分类 + 排序）
app.get('/api/buning/shop/list', async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const size = Math.min(24, Math.max(1, parseInt(req.query.size) || 8));
  const categoryId = parseInt(req.query.categoryId) || 0;
  // 支持 categoryIds=1,2,3（业务线频道用它一次筛多个分类）
  const categoryIds = String(req.query.categoryIds || '')
    .split(',').map(function (x) { return parseInt(x, 10); })
    .filter(function (x) { return !isNaN(x) && x > 0; });
  const sort = req.query.sort || 'default';       // default | price | rating | sales
  const where = [];
  const args = [];
  if (categoryId) { where.push('category_id = ?'); args.push(categoryId); }
  else if (categoryIds.length) {
    where.push('category_id IN (' + categoryIds.map(function () { return '?'; }).join(',') + ')');
    categoryIds.forEach(function (x) { args.push(x); });
  }
  if (req.query.hot === '1') where.push('is_hot = 1');

  let order = 'id ASC';
  if (sort === 'price') order = 'price ASC';
  if (sort === 'rating') order = 'rating DESC';
  if (sort === 'sales') order = 'sales DESC';

  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM buning_shop ${w}`, args);
  const [list] = await pool.query(
    `SELECT s.*, c.name AS categoryName FROM buning_shop s
     LEFT JOIN buning_category c ON c.id = s.category_id
     ${w.replace(/category_id/g, 's.category_id').replace(/is_hot/g, 's.is_hot')}
     ORDER BY s.${order.replace(/^\w+/, m => m)} LIMIT ? OFFSET ?`,
    [...args, size, (page - 1) * size]
  );
  ok(res, { total, page, size, list });
});

// 商家详情（按 id）
app.get('/api/buning/shop/detail', async (req, res) => {
  const id = parseInt(req.query.id) || 0;
  if (!id) return fail(res, '缺少商家 id');
  const [[shop]] = await pool.query(
    `SELECT s.*, c.name AS categoryName FROM buning_shop s
     LEFT JOIN buning_category c ON c.id = s.category_id WHERE s.id = ?`, [id]);
  if (!shop) return fail(res, '商家不存在', 404);

  const [comments] = await pool.query(
    'SELECT * FROM buning_comment WHERE shop_id = ? ORDER BY id DESC LIMIT 20', [id]);
  const [related] = await pool.query(
    `SELECT id, title, cover, price, rating, intro FROM buning_shop
     WHERE category_id = ? AND id <> ? ORDER BY sales DESC LIMIT 4`, [shop.category_id, id]);

  ok(res, { shop, comments, related, dishes: buildDishes(shop) });
});


// ===== 菜品数据（按商家分类生成，供详情页「点菜」使用）=====
function buildDishes(shop) {
  const menus = {
    '火锅': ['招牌牛油锅底', '鲜毛肚', '鸭肠', '精品肥牛卷', '手打虾滑', '宽粉', '冰粉', '酸梅汤'],
    '烧烤': ['羊肉串（10串）', '烤鸡翅', '烤茄子', '烤韭菜', '烤生蚝', '烤馒头片', '烤玉米', '冰镇啤酒'],
    '美食': ['招牌套餐', '单人工作餐', '双人分享餐', '小吃拼盘', '招牌汤品', '时蔬小炒', '米饭', '例汤'],
    '甜点饮品': ['珍珠奶茶', '杨枝甘露', '芋圆烧仙草', '芝士葡萄', '抹茶拿铁', '柠檬茶', '双拼冰淇淋', '提拉米苏'],
    '电影演出': ['单人观影票', '情侣双人套票', '爆米花套餐', '可乐（大杯）', '3D 眼镜', '会员卡充值', '小食拼盘', '场次加购'],
    '酒店民宿': ['大床房（1晚）', '双床房（1晚）', '家庭房（1晚）', '含双早套餐', '延迟退房', '停车券', '欢迎水果', '洗衣服务'],
    '休闲娱乐': ['单人体验票', '双人套餐', '包间（2小时）', '饮品畅饮', '小食拼盘', '会员储值卡', '周末加价券', '生日布置'],
    '丽人美发': ['洗剪吹', '总监剪发', '头皮护理', '染发（短发）', '烫发（中长发）', '造型设计', '洗护套装', '护理套餐'],
  };
  const tags = ['招牌', '月售高', '新品', '好评多', '一人食', '两人份', '限时', '必点'];
  const list = menus[shop.categoryName] || menus['美食'];
  const base = (shop.id * 7) % 13;
  const catIdx = Math.max(0, Object.keys(menus).indexOf(shop.categoryName));
  return list.map(function (name, i) {
    return {
      name: name,
      price: (16 + ((base + i * 9) % 68)),
      sales: 60 + ((shop.id * 37 + i * 53) % 900),
      tag: tags[(i + shop.id) % tags.length],
      img: './images/dish-' + (catIdx * 8 + i + 1) + '.jpg',
    };
  });
}

// 搜索（关键词 + 分页）
app.get('/api/buning/shop/search', async (req, res) => {
  const kw = (req.query.kw || '').trim();
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const size = Math.min(24, Math.max(1, parseInt(req.query.size) || 8));
  if (!kw) return ok(res, { total: 0, page, size, list: [] });

  const like = `%${kw}%`;
  // 命中范围：店名 / 简介 / 标签 / 所属分类名（搜“火锅”也能命中分类为火锅的店）
  const where = `WHERE s.title LIKE ? OR s.intro LIKE ? OR s.tags LIKE ?
       OR EXISTS (SELECT 1 FROM buning_category c WHERE c.id = s.category_id AND c.name LIKE ?)`;
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM buning_shop s ${where}`, [like, like, like, like]);
  const [list] = await pool.query(
    `SELECT s.id, s.title, s.cover, s.price, s.rating, s.sales, s.tags, s.intro,
            s.category_id AS categoryId
     FROM buning_shop s ${where}
     ORDER BY s.sales DESC LIMIT ? OFFSET ?`, [like, like, like, like, size, (page - 1) * size]);

  ok(res, { total, page, size, kw, list });
});

// 评论列表
app.get('/api/buning/comment/list', async (req, res) => {
  const shopId = parseInt(req.query.shopId) || 0;
  if (!shopId) return fail(res, '缺少 shopId');
  const [rows] = await pool.query(
    'SELECT * FROM buning_comment WHERE shop_id = ? ORDER BY id DESC', [shopId]);
  ok(res, rows);
});

// 发表评论（需登录）
app.post('/api/buning/comment/add', authUser, async (req, res) => {
  const { shopId, content, score } = req.body || {};
  if (!shopId || !content) return fail(res, '缺少 shopId 或评论内容');
  const [[u]] = await pool.query('SELECT nickname FROM buning_user WHERE id = ?', [req.user.uid]);
  await pool.query(
    'INSERT INTO buning_comment (shop_id, user_id, nickname, score, content) VALUES (?,?,?,?,?)',
    [shopId, req.user.uid, u ? u.nickname : '匿名用户', Number(score) || 5, String(content).slice(0, 400)]);
  ok(res, null, '评论成功');
});

// 注册
app.post('/api/buning/user/register', async (req, res) => {
  const { username, password, nickname, phone } = req.body || {};
  if (!/^[a-zA-Z][a-zA-Z0-9_]{3,19}$/.test(username || '')) return fail(res, '用户名需字母开头，4-20 位字母数字下划线');
  if (!password || password.length < 6) return fail(res, '密码至少 6 位');
  if (phone && !/^1[3-9]\d{9}$/.test(phone)) return fail(res, '手机号格式不正确');

  const [ex] = await pool.query('SELECT id FROM buning_user WHERE username = ?', [username]);
  if (ex.length) return fail(res, '用户名已存在');

  const [r] = await pool.query(
    'INSERT INTO buning_user (username, password, nickname, phone) VALUES (?,?,?,?)',
    [username, hashPwd(password), nickname || username, phone || '']);
  ok(res, { id: r.insertId, username }, '注册成功');
});

// 登录
app.post('/api/buning/user/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return fail(res, '请输入用户名和密码');
  const [rows] = await pool.query('SELECT * FROM buning_user WHERE username = ?', [username]);
  if (!rows.length) return fail(res, '用户不存在');
  const u = rows[0];
  if (u.password !== hashPwd(password)) return fail(res, '密码错误');
  const user = { id: u.id, username: u.username, nickname: u.nickname, phone: u.phone, role: u.role };
  ok(res, { token: signToken(user), user }, '登录成功');
});

// 当前登录用户信息
app.get('/api/buning/user/info', authUser, async (req, res) => {
  const [[u]] = await pool.query(
    'SELECT id, username, nickname, phone, role, created_at AS createdAt FROM buning_user WHERE id = ?', [req.user.uid]);
  if (!u) return fail(res, '用户不存在', 404);
  const [[{ favCount }]] = await pool.query(
    'SELECT COUNT(*) AS favCount FROM buning_favorite WHERE user_id = ?', [req.user.uid]);
  ok(res, { ...u, favCount });
});

// 我的收藏
app.get('/api/buning/favorite/list', authUser, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT f.id, f.created_at AS createdAt, s.id AS shopId, s.title, s.cover, s.price, s.rating, s.intro
     FROM buning_favorite f JOIN buning_shop s ON s.id = f.shop_id
     WHERE f.user_id = ? ORDER BY f.id DESC`, [req.user.uid]);
  ok(res, rows);
});

// 收藏 / 取消收藏
app.post('/api/buning/favorite/toggle', authUser, async (req, res) => {
  const shopId = parseInt((req.body || {}).shopId) || 0;
  if (!shopId) return fail(res, '缺少 shopId');
  const [ex] = await pool.query(
    'SELECT id FROM buning_favorite WHERE user_id = ? AND shop_id = ?', [req.user.uid, shopId]);
  if (ex.length) {
    await pool.query('DELETE FROM buning_favorite WHERE id = ?', [ex[0].id]);
    return ok(res, { favorite: false }, '已取消收藏');
  }
  await pool.query('INSERT INTO buning_favorite (user_id, shop_id) VALUES (?,?)', [req.user.uid, shopId]);
  ok(res, { favorite: true }, '收藏成功');
});

// ======================================================
//  后台接口（需 admin token）
// ======================================================

// —— 商家管理 ——
app.get('/api/admin/buning/shop/list', authAdmin, async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const size = Math.min(50, Math.max(1, parseInt(req.query.size) || 10));
  const kw = (req.query.kw || '').trim();
  const like = `%${kw}%`;
  const w = kw ? 'WHERE s.title LIKE ? OR s.tags LIKE ?' : '';
  const args = kw ? [like, like] : [];
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM buning_shop s ${w}`, args);
  const [list] = await pool.query(
    `SELECT s.*, c.name AS categoryName FROM buning_shop s
     LEFT JOIN buning_category c ON c.id = s.category_id ${w}
     ORDER BY s.id DESC LIMIT ? OFFSET ?`, [...args, size, (page - 1) * size]);
  ok(res, { total, page, size, list });
});

app.post('/api/admin/buning/shop', authAdmin, async (req, res) => {
  const b = req.body || {};
  if (!b.title || !b.categoryId) return fail(res, '商家名与分类必填');
  const [r] = await pool.query(
    `INSERT INTO buning_shop (title, category_id, price, rating, sales, cover, images, address, phone, tags, intro, content, open_time, is_hot)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [b.title, b.categoryId, b.price || 0, b.rating || 5, b.sales || 0, b.cover || 'shop-1.jpg',
     b.images || '', b.address || '', b.phone || '', b.tags || '', b.intro || '', b.content || '',
     b.openTime || '10:00-22:00', b.isHot ? 1 : 0]);
  ok(res, { id: r.insertId }, '新增成功');
});

app.put('/api/admin/buning/shop/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id) || 0;
  const b = req.body || {};
  const [r] = await pool.query(
    `UPDATE buning_shop SET title=?, category_id=?, price=?, rating=?, sales=?, cover=?, address=?, tags=?, intro=?, content=?, open_time=?, is_hot=?
     WHERE id=?`,
    [b.title, b.categoryId, b.price || 0, b.rating || 5, b.sales || 0, b.cover || 'shop-1.jpg',
     b.address || '', b.tags || '', b.intro || '', b.content || '', b.openTime || '10:00-22:00',
     b.isHot ? 1 : 0, id]);
  if (!r.affectedRows) return fail(res, '商家不存在', 404);
  ok(res, null, '修改成功');
});

app.delete('/api/admin/buning/shop/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id) || 0;
  const [r] = await pool.query('DELETE FROM buning_shop WHERE id = ?', [id]);
  if (!r.affectedRows) return fail(res, '商家不存在', 404);
  ok(res, null, '删除成功');
});

// —— 分类管理 ——
app.get('/api/admin/buning/category/list', authAdmin, async (req, res) => {
  const kw = (req.query.kw || '').trim();
  const like = `%${kw}%`;
  const [rows] = await pool.query(
    `SELECT c.*, (SELECT COUNT(*) FROM buning_shop s WHERE s.category_id = c.id) AS shopCount
     FROM buning_category c ${kw ? 'WHERE c.name LIKE ?' : ''} ORDER BY c.sort ASC`,
    kw ? [like] : []);
  ok(res, rows);
});
app.post('/api/admin/buning/category', authAdmin, async (req, res) => {
  const { name, icon, sort } = req.body || {};
  if (!name) return fail(res, '分类名必填');
  const [r] = await pool.query('INSERT INTO buning_category (name, icon, sort) VALUES (?,?,?)',
    [name, icon || '', sort || 0]);
  ok(res, { id: r.insertId }, '新增成功');
});
app.put('/api/admin/buning/category/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id) || 0;
  const { name, icon, sort } = req.body || {};
  const [r] = await pool.query('UPDATE buning_category SET name=?, icon=?, sort=? WHERE id=?',
    [name, icon || '', sort || 0, id]);
  if (!r.affectedRows) return fail(res, '分类不存在', 404);
  ok(res, null, '修改成功');
});
app.delete('/api/admin/buning/category/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id) || 0;
  const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM buning_shop WHERE category_id = ?', [id]);
  if (n > 0) return fail(res, '该分类下还有商家，不能删除');
  const [r] = await pool.query('DELETE FROM buning_category WHERE id = ?', [id]);
  if (!r.affectedRows) return fail(res, '分类不存在', 404);
  ok(res, null, '删除成功');
});

// —— 用户管理 ——
app.get('/api/admin/buning/user/list', authAdmin, async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const size = Math.min(50, Math.max(1, parseInt(req.query.size) || 10));
  const kw = (req.query.kw || '').trim();
  const like = `%${kw}%`;
  const w = kw ? 'WHERE username LIKE ? OR nickname LIKE ? OR phone LIKE ?' : '';
  const args = kw ? [like, like, like] : [];
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM buning_user ${w}`, args);
  const [list] = await pool.query(
    `SELECT id, username, nickname, phone, role, created_at AS createdAt FROM buning_user ${w}
     ORDER BY id ASC LIMIT ? OFFSET ?`, [...args, size, (page - 1) * size]);
  ok(res, { total, page, size, list });
});
app.put('/api/admin/buning/user/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id) || 0;
  const { nickname, phone, role } = req.body || {};
  const [r] = await pool.query('UPDATE buning_user SET nickname=?, phone=?, role=? WHERE id=?',
    [nickname || '', phone || '', role === 'admin' ? 'admin' : 'user', id]);
  if (!r.affectedRows) return fail(res, '用户不存在', 404);
  ok(res, null, '修改成功');
});
app.delete('/api/admin/buning/user/:id', authAdmin, async (req, res) => {
  const id = parseInt(req.params.id) || 0;
  if (id === req.user.uid) return fail(res, '不能删除自己');
  const [r] = await pool.query('DELETE FROM buning_user WHERE id = ?', [id]);
  if (!r.affectedRows) return fail(res, '用户不存在', 404);
  ok(res, null, '删除成功');
});

// —— 仪表盘统计（图表数据来自这里，不写死）——
app.get('/api/admin/buning/stat/overview', authAdmin, async (req, res) => {
  const [[shop]] = await pool.query('SELECT COUNT(*) AS n FROM buning_shop');
  const [[cate]] = await pool.query('SELECT COUNT(*) AS n FROM buning_category');
  const [[user]] = await pool.query('SELECT COUNT(*) AS n FROM buning_user');
  const [[cmt]] = await pool.query('SELECT COUNT(*) AS n FROM buning_comment');
  const [byCate] = await pool.query(
    `SELECT c.name, COUNT(s.id) AS value FROM buning_category c
     LEFT JOIN buning_shop s ON s.category_id = c.id GROUP BY c.id ORDER BY c.sort`);
  const [week] = await pool.query(
    `SELECT DATE(created_at) AS day, COUNT(*) AS value FROM buning_comment
     WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY day ORDER BY day`);
  const [top] = await pool.query(
    'SELECT title, sales FROM buning_shop ORDER BY sales DESC LIMIT 5');
  ok(res, {
    cards: { shop: shop.n, category: cate.n, user: user.n, comment: cmt.n },
    byCategory: byCate, weekComments: week, topSales: top
  });
});

// ======================================================
//  LLM：AI 智能推荐 / 问答
// ======================================================
app.post('/api/buning/ai/chat', async (req, res) => {
  const { message } = req.body || {};
  if (!message) return fail(res, '请输入内容');
  const key = process.env.SILICONFLOW_KEY;
  const base = process.env.SILICONFLOW_BASE || 'https://api.siliconflow.cn/v1';
  const model = process.env.SILICONFLOW_MODEL || 'deepseek-ai/DeepSeek-V4-Flash';

  // 没有配置 key 时，给一个本地兜底答案（保证页面可用）
  const [rows] = await pool.query(
    'SELECT title, price, rating, tags, intro FROM buning_shop ORDER BY sales DESC LIMIT 6');
  const local = '为你挑了几家人气商家：' +
    rows.map(r => `${r.title}（人均 ${r.price} 元，评分 ${r.rating}）`).join('；') + '。';
  if (!key) return ok(res, { answer: local, source: 'local', model: 'none' }, '未配置大模型 key，已返回本地推荐');

  try {
    const sys = '你是美团生活的推荐助手。用户描述需求（口味、预算、人数、场景），你从下列商家推荐 2-3 家，说明理由，不要编造不存在的店。\n商家列表：' +
      rows.map(r => `${r.title}/人均${r.price}/评分${r.rating}/标签${r.tags}/${r.intro}`).join('\n');
    const r = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: sys }, { role: 'user', content: message }],
        temperature: 0.7
      })
    });
    const j = await r.json();
    const answer = j.choices?.[0]?.message?.content || local;
    ok(res, { answer, source: 'llm', model });
  } catch (e) {
    ok(res, { answer: local + '（大模型暂时不可用，已用本地推荐）', source: 'local-fallback', model: 'none' });
  }
});

// ======================================================
//  静态资源 + 启动
// ======================================================
const FE = path.join(__dirname, '..', 'frontend');
app.use(express.static(FE));
app.get('/', (req, res) => res.sendFile(path.join(FE, 'index.html')));

app.use((req, res) => fail(res, '接口不存在：' + req.path, 404));

app.listen(PORT, () => {
  console.log('=========================================');
  console.log(' 美团生活后端已启动  http://localhost:' + PORT);
  console.log(' 前端页面            http://localhost:' + PORT + '/index.html');
  console.log(' 后台管理            http://localhost:' + PORT + '/admin/index.html');
  console.log('=========================================');
});

