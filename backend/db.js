/**
 * 数据库连接池
 * 姓名：卜宁   学号：24001010202   日期：2026-11-30
 */
const mysql = require('mysql2/promise');
require('dotenv').config();

const buning_pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME || 'buning_meituan',
  charset: 'utf8mb4',
  // MySQL 8/9 默认 caching_sha2_password，本机（MySQL 9.4）必须允许取公钥，否则报 PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true
});

module.exports = buning_pool;
