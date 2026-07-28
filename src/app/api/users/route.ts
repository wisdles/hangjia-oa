import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";
import { logOperation } from "@/lib/log";
import bcrypt from "bcryptjs";

export async function GET(req: NextRequest) {
  const db = await getDb();
  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all");

  if (all === "1") {
    // 管理员获取所有用户（含敏感信息）
    const users = db.prepare("SELECT id, name, username, role, phone, status, created_at FROM users ORDER BY created_at DESC").all();
    return NextResponse.json(users);
  }

  // 公开接口：只返回销售 ID 和姓名
  const users = db.prepare("SELECT id, name FROM users WHERE status = 'active' AND role = 'sales' ORDER BY name").all();
  return NextResponse.json(users);
}

export async function POST(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  if (!user.isAdmin) return NextResponse.json({ error: "无权限" }, { status: 403 });

  const body = await req.json();
  const id = "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const hash = await bcrypt.hash(body.password, 10);

  db.prepare(`INSERT INTO users (id, name, username, password_hash, role, phone, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'active', datetime('now'), datetime('now'))`)
    .run(id, body.name, body.username, hash, body.role || "sales", body.phone || "");

  await logOperation(user.id||"", user.name||"", "创建用户", "用户", id, `姓名: ${body.name}, 角色: ${body.role||"sales"}`);
  return NextResponse.json({ success: true, id });
}

export async function PUT(req: NextRequest) {
  const db = await getDb(); const user = await getCurrentUser();
  if (!user.isAdmin) return NextResponse.json({ error: "无权限" }, { status: 403 });
  const body = await req.json();
  const fields: string[] = []; const vals: any[] = [];
  const map: Record<string,string> = { name:"name", username:"username", role:"role", phone:"phone", status:"status", promoDir:"promo_dir", password:"password_hash" };
  for (const [k, col] of Object.entries(map)) {
    const v = (body as any)[k];
    if (v !== undefined) {
      if (k === "password") { if (v) { const h = await bcrypt.hash(v, 10); fields.push(col+"=?"); vals.push(h); } }
      else { fields.push(col+"=?"); vals.push(v); }
    }
  }
  if (fields.length === 0) return NextResponse.json({ error: "无有效字段" }, { status: 400 });
  vals.push(body.id);
  db.prepare(`UPDATE users SET ${fields.join(",")} WHERE id=?`).run(...vals);
  await logOperation(user.id||"", user.name||"", "编辑用户", "用户", body.id, `姓名: ${body.name}`);
  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  if (!user.isAdmin) return NextResponse.json({ error: "无权限" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "缺少 id" }, { status: 400 });

  db.prepare("UPDATE users SET status='inactive' WHERE id = ?").run(id);
  await logOperation(user.id||"", user.name||"", "删除用户", "用户", id);
  return NextResponse.json({ success: true });
}
