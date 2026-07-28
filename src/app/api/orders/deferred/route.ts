import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const db = await getDb();
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") || "1");
  const pageSize = parseInt(searchParams.get("pageSize") || "15");
  const keyword = searchParams.get("keyword") || "";

  let where = "WHERE o.defer_reason IS NOT NULL";
  const params: any[] = [];

  if (keyword) {
    where += " AND (o.order_no LIKE ? OR c.name LIKE ?)";
    const kw = `%${keyword}%`;
    params.push(kw, kw);
  }

  const total = (db.prepare(`SELECT COUNT(*) as c FROM orders o LEFT JOIN customers c ON o.customer_id = c.id ${where}`).get(...params) as any).c;
  const offset = (page - 1) * pageSize;

  const orders = db.prepare(`
    SELECT o.*, c.name as customer_name, c.phone as customer_phone,
           u.name as sales_name, d.name as department_name
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN users u ON o.sales_user_id = u.id
    LEFT JOIN departments d ON o.department_id = d.id
    ${where}
    ORDER BY o.deferred_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, pageSize, offset) as any[];

  return NextResponse.json({
    total,
    page,
    pageSize,
    data: orders.map((o) => ({
      id: o.id,
      orderNo: o.order_no,
      customerName: o.customer_name,
      customerPhone: o.customer_phone,
      salesName: o.sales_name || "",
      departmentName: o.department_name || "",
      orderType: o.order_type,
      amount: o.amount,
      deposit: o.deposit,
      balance: o.balance,
      payment: o.payment,
      status: o.status,
      shippingStatus: o.shipping_status,
      courier: o.courier,
      remark: o.remark,
      deferReason: o.defer_reason,
      deferredAt: o.deferred_at,
      createdAt: o.created_at,
    })),
  });
}
