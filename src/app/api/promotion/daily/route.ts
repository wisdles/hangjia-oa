import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";

// GET: 查看已上传数据
export async function GET(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type")||"daily";

  if (type === "follows") {
    const data = db.prepare("SELECT * FROM promotion_follows WHERE user_id=? ORDER BY date DESC").all(user.id);
    return NextResponse.json(data);
  }
  if (type === "actual") {
    // 返回该推广管理的每个微信号今日实际加客户数
    const result: Record<string,number> = {};
    db.prepare("SELECT wechat_id FROM wechat_accounts WHERE promotion_user_id=? AND status='active'").all(user.id).forEach((w:any)=>{
      result[w.wechat_id] = (db.prepare("SELECT COUNT(*) as c FROM customers WHERE wechat=? AND date(created_at)=date('now')").get(w.wechat_id) as any)?.c || 0;
    });
    return NextResponse.json(result);
  }
  if (type === "conversion") {
    // 该推广管理的科室的订单转化（通过 department_users 关联）
    const depts = db.prepare("SELECT d.name FROM departments d JOIN department_users du ON d.id = du.department_id WHERE du.user_id = ? AND d.status='active'").all(user.id) as any[];
    const deptNames = depts.map((d:any)=>d.name);
    if (deptNames.length===0) return NextResponse.json({orderCount:0,orderAmount:0,deptNames:[]});
    const placeholders = deptNames.map(()=>"?").join(",");
    const stats = db.prepare(`SELECT COUNT(*) as oc, COALESCE(SUM(amount),0) as oa FROM orders WHERE department_name IN (${placeholders}) AND status!='已取消'`).get(...deptNames) as any;
    return NextResponse.json({orderCount:stats.oc,orderAmount:stats.oa,deptNames});
  }
  const data = db.prepare("SELECT * FROM promotion_daily WHERE user_id=? ORDER BY date DESC").all(user.id);
  return NextResponse.json(data);
}

// POST: 上传Excel数据
export async function POST(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  if (!user.id) return NextResponse.json({error:"未登录"},{status:401});

  const body = await req.json();
  const { type, data } = body; // type: "daily" | "follows"
  const uid = () => "pd" + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  const today = new Date().toISOString().split("T")[0];

  // 获取该推广角色管理的科室（通过 department_users）和微信号
  const myDepts = db.prepare("SELECT d.name FROM departments d JOIN department_users du ON d.id = du.department_id WHERE du.user_id = ? AND d.status='active'").all(user.id) as any[];
  const myDeptNames = myDepts.map((d:any)=>d.name);
  const wechats = db.prepare("SELECT id, wechat_id, user_id FROM wechat_accounts WHERE promotion_user_id=? AND status='active'").all(user.id) as any[];

  // 自动分配科室：如果数据没指定科室，取该推广的第一个科室
  function resolveDept(rowDept:string):string {
    if (rowDept && myDeptNames.includes(rowDept)) return rowDept;
    if (myDeptNames.length===1) return myDeptNames[0];
    return rowDept || myDeptNames[0] || "";
  }

  let count = 0;
  if (type === "daily") {
    for (const row of data) {
      const dt = row.date||today;
      const dept = resolveDept(row.departmentName||"");
      // 删除同一天+同科室旧数据
      db.prepare("DELETE FROM promotion_daily WHERE user_id=? AND date=? AND department_name=?").run(user.id, dt, dept);
      db.prepare("INSERT INTO promotion_daily (id,user_id,date,impressions,clicks,spend,followers,cost_per_follower,department_name) VALUES (?,?,?,?,?,?,?,?,?)")
        .run(uid(), user.id, dt, row.impressions||0, row.clicks||0, row.spend||0, row.followers||0, row.followers>0?(row.spend/row.followers).toFixed(2):0, dept);
      count++;
    }
  } else if (type === "follows") {
    for (const row of data) {
      const dt = row.date||today;
      db.prepare("DELETE FROM promotion_follows WHERE user_id=? AND date=? AND wechat_id=?").run(user.id, dt, row.wechatId||"");
      db.prepare("INSERT INTO promotion_follows (id,user_id,date,wechat_id,followers) VALUES (?,?,?,?,?)")
        .run(uid(), user.id, dt, row.wechatId||"", row.followers||0);
      count++;
    }
  }

  return NextResponse.json({success:true,count});
}

export async function PUT(req: NextRequest) {
  const db = await getDb(); const body = await req.json();
  const { id, type, ...fields } = body;
  if (!id) return NextResponse.json({error:"missing id"},{status:400});
  const table = type==="follows" ? "promotion_follows" : "promotion_daily";
  const sets: string[]=[]; const params: any[]=[];
  for (const [k,v] of Object.entries(fields)) {
    const col = k.replace(/([A-Z])/g,"_$1").toLowerCase();
    if (k==="wechatId") { sets.push("wechat_id=?"); params.push(v); }
    else { sets.push(col+"=?"); params.push(v); }
  }
  if (sets.length===0) return NextResponse.json({error:"no fields"},{status:400});
  params.push(id);
  db.prepare(`UPDATE ${table} SET ${sets.join(",")} WHERE id=?`).run(...params);
  return NextResponse.json({success:true});
}

export async function DELETE(req: NextRequest) {
  const db = await getDb();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")||"";
  const type = searchParams.get("type")||"daily";
  const table = type==="follows" ? "promotion_follows" : "promotion_daily";
  db.prepare(`DELETE FROM ${table} WHERE id=?`).run(id);
  return NextResponse.json({success:true});
}
