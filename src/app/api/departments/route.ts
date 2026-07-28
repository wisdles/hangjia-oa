import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";

function ensureTables(db: any) {
  db.exec(`CREATE TABLE IF NOT EXISTS department_users (
    department_id TEXT NOT NULL, user_id TEXT NOT NULL,
    PRIMARY KEY (department_id, user_id)
  )`);
  db.exec(`CREATE TABLE IF NOT EXISTS department_wechats (
    department_id TEXT NOT NULL, wechat_id TEXT NOT NULL,
    PRIMARY KEY (department_id, wechat_id)
  )`);
}

export async function GET() {
  try {
    const db = await getDb();
    ensureTables(db);
    const depts = db.prepare("SELECT * FROM departments WHERE status='active' ORDER BY name").all();
    const allWechats = db.prepare("SELECT w.*, u.name as user_name FROM wechat_accounts w LEFT JOIN users u ON w.user_id = u.id WHERE w.status='active'").all() as any[];
    const wechatMap = new Map(allWechats.map((w: any) => [w.id, w]));
    const allUsers = db.prepare("SELECT id, name, role FROM users").all() as any[];
    const userMap = new Map(allUsers.map((u: any) => [u.id, u]));
    const userRows = db.prepare("SELECT * FROM department_users").all() as any[];
    const wechatRows = db.prepare("SELECT * FROM department_wechats").all() as any[];

    const result = depts.map((d: any) => {
      const linkedUserIds = userRows.filter((r: any) => r.department_id === d.id).map((r: any) => r.user_id);
      const linkedWxIds = wechatRows.filter((r: any) => r.department_id === d.id).map((r: any) => r.wechat_id);
      return {
        ...d,
        user_ids: linkedUserIds,
        users: linkedUserIds.map((id: string) => userMap.get(id)).filter(Boolean),
        wechat_ids: linkedWxIds,
        wechats: linkedWxIds.map((id: string) => wechatMap.get(id)).filter(Boolean),
      };
    });
    return NextResponse.json(result);
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "查询失败" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const db = await getDb(); const user = await getCurrentUser();
    if (!user.isAdmin) return NextResponse.json({ error: "无权限" }, { status: 403 });
    ensureTables(db);
    const body = await req.json();
    const id = "dept" + Date.now().toString(36);
    db.prepare("INSERT INTO departments (id,name,code,promotion_name,status,created_at,updated_at) VALUES (?,?,?,?,'active',datetime('now'),datetime('now'))").run(id, body.name, id, body.promotionName || "");
    if (body.userIds && body.userIds.length > 0) {
      const insert = db.prepare("INSERT OR IGNORE INTO department_users (department_id, user_id) VALUES (?, ?)");
      for (const uid of body.userIds) { insert.run(id, uid); }
    }
    if (body.wechatIds && body.wechatIds.length > 0) {
      const insert = db.prepare("INSERT OR IGNORE INTO department_wechats (department_id, wechat_id) VALUES (?, ?)");
      for (const wid of body.wechatIds) { insert.run(id, wid); }
    }
    return NextResponse.json({ success: true, id });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "添加失败" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const db = await getDb(); const user = await getCurrentUser();
    if (!user.isAdmin) return NextResponse.json({ error: "无权限" }, { status: 403 });
    ensureTables(db);
    const body = await req.json();
    const sets = []; const params: any[] = [];
    if (body.name !== undefined) { sets.push("name=?"); params.push(body.name); }
    if (body.promotionName !== undefined) { sets.push("promotion_name=?"); params.push(body.promotionName); }
    if (sets.length > 0) { params.push(body.id); db.prepare(`UPDATE departments SET ${sets.join(",")} WHERE id=?`).run(...params); }
    if (body.userIds !== undefined) {
      db.prepare("DELETE FROM department_users WHERE department_id=?").run(body.id);
      if (body.userIds.length > 0) {
        const insert = db.prepare("INSERT OR IGNORE INTO department_users (department_id, user_id) VALUES (?, ?)");
        for (const uid of body.userIds) { insert.run(body.id, uid); }
      }
    }
    if (body.wechatIds !== undefined) {
      db.prepare("DELETE FROM department_wechats WHERE department_id=?").run(body.id);
      if (body.wechatIds.length > 0) {
        const insert = db.prepare("INSERT OR IGNORE INTO department_wechats (department_id, wechat_id) VALUES (?, ?)");
        for (const wid of body.wechatIds) { insert.run(body.id, wid); }
      }
    }
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "更新失败" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const db = await getDb(); const user = await getCurrentUser();
    if (!user.isAdmin) return NextResponse.json({ error: "无权限" }, { status: 403 });
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    db.prepare("UPDATE departments SET status='inactive' WHERE id=?").run(id);
    db.prepare("DELETE FROM department_users WHERE department_id=?").run(id);
    db.prepare("DELETE FROM department_wechats WHERE department_id=?").run(id);
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "删除失败" }, { status: 500 });
  }
}
