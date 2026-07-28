import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

function groupName(n:string):string { return n.replace(/[一二三四五六七八九十]+$/,"").replace(/科$/,"")+"科"; }

export async function GET(req: NextRequest) {
  const db = await getDb();
  const { searchParams } = new URL(req.url);
  const startDate = searchParams.get("startDate")||"";
  const endDate = searchParams.get("endDate")||"";

  let dw = "WHERE o.status!='已取消'"; const dp:any[]=[];
  if (startDate) { dw+=" AND o.created_at>=?"; dp.push(startDate); }
  if (endDate) { dw+=" AND o.created_at<=?"; dp.push(endDate+"T23:59:59"); }

  // 科室级别数据（总消费、展现、点击来自promotion_daily）
  const deptStats = db.prepare(`
    SELECT d.name as dn,
      (SELECT COALESCE(SUM(pd.spend),0) FROM promotion_daily pd WHERE pd.department_name=d.name) as spend,
      (SELECT COALESCE(SUM(pd.impressions),0) FROM promotion_daily pd WHERE pd.department_name=d.name) as imp,
      (SELECT COALESCE(SUM(pd.clicks),0) FROM promotion_daily pd WHERE pd.department_name=d.name) as clk,
      (SELECT COUNT(*) FROM customers c WHERE c.sales_user_id IN (SELECT o2.sales_user_id FROM orders o2 WHERE o2.department_name=d.name AND o2.status!='已取消')) as addc
    FROM departments d WHERE d.status='active'
  `).all() as any[];

  const deptMap: Record<string,any>={};
  deptStats.forEach(d=>{ deptMap[d.dn]=d; });

  // 销售级别数据
  const salesRows = db.prepare(`
    SELECT COALESCE(o.department_name,'') as dn, u.name as sn,
      COUNT(o.id) as oc, COALESCE(SUM(o.amount),0) as oa,
      SUM(CASE WHEN o.order_type='初诊' THEN 1 ELSE 0 END) as nc,
      COALESCE(SUM(CASE WHEN o.order_type='初诊' THEN o.amount ELSE 0 END),0) as na,
      SUM(CASE WHEN o.order_type IN ('复诊') THEN 1 ELSE 0 END) as rc,
      COALESCE(SUM(CASE WHEN o.order_type IN ('复诊') THEN o.amount ELSE 0 END),0) as ra,
      SUM(CASE WHEN o.payment='订金' THEN 1 ELSE 0 END) as dc,
      COALESCE(SUM(CASE WHEN o.payment='订金' THEN o.amount ELSE 0 END),0) as da,
      SUM(CASE WHEN o.payment='全款' THEN 1 ELSE 0 END) as fc,
      COALESCE(SUM(CASE WHEN o.payment='全款' THEN o.amount ELSE 0 END),0) as fa,
      (SELECT COUNT(*) FROM customers c WHERE c.sales_user_id=o.sales_user_id) as addc
    FROM orders o LEFT JOIN users u ON o.sales_user_id=u.id
    ${dw} AND COALESCE(o.department_name,'')!=''
    GROUP BY dn, sn ORDER BY dn, oa DESC
  `).all(...dp) as any[];

  const result: any[] = [];

  // 按科室分组，每组先销售行再小计行
  const deptGroups: Record<string,any[]> = {};
  salesRows.forEach(r=>{
    const dn=r.dn||"";
    if (!deptGroups[dn]) deptGroups[dn]=[];
    deptGroups[dn].push(r);
  });

  // 确保所有科室都有
  const allDepts = db.prepare("SELECT name FROM departments WHERE status='active'").all() as any[];
  allDepts.forEach(d=>{ if (!deptGroups[d.name]) deptGroups[d.name]=[]; });

  for (const [dn, rows] of Object.entries(deptGroups)) {
    const ds = deptMap[dn] || {spend:0,imp:0,clk:0,addc:0};
    let sub={oc:0,oa:0,nc:0,na:0,rc:0,ra:0,dc:0,da:0,fc:0,fa:0,addc:0};

    // 销售明细行
    rows.forEach(r=>{
      sub.oc+=r.oc;sub.oa+=r.oa;sub.nc+=r.nc;sub.na+=r.na;
      sub.rc+=r.rc;sub.ra+=r.ra;sub.dc+=r.dc;sub.da+=r.da;
      sub.fc+=r.fc;sub.fa+=r.fa;sub.addc+=r.addc;
      result.push({
        deptName:dn, salesName:r.sn||"-", isSubtotal:false,
        totalSpend:"", impressions:"", clicks:"", clickRate:"", resourceCost:"",
        addCount:r.addc, orderCount:r.oc, orderAmount:r.oa,
        newCount:r.nc, newAmount:r.na, newRate:r.oc>0?(r.nc/r.oc*100).toFixed(1)+"%":"0%",
        reorderCount:r.rc, reorderAmount:r.ra, reorderRate:r.oc>0?(r.rc/r.oc*100).toFixed(1)+"%":"0%",
        depositCount:r.dc, depositAmount:r.da,
        fullCount:r.fc, fullAmount:r.fa,
        roiFirst:"0", roiTotal:"0", pageConv:"",
        avgAmount:r.oc>0?Math.round(r.oa/r.oc):0,
      });
    });

    // 空科室跳过
    if (sub.oc===0 && sub.addc===0) continue;
    // 科室小计行
    const gn = groupName(dn);
    const ct = ds.clk||0; const im = ds.imp||0;
    result.push({
      deptName:dn, salesName:dn+"小计", isSubtotal:true,
      totalSpend:ds.spend||0, impressions:im, clicks:ct,
      clickRate:im>0?(ct/im*100).toFixed(2)+"%":"0.00%",
      resourceCost:sub.addc>0?(ds.spend/sub.addc).toFixed(2):"0",
      addCount:sub.addc, orderCount:sub.oc, orderAmount:sub.oa,
      newCount:sub.nc, newAmount:sub.na, newRate:sub.oc>0?(sub.nc/sub.oc*100).toFixed(1)+"%":"0%",
      reorderCount:sub.rc, reorderAmount:sub.ra, reorderRate:sub.oc>0?(sub.rc/sub.oc*100).toFixed(1)+"%":"0%",
      depositCount:sub.dc, depositAmount:sub.da,
      fullCount:sub.fc, fullAmount:sub.fa,
      roiFirst:sub.oa>0&&ds.spend>0?(sub.oa/ds.spend).toFixed(4):"0",
      roiTotal:sub.oa>0&&ds.spend>0?((sub.oa/ds.spend)).toFixed(4):"0",
      pageConv:im>0?(ct/im*100).toFixed(2)+"%":"0.00%",
      avgAmount:sub.oc>0?Math.round(sub.oa/sub.oc):0,
    });
  }

  result.sort((a,b)=>(a.deptName).localeCompare(b.deptName)||(a.isSubtotal?1:0)-(b.isSubtotal?1:0));
  return NextResponse.json(result);
}
