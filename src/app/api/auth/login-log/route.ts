import { NextRequest, NextResponse } from "next/server";
import { logOperation, parseUA, getIpLocation, getClientIP } from "@/lib/log";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const userId = body.userId || "";
    const userName = body.userName || "";

    const ip = getClientIP(req);
    const userAgent = req.headers.get("user-agent") || "";
    const browser = parseUA(userAgent);

    // 异步查IP位置，不阻塞登录
    let location = "";
    try { location = await getIpLocation(ip); } catch {}

    await logOperation(userId, userName, "登录系统", "系统", "", `IP: ${ip}`, { ip, userAgent, browser, location });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: true }); // 静默失败不影响登录
  }
}
