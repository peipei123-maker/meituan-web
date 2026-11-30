-- ==========================================================
--  美团生活（PC 端）· 数据库建表脚本
--  姓名：卜宁   学号：24001010202   日期：2026-11-30
--  说明：表名统一以本人姓拼音 buning_ 开头
--  执行顺序：本文件从头往下执行即可
-- ==========================================================

CREATE DATABASE IF NOT EXISTS buning_meituan
  DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;

USE buning_meituan;

-- ---------- 1. 分类 ----------
DROP TABLE IF EXISTS buning_category;
CREATE TABLE buning_category (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  name        VARCHAR(40)  NOT NULL COMMENT '分类名',
  icon        VARCHAR(60)  NOT NULL DEFAULT '' COMMENT '本地图标文件名',
  sort        INT          NOT NULL DEFAULT 0  COMMENT '排序，越小越前',
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='商家分类';

-- ---------- 2. 商家（主数据） ----------
DROP TABLE IF EXISTS buning_shop;
CREATE TABLE buning_shop (
  id           INT PRIMARY KEY AUTO_INCREMENT,
  title        VARCHAR(120) NOT NULL COMMENT '商家名',
  category_id  INT          NOT NULL COMMENT '所属分类',
  price        DECIMAL(8,2) NOT NULL DEFAULT 0 COMMENT '人均价格',
  rating       DECIMAL(3,1) NOT NULL DEFAULT 5.0 COMMENT '评分 0-5',
  sales        INT          NOT NULL DEFAULT 0 COMMENT '月售',
  cover        VARCHAR(120) NOT NULL DEFAULT '' COMMENT '封面图（本地）',
  images       TEXT         COMMENT '详情图，逗号分隔',
  address      VARCHAR(160) NOT NULL DEFAULT '' COMMENT '地址',
  phone        VARCHAR(30)  NOT NULL DEFAULT '',
  tags         VARCHAR(160) NOT NULL DEFAULT '' COMMENT '标签，逗号分隔',
  intro        VARCHAR(300) NOT NULL DEFAULT '' COMMENT '一句话简介',
  content      TEXT         COMMENT '详情正文',
  open_time    VARCHAR(60)  NOT NULL DEFAULT '10:00-22:00',
  is_hot       TINYINT      NOT NULL DEFAULT 0 COMMENT '1=首页推荐',
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_buning_shop_cat (category_id),
  INDEX idx_buning_shop_title (title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='商家（主数据）';

-- ---------- 3. 用户 ----------
DROP TABLE IF EXISTS buning_user;
CREATE TABLE buning_user (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  username    VARCHAR(40)  NOT NULL UNIQUE COMMENT '登录名',
  password    VARCHAR(120) NOT NULL COMMENT '密码（sha256 加盐）',
  nickname    VARCHAR(40)  NOT NULL DEFAULT '',
  phone       VARCHAR(20)  NOT NULL DEFAULT '',
  avatar      VARCHAR(120) NOT NULL DEFAULT '',
  role        VARCHAR(10)  NOT NULL DEFAULT 'user' COMMENT 'user / admin',
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户';

-- ---------- 4. 评论 ----------
DROP TABLE IF EXISTS buning_comment;
CREATE TABLE buning_comment (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  shop_id     INT NOT NULL,
  user_id     INT NOT NULL DEFAULT 0,
  nickname    VARCHAR(40) NOT NULL DEFAULT '匿名用户',
  score       TINYINT NOT NULL DEFAULT 5,
  content     VARCHAR(400) NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_buning_comment_shop (shop_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='商家评论';

-- ---------- 5. 收藏 ----------
DROP TABLE IF EXISTS buning_favorite;
CREATE TABLE buning_favorite (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  user_id     INT NOT NULL,
  shop_id     INT NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_buning_fav (user_id, shop_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='收藏';

-- ---------- 6. 首页轮播 ----------
DROP TABLE IF EXISTS buning_banner;
CREATE TABLE buning_banner (
  id     INT PRIMARY KEY AUTO_INCREMENT,
  title  VARCHAR(80)  NOT NULL,
  sub    VARCHAR(120) NOT NULL DEFAULT '',
  image  VARCHAR(120) NOT NULL,
  link   VARCHAR(160) NOT NULL DEFAULT 'list.html',
  sort   INT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='首页轮播';
