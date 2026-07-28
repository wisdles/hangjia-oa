// 种子脚本：初始化数据库 + 创建管理员账号
const bcrypt = require("bcryptjs");
const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "dev.db");

async function seed() {
  const SQL = await initSqlJs({ locateFile: f => path.join(__dirname, "node_modules", "sql.js", "dist", f) });
  let db;

  if (fs.existsSync(DB_PATH)) {
    const buf = fs.readFileSync(DB_PATH);
    db = new SQL.Database(new Uint8Array(buf));
    console.log("📂 加载已有数据库");
  } else {
    db = new SQL.Database();
    console.log("🆕 创建新数据库");
  }

  const tables = [
    `CREATE TABLE IF NOT EXISTS departments (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, code TEXT NOT NULL UNIQUE, promotion_name TEXT DEFAULT '', status TEXT DEFAULT 'active', created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS department_users (department_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY (department_id, user_id))`,
    `CREATE TABLE IF NOT EXISTS department_wechats (department_id TEXT NOT NULL, wechat_id TEXT NOT NULL, PRIMARY KEY (department_id, wechat_id))`,
    `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, username TEXT NOT NULL UNIQUE, email TEXT, password_hash TEXT NOT NULL, phone TEXT, role TEXT DEFAULT 'sales', department_id TEXT, avatar TEXT, promo_dir TEXT DEFAULT '', status TEXT DEFAULT 'active', created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS wechat_accounts (id TEXT PRIMARY KEY, user_id TEXT, wechat_id TEXT NOT NULL, wechat_name TEXT, wx_type TEXT DEFAULT 'personal', promotion_user_id TEXT, status TEXT DEFAULT 'active', created_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS customers (id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT, address TEXT, wechat TEXT, source TEXT, sales_user_id TEXT, gender TEXT DEFAULT '', age INTEGER DEFAULT 0, birthday TEXT DEFAULT '', province TEXT DEFAULT '', city TEXT DEFAULT '', district TEXT DEFAULT '', street TEXT DEFAULT '', level TEXT DEFAULT '', active_status TEXT DEFAULT '', customer_type TEXT DEFAULT '', project_name TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, order_no TEXT NOT NULL UNIQUE, customer_id TEXT NOT NULL, sales_user_id TEXT, department_id TEXT, department_name TEXT DEFAULT '', order_type TEXT DEFAULT '初诊', amount REAL DEFAULT 0, deposit REAL DEFAULT 0, balance REAL DEFAULT 0, payment TEXT DEFAULT '全款', status TEXT DEFAULT '待审核', shipping_status TEXT DEFAULT '未发货', courier TEXT, tracking_no TEXT, doctor_name TEXT, prescription TEXT, remark TEXT, defer_reason TEXT, deferred_at TEXT, channel TEXT DEFAULT '', is_urgent INTEGER DEFAULT 0, wechat_id TEXT DEFAULT '', visit_status TEXT DEFAULT '待预约', exported INTEGER DEFAULT 0, payment_screenshot TEXT DEFAULT '', reviewed_at TEXT, reviewed_by TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS shipments (id TEXT PRIMARY KEY, order_id TEXT NOT NULL, shipment_no TEXT UNIQUE NOT NULL, receiver_name TEXT, receiver_phone TEXT, receiver_address TEXT, courier TEXT DEFAULT '京东', tracking_no TEXT, status TEXT DEFAULT '已发货', department TEXT, created_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS service_orders (id TEXT PRIMARY KEY, order_id TEXT NOT NULL, order_no TEXT, customer_name TEXT, status TEXT DEFAULT '审核通过', applicant TEXT, reviewed_by TEXT, created_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS audit_records (id TEXT PRIMARY KEY, order_id TEXT, customer_name TEXT, status TEXT DEFAULT '待审核', payment TEXT, total_amount REAL, deposit_amount REAL, reason TEXT, submitter TEXT, type TEXT DEFAULT '改价', reviewed_by TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS follow_up_records (id TEXT PRIMARY KEY, customer_id TEXT NOT NULL, sales_user_id TEXT NOT NULL, content TEXT NOT NULL, next_at TEXT, created_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS sales_targets (id TEXT PRIMARY KEY, sales_user_id TEXT NOT NULL, year INTEGER NOT NULL, month INTEGER NOT NULL, target_orders INTEGER DEFAULT 0, target_amount REAL DEFAULT 0, created_at TEXT DEFAULT (datetime('now')), UNIQUE(sales_user_id, year, month))`,
    `CREATE TABLE IF NOT EXISTS emr_records (id TEXT PRIMARY KEY, customer_id TEXT NOT NULL, order_id TEXT, gender TEXT, age INTEGER, phone TEXT, visit_type TEXT DEFAULT '复诊', height REAL DEFAULT 0, weight REAL DEFAULT 0, formula_type TEXT DEFAULT '', dosage_days INTEGER DEFAULT 0, chief_complaint TEXT DEFAULT '', sections TEXT DEFAULT '[]', tongue_photos TEXT DEFAULT '', lab_reports TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS promotion_adds (id TEXT PRIMARY KEY, sales_user_id TEXT NOT NULL, wechat TEXT, add_count INTEGER DEFAULT 0, added_at TEXT DEFAULT (datetime('now')), created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS promotion_daily (id TEXT PRIMARY KEY, user_id TEXT, date TEXT, impressions INTEGER DEFAULT 0, clicks INTEGER DEFAULT 0, spend REAL DEFAULT 0, followers INTEGER DEFAULT 0, cost_per_follower REAL DEFAULT 0, department_name TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS promotion_follows (id TEXT PRIMARY KEY, user_id TEXT, date TEXT, wechat_id TEXT, followers INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS operation_logs (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, user_name TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, target_id TEXT DEFAULT '', detail TEXT DEFAULT '', ip TEXT DEFAULT '', user_agent TEXT DEFAULT '', browser TEXT DEFAULT '', location TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS captcha_codes (id TEXT PRIMARY KEY, code TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')))`,
  ];

  tables.forEach(t => db.run(t));
  console.log(`✅ ${tables.length} 张表就绪`);

  // 创建默认管理员（仅在不存在时）
  const exists = db.exec("SELECT id FROM users WHERE username='admin'");
  if (exists.length === 0 || exists[0].values.length === 0) {
    const hash = await bcrypt.hash("admin123", 10);
    db.run("INSERT INTO users (id, name, username, password_hash, role, status, created_at, updated_at) VALUES (?,?,?,?,?,?,datetime('now'),datetime('now'))", ["admin001", "管理员", "admin", hash, "admin", "active"]);
    console.log("👤 管理员账号已创建: admin / admin123");
  } else {
    console.log("👤 管理员账号已存在，跳过");
  }

  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
  console.log("💾 数据库已保存到 dev.db");
  db.close();
}

seed().catch(e => { console.error("❌", e.message); process.exit(1); });
