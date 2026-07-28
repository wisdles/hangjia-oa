import { NextResponse } from "next/server";
import { invalidateDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";

export async function POST() {
  const user = await getCurrentUser();
  if (!user.isAdmin) return NextResponse.json({ error: "无权限" }, { status: 403 });
  invalidateDb();
  return NextResponse.json({ success: true, message: "数据库缓存已刷新" });
}
