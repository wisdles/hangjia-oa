import { getDb } from "@/lib/db";

export async function ensureLogTable() {
  const db = await getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS operation_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL,
      target_id TEXT DEFAULT '',
      detail TEXT DEFAULT '',
      ip TEXT DEFAULT '',
      user_agent TEXT DEFAULT '',
      browser TEXT DEFAULT '',
      location TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);
  // 兼容旧表，补充缺失列
  for (const col of ["ip", "user_agent", "browser", "location"]) {
    try { db.exec(`ALTER TABLE operation_logs ADD COLUMN ${col} TEXT DEFAULT ''`); } catch {}
  }
}

export async function logOperation(
  userId: string, userName: string, action: string, target: string,
  targetId?: string, detail?: string, meta?: { ip?: string; userAgent?: string; browser?: string; location?: string }
) {
  try {
    await ensureLogTable();
    const db = await getDb();
    const id = "log" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    db.prepare(`INSERT INTO operation_logs (id, user_id, user_name, action, target, target_id, detail, ip, user_agent, browser, location)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(id, userId, userName, action, target, targetId || "", detail || "",
        meta?.ip || "", meta?.userAgent || "", meta?.browser || "", meta?.location || "");
  } catch (e) {
    // 日志失败不影响主流程
  }
}

// 解析 User-Agent 获取浏览器信息
export function parseUA(ua: string): string {
  if (!ua) return "";
  if (ua.includes("Edg/")) return "Edge " + (ua.match(/Edg\/(\d+)/)?.[1] || "");
  if (ua.includes("Chrome/") && !ua.includes("Edg/")) return "Chrome " + (ua.match(/Chrome\/(\d+)/)?.[1] || "");
  if (ua.includes("Firefox/")) return "Firefox " + (ua.match(/Firefox\/(\d+)/)?.[1] || "");
  if (ua.includes("Safari/") && !ua.includes("Chrome/")) return "Safari " + (ua.match(/Version\/(\d+)/)?.[1] || "");
  if (ua.includes("MicroMessenger")) return "微信内置浏览器";
  return ua.slice(0, 60);
}

// 根据IP获取地理位置（带超时）
export async function getIpLocation(ip: string): Promise<string> {
  if (!ip || ip === "127.0.0.1" || ip === "::1" || ip.startsWith("192.168.") || ip.startsWith("10.")) return "本地";
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`http://ip-api.com/json/${ip}?lang=zh-CN&fields=city,regionName,country`, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return "";
    const data = await res.json();
    return [data.country, data.regionName, data.city].filter(Boolean).join(" ") || "";
  } catch {
    return "";
  }
}

// 从 NextRequest 获取客户端IP
export function getClientIP(req: Request): string {
  const headers = req.headers;
  return (headers.get("x-forwarded-for") || "").split(",")[0]?.trim()
    || headers.get("x-real-ip") || "";
}
