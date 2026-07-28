import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";
import { logOperation } from "@/lib/log";

export async function GET() {
  const db = await getDb();
  db.exec(`CREATE TABLE IF NOT EXISTS wechat_accounts (id TEXT PRIMARY KEY, user_id TEXT, wechat_id TEXT NOT NULL, wechat_name TEXT, status TEXT DEFAULT 'active', created_at TEXT DEFAULT (datetime('now')))`);
  const data = db.prepare("SELECT w.*, u.name as user_name, p.name as promo_name FROM wechat_accounts w LEFT JOIN users u ON w.user_id = u.id LEFT JOIN users p ON w.promotion_user_id = p.id ORDER BY CASE w.wx_type WHEN 'enterprise' THEN 1 ELSE 2 END, w.created_at DESC").all();
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const db = await getDb(); const user = await getCurrentUser();
  if (!user.isAdmin) return NextResponse.json({error:"无权限"},{status:403});
  const body = await req.json();
  const id = "wx" + Date.now().toString(36);
  db.prepare("INSERT INTO wechat_accounts (id, user_id, wechat_id, wechat_name, wx_type, promotion_user_id) VALUES (?,?,?,?,?,?)").run(id, body.userId, body.wechatId, body.wechatName||"", body.wxType||"personal", body.promotionUserId||"");
  await logOperation(user.id||"", user.name||"", "添加微信", "微信号", id, `微信号: ${body.wechatId}`);
  return NextResponse.json({success:true});
}

export async function PUT(req: NextRequest) {
  const db = await getDb(); const user = await getCurrentUser();
  if (!user.isAdmin) return NextResponse.json({error:"无权限"},{status:403});
  const body = await req.json();
  if (body.status) {
    db.prepare("UPDATE wechat_accounts SET status=? WHERE id=?").run(body.status, body.id);
  } else {
    db.prepare("UPDATE wechat_accounts SET user_id=?, wechat_id=?, wechat_name=?, promotion_user_id=?, wx_type=? WHERE id=?")
      .run(body.userId, body.wechatId, body.wechatName||"", body.promotionUserId||"", body.wxType||"personal", body.id);
  }
  return NextResponse.json({success:true});
}

export async function DELETE(req: NextRequest) {
  const db = await getDb(); const user = await getCurrentUser();
  if (!user.isAdmin) return NextResponse.json({error:"无权限"},{status:403});
  const { searchParams } = new URL(req.url);
  const wid = searchParams.get("id");
  db.prepare("DELETE FROM wechat_accounts WHERE id = ?").run(wid);
  db.prepare("DELETE FROM department_wechats WHERE wechat_id = ?").run(wid);
  return NextResponse.json({success:true});
}
