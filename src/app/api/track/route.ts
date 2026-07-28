import { NextRequest, NextResponse } from "next/server";

// 快递100免费查询接口
const COURIER_CODES: Record<string,string> = {
  "顺丰":"shunfeng", "京东":"jd", "中通":"zhongtong", "圆通":"yuantong", "韵达":"yunda",
  "申通":"shentong", "百世":"huitongkuaidi", "邮政":"youzhengguonei",
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const courier = searchParams.get("courier")||"";
  const trackingNo = searchParams.get("no")||"";

  if (!courier || !trackingNo) return NextResponse.json({error:"缺少参数"},{status:400});

  const code = COURIER_CODES[courier] || "auto";

  try {
    const r = await fetch(`https://www.kuaidi100.com/query?type=${code}&postid=${trackingNo}&temp=${Date.now()}`,
      { headers: { "User-Agent":"Mozilla/5.0" } });
    const data = await r.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ message:"ok", data:[] });
  }
}
