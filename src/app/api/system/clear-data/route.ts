import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";

// 需要清理的业务数据表
const CLEAR_TABLES = [
  "customers",
  "orders",
  "shipments",
  "service_orders",
  "audit_records",
  "follow_up_records",
  "emr_records",
  "promotion_adds",
  "promotion_daily",
  "promotion_follows",
];

// 绝对不碰的表
const PROTECTED = [
  "users", "departments", "department_users", "department_wechats",
  "wechat_accounts", "operation_logs", "accounts", "captcha_codes",
  "sales_targets",
];

export async function POST(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  if (!user.isAdmin) return NextResponse.json({ error: "仅管理员可操作" }, { status: 403 });

  const body = await req.json();
  const confirm = body.confirm;
  if (confirm !== "确认清除") {
    return NextResponse.json({ error: "请输入正确的确认文本" }, { status: 400 });
  }

  const results: any[] = [];
  for (const table of CLEAR_TABLES) {
    try {
      const info = db.prepare(`SELECT COUNT(*) as c FROM ${table}`).get() as any;
      const count = info?.c || 0;
      db.prepare(`DELETE FROM ${table}`).run();
      results.push({ table, deleted: count });
    } catch {
      results.push({ table, deleted: 0, note: "表不存在或已空" });
    }
  }

  return NextResponse.json({ success: true, results });
}

export async function GET() {
  const db = await getDb();
  const user = await getCurrentUser();
  if (!user.isAdmin) return NextResponse.json({ error: "仅管理员可操作" }, { status: 403 });

  // 预览：显示各表当前记录数
  const preview: any[] = [];
  const allTables = [...CLEAR_TABLES, ...PROTECTED];
  for (const table of allTables) {
    try {
      const info = db.prepare(`SELECT COUNT(*) as c FROM ${table}`).get() as any;
      preview.push({ table, count: info?.c || 0, action: CLEAR_TABLES.includes(table) ? "清除" : "保留" });
    } catch {
      preview.push({ table, count: 0, action: CLEAR_TABLES.includes(table) ? "清除(表不存在)" : "保留" });
    }
  }

  return NextResponse.json({ preview, confirmText: "确认清除" });
}
