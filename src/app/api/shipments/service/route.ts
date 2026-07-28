import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const db = await getDb();
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page")||"1");
  const pageSize = parseInt(searchParams.get("pageSize")||"15");

  // 确保表存在
  db.exec(`CREATE TABLE IF NOT EXISTS service_orders (
    id TEXT PRIMARY KEY, order_id TEXT NOT NULL, order_no TEXT, customer_name TEXT,
    audit_opinion TEXT, refund_amount REAL DEFAULT 0, status TEXT DEFAULT '审核通过',
    customer_expect TEXT, problem_desc TEXT, applicant TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  const { c: total } = db.prepare("SELECT COUNT(*) as c FROM service_orders").get() as any;
  const data = db.prepare("SELECT * FROM service_orders ORDER BY created_at DESC LIMIT ? OFFSET ?").all(pageSize, (page-1)*pageSize) as any[];

  // 如果没有服务单数据，用 shipment 记录代替显示
  if (!data.length) {
    const sh = db.prepare("SELECT s.*, o.order_no FROM shipments s LEFT JOIN orders o ON s.order_id = o.id ORDER BY s.created_at DESC LIMIT ? OFFSET ?").all(pageSize, (page-1)*pageSize) as any[];
    const totalSh = db.prepare("SELECT COUNT(*) as c FROM shipments").get() as any;
    return NextResponse.json({
      total: totalSh.c, page, pageSize,
      data: sh.map(s=>({id:s.id,orderNo:s.order_no||"",customerName:s.receiver_name,refundAmount:0,status:"已发货",customerExpect:"",problemDesc:"",applicant:"",createdAt:s.created_at}))
    });
  }

  return NextResponse.json({ total, page, pageSize, data });
}
