import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

// 生成随机4位验证码
function randomCode(): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let code = "";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

// 生成 SVG 验证码图片
function svgCaptcha(code: string): string {
  const w = 120, h = 44;
  const lines = Array.from({length:4},()=>`<line x1="${Math.random()*w}" y1="${Math.random()*h}" x2="${Math.random()*w}" y2="${Math.random()*h}" stroke="#ccc" stroke-width="1"/>`).join("");
  const dots = Array.from({length:30},()=>`<circle cx="${Math.random()*w}" cy="${Math.random()*h}" r="${Math.random()*1.5}" fill="#999"/>`).join("");
  const chars = code.split("").map((c,i)=>{
    const x = 15 + i * 26 + Math.random()*6 - 3;
    const y = 28 + Math.random()*8 - 4;
    const rot = Math.random()*30 - 15;
    const fs = 22 + Math.random()*6;
    const color = `rgb(${Math.floor(Math.random()*100)},${Math.floor(Math.random()*100)},${Math.floor(Math.random()*100)})`;
    return `<text x="${x}" y="${y}" transform="rotate(${rot},${x},${y})" font-size="${fs}" fill="${color}" font-family="Arial, sans-serif" font-weight="bold">${c}</text>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <rect width="${w}" height="${h}" fill="#f0f2f5" rx="4"/>
    ${lines}${dots}${chars}
  </svg>`;
}

export async function GET() {
  const db = await getDb();
  // 确保表存在
  db.exec(`CREATE TABLE IF NOT EXISTS captcha_codes (
    id TEXT PRIMARY KEY, code TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now'))
  )`);
  // 清理超过5分钟的旧验证码
  db.prepare("DELETE FROM captcha_codes WHERE created_at < datetime('now', '-5 minutes')").run();

  const code = randomCode();
  const id = "cap" + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  db.prepare("INSERT INTO captcha_codes (id, code) VALUES (?, ?)").run(id, code);

  const svg = svgCaptcha(code);
  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "X-Captcha-Id": id,
      "Cache-Control": "no-cache",
    },
  });
}

// POST: 验证验证码
export async function POST(req: NextRequest) {
  const db = await getDb();
  const { captchaId, captchaCode } = await req.json();
  if (!captchaId || !captchaCode) return NextResponse.json({ valid: false });
  const row = db.prepare("SELECT code FROM captcha_codes WHERE id = ?").get(captchaId) as any;
  // 验证后立即删除，防止重复使用
  if (row) db.prepare("DELETE FROM captcha_codes WHERE id = ?").run(captchaId);
  return NextResponse.json({ valid: !!(row && row.code.toUpperCase() === captchaCode.toUpperCase()) });
}
