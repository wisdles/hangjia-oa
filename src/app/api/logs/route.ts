import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureLogTable } from "@/lib/log";

export async function GET(req: NextRequest) {
  const db = await getDb();
  ensureLogTable();

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") || "1");
  const pageSize = parseInt(searchParams.get("pageSize") || "20");
  const userId = searchParams.get("userId") || "";
  const action = searchParams.get("action") || "";

  let where = "WHERE 1=1"; const params: any[] = [];
  if (userId) { where += " AND user_id = ?"; params.push(userId); }
  if (action) { where += " AND action = ?"; params.push(action); }

  const { c: total } = db.prepare(`SELECT COUNT(*) as c FROM operation_logs ${where}`).get(...params) as any;

  const logs = db.prepare(`
    SELECT * FROM operation_logs ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?
  `).all(...params, pageSize, (page - 1) * pageSize) as any[];

  return NextResponse.json({ total, page, pageSize, data: logs });
}
