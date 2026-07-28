import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";
import { logOperation } from "@/lib/log";

export async function GET() {
  const db = await getDb();
  const now = new Date();

  const targets = db.prepare(`
    SELECT t.*, u.name as sales_name,
      (SELECT COUNT(*) FROM orders WHERE sales_user_id = t.sales_user_id AND strftime('%Y', created_at) = CAST(t.year AS TEXT) AND strftime('%m', created_at) = CAST(SUBSTR('0'||t.month, -2) AS TEXT) AND status != '已取消') as actual_orders,
      (SELECT COALESCE(SUM(amount), 0) FROM orders WHERE sales_user_id = t.sales_user_id AND strftime('%Y', created_at) = CAST(t.year AS TEXT) AND strftime('%m', created_at) = CAST(SUBSTR('0'||t.month, -2) AS TEXT) AND status != '已取消') as actual_amount
    FROM sales_targets t JOIN users u ON t.sales_user_id = u.id
    WHERE t.year = ? AND t.month = ?
    ORDER BY u.name
  `).all(now.getFullYear(), now.getMonth() + 1) as any[];

  return NextResponse.json(targets.map((t: any) => ({
    id: t.id, salesName: t.sales_name, year: t.year, month: t.month,
    targetOrders: t.target_orders, targetAmount: t.target_amount,
    actualOrders: t.actual_orders, actualAmount: t.actual_amount,
    orderRate: t.target_orders > 0 ? Math.round(t.actual_orders / t.target_orders * 100) : 0,
    amountRate: t.target_amount > 0 ? Math.round(t.actual_amount / t.target_amount * 100) : 0,
  })));
}

export async function POST(req: NextRequest) {
  const db = await getDb(); const user = await getCurrentUser();
  const body = await req.json();
  const id = "t" + Date.now().toString(36);
  db.prepare(`INSERT OR REPLACE INTO sales_targets (id, sales_user_id, year, month, target_orders, target_amount)
    VALUES (?, ?, ?, ?, ?, ?)`).run(id, body.salesUserId, body.year, body.month, body.targetOrders, body.targetAmount);
  await logOperation(user.id||"", user.name||"", "设定目标", "目标", id, `${body.targetOrders}单/¥${body.targetAmount}`);
  return NextResponse.json({ success: true });
}
