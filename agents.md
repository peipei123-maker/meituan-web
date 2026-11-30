# agents.md —— 项目规则（AI 与协作约定）

> 《高级网页设计I》三级项目 · 美团生活（PC 端）
> 姓名：卜宁　学号：24001010202　班级：计算机24002
> 建立时间：2026-11-30

## 一、命名约定

| 类别 | 规则 | 示例 |
|---|---|---|
| 数据库表 | 姓拼音 `buning_` + 名词 | `buning_shop`、`buning_category` |
| 数据库字段 | 下划线小写 | `category_id`、`created_at` |
| 接口路径 | `/api/buning/…`（前台）、`/api/admin/buning/…`（后台） | `/api/buning/shop/list` |
| CSS 类名 | `bn-` 前缀 + 语义 | `.bn-card`、`.bn-detail` |
| JS 变量/函数 | `buning_` / `bn` 前缀 + 驼峰 | `buning_pool`、`bnRequest` |
| 文件名 | 全英文小写，短横线或下划线分隔 | `buning_admin_index.js` |
| 样式文件 | 姓名全拼 | `css/buning.css` |

## 二、目录约定

```
meituan-project/
├── agents.md                 # 本文件：命名 / 目录 / 风格约定
├── README.md                 # 项目概况、技术架构、本地运行
├── backend/                  # 后端（Node + Express + MySQL）
│   ├── server.js             # 入口：路由 + 鉴权 + 静态托管
│   ├── db.js                 # MySQL 连接池
│   ├── .env                  # 端口 / 数据库 / token / 大模型 key（不入库）
│   ├── package.json
│   └── sql/                  # 建表脚本与测试数据
│       ├── buning_schema.sql
│       └── buning_seed.sql
└── frontend/                 # 前端（原生三件套，无框架无 CDN）
    ├── index.html            # 首页
    ├── list.html             # 列表页
    ├── detail.html           # 详情页（URL 传参 id）
    ├── search.html           # 搜索结果页
    ├── login.html            # 登录
    ├── register.html         # 注册
    ├── profile.html          # 个人中心
    ├── about.html            # 关于
    ├── admin/                # 后台（仪表盘 + 实体管理）
    ├── css/                  # 外部样式：buning.css、buning_admin.css
    ├── js/                   # 脚本，按页面拆文件，公共逻辑放 buning_common.js
    │   └── vendor/           # 本地第三方（echarts.min.js）
    └── images/               # 图片、图标全部本地
```

## 三、代码风格约定

1. **原生优先**：只用 HTML5 / CSS3 / 原生 JS（ES6+），不使用 Vue / React / jQuery / Bootstrap / 任何 UI 库。
2. **零 CDN**：所有资源（图片、图标、字体、ECharts）全部本地，`.js`/`.css` 一律相对路径引入。
3. **文件头注释**：每个 `.html/.css/.js/.sql` 首部写「姓名、学号、日期、用途」。
4. **统一响应格式**：接口一律返回 `{ code, message, data }`，`code = 0` 为成功；未登录返回 401。
5. **前端统一请求**：所有请求走 `BUNING.api()`，它负责带 token、统一错误提示、401 跳登录。
6. **命名可读**：不写 `a1 / tmp / data1` 这类名字；函数用动词开头（`load / render / save`）。
7. **资源命名**：图片纯英文（`shop-1.jpg`），不放中文文件名，避免编码问题。
8. **敏感信息**：数据库密码、token 密钥、大模型 key 只放 `backend/.env`，绝不写进前端或提交到仓库。

## 四、提交约定

- 每完成一个功能提交一次，前缀：`feat:` 新增功能、`fix:` 修缺陷、`docs:` 文档、`style:` 样式、`refactor:` 重构。
- 禁止一次性把全部代码 push；`.gitignore` 排除 `node_modules/`、`.env`、日志文件。
