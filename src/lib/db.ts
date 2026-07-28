import initSqlJs, { Database as SqlJsDatabase, SqlJsStatic } from "sql.js";
import fs from "fs";
import path from "path";

const DB_PATH = path.join(process.cwd(), "dev.db");

let SQL: SqlJsStatic | null = null;
let db: SqlJsDatabase | null = null;

async function getSql() {
  if (!SQL) {
    SQL = await initSqlJs({
      locateFile: (file: string) => require("path").join(process.cwd(), "node_modules", "sql.js", "dist", file),
    });
  }
  return SQL;
}

// 包装类，兼容原 better-sqlite3 API
class DbWrapper {
  private db: SqlJsDatabase;
  constructor(db: SqlJsDatabase) { this.db = db; }

  exec(sql: string) { this.db.run(sql); return this; }

  prepare(sql: string) {
    // 提取参数占位符
    const paramNames: string[] = [];
    const cleanSql = sql;

    return {
      run: (...params: any[]) => {
        this.db.run(cleanSql, params);
        this.saveToDisk();
        return { changes: this.db.getRowsModified() };
      },
      get: (...params: any[]) => {
        const stmt = this.db.prepare(cleanSql);
        if (params.length > 0) stmt.bind(params);
        const result: any = {};
        if (stmt.step()) {
          const cols = stmt.getColumnNames();
          const vals = stmt.get();
          cols.forEach((c, i) => { result[c] = vals[i]; });
        }
        stmt.free();
        return result;
      },
      all: (...params: any[]) => {
        const stmt = this.db.prepare(cleanSql);
        if (params.length > 0) stmt.bind(params);
        const results: any[] = [];
        while (stmt.step()) {
          const cols = stmt.getColumnNames();
          const vals = stmt.get();
          const row: any = {};
          cols.forEach((c, i) => { row[c] = vals[i]; });
          results.push(row);
        }
        stmt.free();
        return results;
      },
    };
  }

  close() { this.db.close(); }

  private saveToDisk() {
    try {
      const data = this.db.export();
      const buffer = Buffer.from(data);
      fs.writeFileSync(DB_PATH, buffer);
    } catch (e) {
      // 保存失败不影响查询
    }
  }
}

let wrapper: DbWrapper | null = null;

export function invalidateDb() { wrapper = null; }

export async function getDb(): Promise<DbWrapper> {
  if (wrapper) return wrapper;

  const sql = await getSql();

  // 从磁盘加载已有数据库，不存在则创建
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    const u8 = new Uint8Array(buffer);
    wrapper = new DbWrapper(new sql.Database(u8));
  } else {
    wrapper = new DbWrapper(new sql.Database());
  }

  // 基础设置
  wrapper.exec("PRAGMA journal_mode=WAL");
  wrapper.exec("PRAGMA foreign_keys=OFF");

  return wrapper;
}

// 类型定义
export interface Department { id: string; name: string; code: string; status: string; created_at: string; updated_at: string; }
export interface User { id: string; name: string; username: string; email: string|null; password_hash: string; phone: string|null; role: string; department_id: string|null; avatar: string|null; status: string; created_at: string; updated_at: string; }
export interface Customer { id: string; name: string; phone: string|null; address: string|null; wechat: string|null; source: string|null; sales_user_id: string|null; created_at: string; updated_at: string; }
export interface Order { id: string; order_no: string; customer_id: string; sales_user_id: string|null; department_id: string|null; order_type: string; amount: number; deposit: number; balance: number; payment: string; status: string; shipping_status: string; courier: string|null; tracking_no: string|null; doctor_name: string|null; prescription: string|null; remark: string|null; defer_reason: string|null; deferred_at: string|null; repurchase_at: string|null; created_at: string; updated_at: string; }
