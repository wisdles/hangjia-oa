import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";
import bcrypt from "bcryptjs";

export async function PUT(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  if (!user.id) return NextResponse.json({ error: "未登录" }, { status: 401 });

  const { oldPassword, newPassword } = await req.json();

  // 验证旧密码
  const row = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(user.id) as any;
  if (!row) return NextResponse.json({ error: "用户不存在" }, { status: 404 });

  const valid = await bcrypt.compare(oldPassword, row.password_hash);
  if (!valid) return NextResponse.json({ error: "当前密码错误" }, { status: 400 });

  // 更新密码
  const newHash = await bcrypt.hash(newPassword, 10);
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(newHash, user.id);

  return NextResponse.json({ success: true });
}
