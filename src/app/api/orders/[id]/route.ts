import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";
import { logOperation } from "@/lib/log";

// PATCH: 状态操作（加急、审核、暂不发货等）
export async function PATCH(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  const { id, action } = await req.json();

  const actionNames: Record<string, string> = {
    defer: "暂不发货", cancelDefer: "取消暂不发货", urgent: "加急", cancelUrgent: "取消加急",
    approve: "审核通过", reject: "审核驳回", complete: "标记完成",
  };

  if (action === "defer") {
    db.prepare("UPDATE orders SET defer_reason = '手动标记', deferred_at = datetime('now') WHERE id = ?").run(id);
  } else if (action === "cancelDefer") {
    db.prepare("UPDATE orders SET defer_reason = NULL, deferred_at = NULL WHERE id = ?").run(id);
  } else if (action === "urgent") {
    db.prepare("UPDATE orders SET is_urgent = 1 WHERE id = ?").run(id);
  } else if (action === "cancelUrgent") {
    db.prepare("UPDATE orders SET is_urgent = 0 WHERE id = ?").run(id);
  } else if (action === "approve") {
    if (!user.isAdmin) return NextResponse.json({ error: "仅管理员可审核" }, { status: 403 });
    db.prepare("UPDATE orders SET status = '正常', reviewed_at = datetime('now'), reviewed_by = ? WHERE id = ?").run(user.name, id);
  } else if (action === "reject") {
    if (!user.isAdmin) return NextResponse.json({ error: "仅管理员可审核" }, { status: 403 });
    db.prepare("UPDATE orders SET status = '已取消', reviewed_at = datetime('now'), reviewed_by = ? WHERE id = ?").run(user.name, id);
  } else if (action === "complete") {
    if (!user.isAdmin) return NextResponse.json({ error: "仅管理员可操作" }, { status: 403 });
    db.prepare("UPDATE orders SET status = '已完成' WHERE id = ? AND status = '正常'").run(id);
  }

  await logOperation(user.id || "", user.name || "", actionNames[action] || action, "订单", id);
  return NextResponse.json({ success: true });
}

// PUT: 编辑订单字段
export async function PUT(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  const body = await req.json();
  const { id, ...fields } = body;
  if (!id) return NextResponse.json({ error: "缺少 id" }, { status: 400 });

  // 状态变更校验
  if (fields.status) {
    const transitions: Record<string,string[]> = { "待审核":["正常","已取消"], "正常":["已取消","已完成"], "已取消":[], "已完成":[] };
    const cur = db.prepare("SELECT status FROM orders WHERE id=?").get(id) as any;
    const allowed2 = transitions[cur?.status||""]||[];
    if (!allowed2.includes(fields.status)) {
      return NextResponse.json({ error: `不允许从"${cur?.status}"变更为"${fields.status}"` }, { status: 400 });
    }
  }

  const allowed = ["status", "shippingStatus", "courier", "trackingNo", "doctorName", "prescription", "remark", "amount", "deposit", "balance", "payment", "orderType", "channel", "visitStatus", "customerId", "departmentId", "exported"];
  const sets: string[] = []; const params: any[] = [];
  for (const [k, v] of Object.entries(fields)) {
    if (allowed.includes(k)) {
      const col = k.replace(/([A-Z])/g, "_$1").toLowerCase();
      sets.push(`${col} = ?`); params.push(v);
    }
  }
  if (sets.length === 0) return NextResponse.json({ error: "无有效字段" }, { status: 400 });

  params.push(id);
  db.prepare(`UPDATE orders SET ${sets.join(", ")} WHERE id = ?`).run(...params);
  await logOperation(user.id || "", user.name || "", "编辑订单", "订单", id);
  return NextResponse.json({ success: true });
}

// DELETE: 删除订单
export async function DELETE(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "缺少 id" }, { status: 400 });
  db.prepare("UPDATE orders SET status='已取消' WHERE id = ?").run(id);
  await logOperation(user.id || "", user.name || "", "取消订单", "订单", id);
  return NextResponse.json({ success: true });
}
