import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") || "1");
  const pageSize = parseInt(searchParams.get("pageSize") || "15");

  let where = "WHERE 1=1"; const params: any[] = [];
  if (!user.isAdmin && user.id) { where += " AND f.sales_user_id = ?"; params.push(user.id); }

  const { c: total } = db.prepare(`SELECT COUNT(*) as c FROM follow_up_records f ${where}`).get(...params) as any;
  const records = db.prepare(`
    SELECT f.*, c.name as customer_name, u.name as sales_name
    FROM follow_up_records f
    JOIN customers c ON f.customer_id = c.id
    JOIN users u ON f.sales_user_id = u.id
    ${where} ORDER BY f.created_at DESC LIMIT ? OFFSET ?
  `).all(...params, pageSize, (page - 1) * pageSize) as any[];

  return NextResponse.json({
    total, page, pageSize,
    data: records.map((r: any) => ({
      id: r.id, customerName: r.customer_name, salesName: r.sales_name,
      content: r.content, nextAt: r.next_at, createdAt: r.created_at,
    })),
  });
}

export async function POST(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  const body = await req.json();
  const id = "f" + Date.now().toString(36);
  db.prepare("INSERT INTO follow_up_records (id, customer_id, sales_user_id, content, next_at) VALUES (?, ?, ?, ?, ?)")
    .run(id, body.customerId, body.salesUserId || user.id, body.content, body.nextAt || null);
  return NextResponse.json({ success: true, id });
}
