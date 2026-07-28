import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";
import { logOperation } from "@/lib/log";
import { safePage } from "@/lib/pagination";

export async function GET(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);
  const { page, pageSize } = safePage(searchParams.get("page"), searchParams.get("pageSize"));
  const status = searchParams.get("status") || "";
  const keyword = searchParams.get("keyword") || "";
  const payment = searchParams.get("payment") || "";
  const orderType = searchParams.get("orderType") || "";
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";
  const shippingStatus = searchParams.get("shippingStatus") || "";

  let where = "WHERE 1=1";
  const params: any[] = [];

  // 销售只能看自己的订单
  if (!user.isAdmin && user.id) {
    where += " AND o.sales_user_id = ?"; params.push(user.id);
  }

  if (status) { where += " AND o.status = ?"; params.push(status); }
  if (payment) { where += " AND o.payment = ?"; params.push(payment); }
  if (orderType) { where += " AND o.order_type = ?"; params.push(orderType); }
  if (shippingStatus) { where += " AND o.shipping_status = ?"; params.push(shippingStatus); }
  if (keyword) {
    where += " AND (o.order_no LIKE ? OR c.name LIKE ? OR c.phone LIKE ?)";
    const kw = `%${keyword}%`; params.push(kw, kw, kw);
  }
  if (startDate) { where += " AND o.created_at >= ?"; params.push(startDate); }
  if (endDate) { where += " AND o.created_at <= ?"; params.push(endDate + "T23:59:59"); }

  const { c: total } = db.prepare(`SELECT COUNT(*) as c FROM orders o LEFT JOIN customers c ON o.customer_id = c.id ${where}`).get(...params) as any;
  const orders = db.prepare(`
    SELECT o.*, c.name as customer_name, c.phone as customer_phone, c.address as customer_address,
           u.name as sales_name, COALESCE(o.department_name, d.name) as department_name
    FROM orders o LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN users u ON o.sales_user_id = u.id LEFT JOIN departments d ON o.department_id = d.id
    ${where} ORDER BY o.created_at DESC LIMIT ? OFFSET ?
  `).all(...params, pageSize, (page - 1) * pageSize) as any[];

  return NextResponse.json({
    total, page, pageSize,
    data: orders.map((o: any) => ({
      id: o.id, customerId: o.customer_id, orderNo: o.order_no, customerName: o.customer_name,
      customerPhone: o.customer_phone, salesName: o.sales_name || "", departmentName: o.department_name || "",
      orderType: o.order_type, amount: o.amount, deposit: o.deposit, balance: o.balance,
      payment: o.payment, status: o.status, shippingStatus: o.shipping_status,
      courier: o.courier, trackingNo: o.tracking_no,
      doctorName: o.doctor_name, prescription: o.prescription, remark: o.remark,
      visitStatus: o.visit_status, channel: o.channel, isUrgent: !!o.is_urgent, exported: !!o.exported, wechatId: o.wechat_id,
      screenshotUrl: o.payment_screenshot,
      createdAt: o.created_at, customerAddress: o.customer_address,
    })),
  });
}

export async function POST(req: NextRequest) {
  const db = await getDb();
  const body = await req.json();
  const user = await getCurrentUser();

  const id = "ord" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const orderNo = body.orderNo || "MY-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2,5).toUpperCase();
  const deposit = Number(body.deposit) || 0;
  const amount = Number(body.amount) || 0;
  const balance = body.payment === "订金" ? amount - deposit : 0;

  // 查科室名称
  const deptName = body.departmentId ? (db.prepare("SELECT name FROM departments WHERE id=?").get(body.departmentId) as any)?.name || body.departmentId : "";

  await logOperation(user.id || "", user.name || "", "创建订单", "订单", id, `订单号: ${orderNo}, 金额: ¥${amount}`);

  db.prepare(`INSERT INTO orders (id, order_no, customer_id, sales_user_id, department_id, department_name,
    order_type, amount, deposit, balance, payment, status, shipping_status,
    courier, doctor_name, prescription, remark, channel, wechat_id, payment_screenshot, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '待审核', '未发货', ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`)
    .run(id, orderNo, body.customerId, body.salesUserId || user.id, body.departmentId || null, deptName,
      body.orderType || "新购", amount, deposit, balance, body.payment || "全款",
      body.courier || "", body.doctorName || "", body.prescription || "", body.remark || "",
      body.channel || "", body.wechatId || "", body.screenshotUrl || "");

  return NextResponse.json({ success: true, id, orderNo });
}
