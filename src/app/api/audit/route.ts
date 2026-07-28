import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  try {
    const db = await getDb();
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "";
    let where = "WHERE 1=1"; const params: any[] = [];
    if (type) { where += " AND type=?"; params.push(type); }
    const data = db.prepare(`SELECT * FROM audit_records ${where} ORDER BY created_at DESC`).all(...params);
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const db = await getDb(); const user = await getCurrentUser();
    const body = await req.json();
    const id = "ar" + Date.now().toString(36);
    db.prepare("INSERT INTO audit_records (id,order_id,customer_name,status,total_amount,payment,deposit_amount,reason,submitter,type,created_at) VALUES (?,?,?,'待审核',?,?,?,?,?,?,datetime('now'))")
      .run(id, body.orderId, body.customerName || "", body.amount || 0, body.payment || "", body.deposit || 0, body.reason || "", user.name, body.type || "改价");
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const db = await getDb(); const user = await getCurrentUser();
    const body = await req.json();
    if (body.action === "approve") {
      const audit = db.prepare("SELECT * FROM audit_records WHERE id=?").get(body.id) as any;
      if (audit) {
        const bal = audit.payment === "订金" ? audit.total_amount - (audit.deposit_amount || 0) : 0;
        db.prepare("UPDATE orders SET amount=?, deposit=?, balance=?, payment=? WHERE id=?")
          .run(audit.total_amount, audit.deposit_amount || 0, bal, audit.payment || "全款", audit.order_id);
      }
      db.prepare("UPDATE audit_records SET status='已处理', reviewed_by=? WHERE id=?").run(user.name, body.id);
    } else if (body.action === "reject") {
      db.prepare("UPDATE audit_records SET status='已驳回', reviewed_by=? WHERE id=?").run(user.name, body.id);
    }
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
