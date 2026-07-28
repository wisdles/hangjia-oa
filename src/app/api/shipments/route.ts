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
  const type = searchParams.get("type") || "";

  let where = "WHERE 1=1"; const params: any[] = [];
  if (!user.isAdmin && user.id) { where += " AND o.sales_user_id = ?"; params.push(user.id); }
  if (type === "pending") { where += " AND s.status = '已发货'"; }

  const { c: total } = db.prepare(`SELECT COUNT(*) as c FROM shipments s LEFT JOIN orders o ON s.order_id = o.id ${where}`).get(...params) as any;
  const data = db.prepare(`
    SELECT s.*, o.order_no, o.order_type, o.amount as order_amount, o.sales_user_id
    FROM shipments s LEFT JOIN orders o ON s.order_id = o.id
    ${where} ORDER BY s.created_at DESC LIMIT ? OFFSET ?
  `).all(...params, pageSize, (page - 1) * pageSize) as any[];

  return NextResponse.json({
    total, page, pageSize,
    data: data.map(s => ({
      id: s.id, shipmentNo: s.shipment_no, orderNo: s.order_no, orderId: s.order_id,
      receiverName: s.receiver_name, receiverPhone: s.receiver_phone,
      courier: s.courier, trackingNo: s.tracking_no, isInsured: !!s.is_insured,
      insuredAmount: s.insured_amount, status: s.status, shippedAt: s.shipped_at,
      createdAt: s.created_at, orderType: s.order_type, orderAmount: s.order_amount,
      operatorRemark: s.operator_remark,
    })),
  });
}

export async function PUT(req: NextRequest) {
  const db = await getDb(); const body = await req.json();
  db.prepare("UPDATE shipments SET courier=?, tracking_no=?, receiver_name=?, receiver_phone=?, receiver_address=?, operator_remark=? WHERE id=?")
    .run(body.courier||"", body.trackingNo||"", body.receiverName||"", body.receiverPhone||"", body.receiverAddress||"", body.operatorRemark||"", body.id);
  return NextResponse.json({success:true});
}

export async function POST(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  if (!user.id) return NextResponse.json({ error: "未登录" }, { status: 401 });
  const body = await req.json();
  const id = "sh" + Date.now().toString(36);
  const shipmentNo = new Date().toISOString().replace(/[-:T.]/g, "").slice(0, 17) + Math.random().toString(36).slice(2, 6);

  db.prepare(`INSERT INTO shipments (id, order_id, shipment_no, receiver_name, receiver_phone, receiver_address, delivery_time, courier, tracking_no, is_insured, insured_amount, delivery_fee, status, product_name, spec, unit, unit_price, quantity, ship_qty, operator_remark, warehouse, department, shipped_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '已发货', ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`)
    .run(id, body.orderId, shipmentNo, body.receiverName, body.receiverPhone, body.receiverAddress,
      body.deliveryTime || "", body.courier || "京东", body.trackingNo || "", body.isInsured ? 1 : 0,
      body.insuredAmount || 0, body.deliveryFee || 0, body.productName || "", body.spec || "", body.unit || "",
      body.unitPrice || 0, body.quantity || 0, body.shipQty || 0, body.operatorRemark || "", body.warehouse || "", body.department || "");

  // 更新订单状态
  if (body.orderId) {
    db.prepare("UPDATE orders SET shipping_status = '已发货', ship_status = '已配货', tracking_no = ? WHERE id = ?")
      .run(body.trackingNo || "", body.orderId);
  }

  await logOperation(user.id||"", user.name||"", "生成发货单", "发货", id, `发货单号: ${shipmentNo}`);
  return NextResponse.json({ success: true, id, shipmentNo });
}
