import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";
import { logOperation } from "@/lib/log";

export async function GET(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") || "1");
  const pageSize = parseInt(searchParams.get("pageSize") || "15");
  const name = searchParams.get("name") || "";
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";

  let where = "WHERE 1=1"; const params: any[] = [];
  if (!user.isAdmin && user.id) { where += " AND pa.sales_user_id = ?"; params.push(user.id); }
  if (name) { where += " AND u.name LIKE ?"; params.push(`%${name}%`); }
  if (startDate) { where += " AND pa.added_at >= ?"; params.push(startDate); }
  if (endDate) { where += " AND pa.added_at <= ?"; params.push(endDate + "T23:59:59"); }

  const { c: total } = db.prepare(`SELECT COUNT(*) as c FROM promotion_adds pa JOIN users u ON pa.sales_user_id = u.id ${where}`).get(...params) as any;

  // 汇总统计
  const summary = db.prepare(`SELECT COALESCE(SUM(pa.add_count), 0) as total_adds, COUNT(*) as total_records, COUNT(DISTINCT pa.sales_user_id) as total_sales FROM promotion_adds pa JOIN users u ON pa.sales_user_id = u.id ${where}`).get(...params) as any;

  const adds = db.prepare(`
    SELECT pa.*, u.name as sales_name FROM promotion_adds pa JOIN users u ON pa.sales_user_id = u.id
    ${where} ORDER BY pa.added_at DESC LIMIT ? OFFSET ?
  `).all(...params, pageSize, (page - 1) * pageSize) as any[];

  return NextResponse.json({
    total, page, pageSize,
    summary: { totalAdds: summary.total_adds, totalRecords: summary.total_records, totalSales: summary.total_sales },
    data: adds.map((a: any) => ({
      id: a.id, salesName: a.sales_name, wechat: a.wechat,
      addCount: a.add_count, addedAt: a.added_at,
    })),
  });
}

export async function POST(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  const body = await req.json();
  const id = "pa" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  db.prepare("INSERT INTO promotion_adds (id, sales_user_id, wechat, add_count, added_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))")
    .run(id, body.salesUserId || user.id, body.wechat || "", body.addCount || 0, body.addedAt || new Date().toISOString().split("T")[0]);

  await logOperation(user.id || "", user.name || "", "推广加人", "加人", id, `+${body.addCount}人`);
  return NextResponse.json({ success: true, id });
}

export async function PUT(req: NextRequest) {
  const db = await getDb(); const user = await getCurrentUser();
  if (!user.isAdmin) return NextResponse.json({ error: "无权限" }, { status: 403 });
  const body = await req.json();
  db.prepare("UPDATE promotion_adds SET wechat = ?, add_count = ?, added_at = ? WHERE id = ?")
    .run(body.wechat || "", body.addCount || 0, body.addedAt || "", body.id);
  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  const db = await getDb(); const user = await getCurrentUser();
  if (!user.isAdmin) return NextResponse.json({ error: "无权限" }, { status: 403 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  db.prepare("DELETE FROM promotion_adds WHERE id = ?").run(id);
  return NextResponse.json({ success: true });
}
