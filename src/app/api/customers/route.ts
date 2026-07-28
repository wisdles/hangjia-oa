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
  const keyword = searchParams.get("keyword") || "";

  let where = "WHERE c.active_status != 'inactive'"; const params: any[] = [];
  if (!user.isAdmin && user.id) { where += " AND c.sales_user_id = ?"; params.push(user.id); }
  if (keyword) { where += " AND (c.name LIKE ? OR c.phone LIKE ?)"; params.push(`%${keyword}%`, `%${keyword}%`); }

  const { c: total } = db.prepare(`SELECT COUNT(*) as c FROM customers c ${where}`).get(...params) as any;
  const customers = db.prepare(`
    SELECT c.*, u.name as sales_name,
      (SELECT COUNT(*) FROM orders WHERE customer_id = c.id) as order_count,
      (SELECT COALESCE(SUM(amount), 0) FROM orders WHERE customer_id = c.id) as total_amount
    FROM customers c LEFT JOIN users u ON c.sales_user_id = u.id
    ${where} ORDER BY c.created_at DESC LIMIT ? OFFSET ?
  `).all(...params, pageSize, (page - 1) * pageSize) as any[];

  return NextResponse.json({
    total, page, pageSize,
    data: customers.map((c: any) => ({
      id: c.id, name: c.name, phone: c.phone, address: c.address,
      wechat: c.wechat, source: c.source, salesName: c.sales_name,
      orderCount: c.order_count, totalAmount: c.total_amount, createdAt: c.created_at,
      gender: c.gender, age: c.age, birthday: c.birthday,
      province: c.province, city: c.city, district: c.district, street: c.street,
      level: c.level, activeStatus: c.active_status, customerType: c.customer_type,
      projectName: c.project_name,
    })),
  });
}

export async function POST(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  const body = await req.json();
  const id = "cu" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  db.prepare(`INSERT INTO customers (id, name, phone, wechat, source, sales_user_id, address, gender, age, birthday, province, city, district, street, level, active_status, customer_type, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`)
    .run(id, body.name||"", body.phone||"", body.wechat||"", body.source||"", body.salesUserId||user.id||"", body.address||"",
      body.gender||"", body.age||0, body.birthday||"", body.province||"", body.city||"", body.district||"", body.street||"",
      body.level||"", body.activeStatus||"", body.customerType||"");

  await logOperation(user.id || "", user.name || "", "创建客户", "客户", id, `姓名: ${body.name}`);
  return NextResponse.json({ success: true, id });
}

export async function PUT(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  const body = await req.json();
  const { id, ...fields } = body;
  if (!id) return NextResponse.json({ error: "缺少 id" }, { status: 400 });

  const allowed = ["name", "phone", "wechat", "source", "address", "salesUserId", "gender", "age", "birthday", "province", "city", "district", "street", "level", "activeStatus", "customerType"];
  const sets: string[] = []; const params: any[] = [];
  for (const [k, v] of Object.entries(fields)) {
    if (allowed.includes(k)) {
      const col = k.replace(/([A-Z])/g, "_$1").toLowerCase();
      sets.push(`${col} = ?`); params.push(v);
    }
  }
  if (sets.length === 0) return NextResponse.json({ error: "无有效字段" }, { status: 400 });

  params.push(id);
  sets.push("updated_at = datetime('now')");
  db.prepare(`UPDATE customers SET ${sets.join(", ")} WHERE id = ?`).run(...params);
  await logOperation(user.id || "", user.name || "", "编辑客户", "客户", id);
  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "缺少 id" }, { status: 400 });
  db.prepare("UPDATE customers SET active_status='inactive' WHERE id = ?").run(id);
  await logOperation(user.id || "", user.name || "", "删除客户", "客户", id);
  return NextResponse.json({ success: true });
}
