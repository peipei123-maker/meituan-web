# 美团生活（PC 端）· 网站设计与实现

> 《高级网页设计I》三级项目　课程编号 52001CC0DM
> 姓名：卜宁　学号：24001010202　班级：计算机24002　学院：计算机与软件学院
> 完成时间：2026-11-30

## 一、项目概况

本项目以「美团」为选题，实现一个 PC 端本地生活服务网站（大连站）。前台包含首页、列表页、详情页、搜索结果页、登录、注册、个人中心、关于共 **8 个页面**；后台包含仪表盘与商家、分类、用户三个实体的管理，具备增删改查、搜索、分页与真实数据驱动的图表。

- 选题：美团（课程给定题目）
- 端：PC 端（1180px 定宽版式，不要求响应式）
- 后端路径：**路径 A** —— Node.js + Express + MySQL（真实后端 + 真实数据库）
- 技术栈：HTML5 / CSS3 / 原生 JavaScript（ES6+）+ Node.js + Express 4 + MySQL 8/9 + ECharts（本地文件）
- 合规：**全部资源本地，无任何 CDN；未使用 Vue / React / jQuery / Bootstrap 等库**

## 二、目录结构

```
meituan-project/
├── agents.md / README.md
├── backend/
│   ├── server.js          后端入口（20 个接口 + 鉴权 + 静态托管）
│   ├── db.js              MySQL 连接池
│   ├── .env               端口/数据库/token 密钥/大模型 key（不入库）
│   └── sql/               建表脚本 + 测试数据
└── frontend/
    ├── index.html list.html detail.html search.html
    ├── login.html register.html profile.html about.html
    ├── admin/index.html admin/manage.html
    ├── css/buning.css css/buning_admin.css
    ├── js/buning_*.js js/vendor/echarts.min.js
    └── images/            12 商家封面 + 3 轮播 + 8 SVG 图标 + 头像
```

## 三、技术架构

```
浏览器（原生 HTML/CSS/JS）
   │  fetch 异步请求，统一 BUNING.api() 封装（带 token、统一错误、401 跳登录）
   ▼
Express 服务（端口 8330）
   ├── /api/buning/*          前台接口（公开）
   ├── /api/admin/buning/*    后台接口（校验 admin token）
   ├── /api/buning/ai/chat    大模型推荐（key 只在服务端 .env）
   └── express.static 托管 frontend/
   ▼
MySQL  buning_meituan（6 张表）
```

### 数据表

| 表名 | 说明 | 数据量 |
|---|---|---|
| `buning_category` | 商家分类 | 8 |
| `buning_shop` | 商家（主数据） | 12 |
| `buning_user` | 用户 | 8 |
| `buning_comment` | 评价 | 12 |
| `buning_favorite` | 收藏 | 8 |
| `buning_banner` | 首页轮播 | 3 |

## 四、功能清单

### 前台（8 页）

| 页面 | 主要功能 |
|---|---|
| 首页 `index.html` | 搜索框、分类导航、轮播（自动+指示点）、分类九宫格、热门推荐、canvas 粒子、AI 推荐 |
| 列表页 `list.html` | 分类筛选、四种排序、关键词即时过滤、分页 |
| 详情页 `detail.html` | URL 传参 `?id=`、图集、商家信息、相关推荐、评价列表与发表、收藏 |
| 搜索页 `search.html` | 关键词搜索、结果内二次过滤、排序、搜索历史（localStorage） |
| 登录页 `login.html` | 表单正则校验、登录、token 保存、来源页回跳 |
| 注册页 `register.html` | 用户名/密码/确认密码/手机号校验、注册后跳登录 |
| 个人中心 `profile.html` | 用户信息、收藏列表、tab 切换、退出登录、登录态保持 |
| 关于页 `about.html` | 项目说明、技术清单、常见问题 |

### 后台（仪表盘 + 三实体）

| 页面 | 主要功能 |
|---|---|
| `admin/index.html` | 4 张统计卡、分类商家数量柱状图、近 7 天评价折线图、月售 Top5（数据均来自统计接口） |
| `admin/manage.html?type=shop` | 商家：列表 / 搜索 / 分页 / 新增 / 编辑 / 删除 |
| `admin/manage.html?type=category` | 分类：列表 / 搜索 / 新增 / 编辑 / 删除（有商家时禁止删除） |
| `admin/manage.html?type=user` | 用户：列表 / 搜索 / 分页 / 编辑 / 删除 |

## 五、接口一览（共 20 个）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/buning/banner/list` | 首页轮播 |
| GET | `/api/buning/category/list` | 分类列表（带商家数） |
| GET | `/api/buning/shop/list?page&size&categoryId&sort` | 商家分页列表 |
| GET | `/api/buning/shop/detail?id=1` | 商家详情（含评价与相关推荐） |
| GET | `/api/buning/shop/search?kw&page&size` | 关键词搜索 |
| GET | `/api/buning/comment/list?shopId=1` | 评价列表 |
| POST | `/api/buning/comment/add` | 发表评价（需登录） |
| POST | `/api/buning/user/register` | 注册 |
| POST | `/api/buning/user/login` | 登录（返回 token） |
| GET | `/api/buning/user/info` | 当前用户信息（需登录） |
| GET | `/api/buning/favorite/list` | 我的收藏（需登录） |
| POST | `/api/buning/favorite/toggle` | 收藏/取消（需登录） |
| POST | `/api/buning/ai/chat` | 大模型推荐 |
| GET/POST/PUT/DELETE | `/api/admin/buning/shop…` | 商家管理（需 admin） |
| GET/POST/PUT/DELETE | `/api/admin/buning/category…` | 分类管理（需 admin） |
| GET/PUT/DELETE | `/api/admin/buning/user…` | 用户管理（需 admin） |
| GET | `/api/admin/buning/stat/overview` | 仪表盘统计（需 admin） |

统一响应：`{ "code": 0, "message": "ok", "data": {...} }`

## 六、本地运行

```bash
# 1. 建库 + 灌测试数据（MySQL 需已启动，账号 root/root）
cd backend
mysql -uroot -proot --default-character-set=utf8mb4 < sql/buning_schema.sql
mysql -uroot -proot --default-character-set=utf8mb4 < sql/buning_seed.sql

# 2. 安装依赖并启动
npm install
node server.js

# 3. 访问
# 前台   http://localhost:8330/index.html
# 后台   http://localhost:8330/admin/index.html （账号 buning / 123456）
```

## 七、测试账号

| 账号 | 密码 | 角色 | 能做什么 |
|---|---|---|---|
| buning | 123456 | 管理员 | 前台全部 + 后台全部 |
| buning01 | 123456 | 普通用户 | 前台全部（进后台会被拦回） |

## 八、设计说明

- **详情页数据驱动**：列表项点击带 `?id=`，详情页用 `URLSearchParams` 取 id 再请求详情接口，实现一份模板对应多条数据。
- **登录态**：登录成功把 token 存 `localStorage`，后续请求带 `Authorization: Bearer`；401 统一拦截跳登录。
- **后台鉴权**：进后台页先校验 token 与 role，管理接口在服务端再校验一次，前端隐藏不等于安全。
- **AI 推荐**：首页「AI 帮你选」调用后端 `/api/buning/ai/chat`，后端把商家列表作为上下文交给大模型，key 只放 `.env`；未配置 key 时自动降级为本地推荐，保证页面可用。


## 源码仓库（发布链接）

- Gitee：https://gitee.com/bnning/meituan-web
- GitHub：https://github.com/peipei123-maker/meituan-web

> 课程作业演示站，后端为本地 Node 服务，线上仓库仅存放源码。

