import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const db = await getDb();
  const { searchParams } = new URL(req.url);
  const departmentId = searchParams.get("departmentId") || "";
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";

  let where = "WHERE o.status!='已取消'";
  const params: any[] = [];
  if (departmentId) { where += " AND o.department_id = ?"; params.push(departmentId); }
  if (startDate) { where += " AND o.created_at >= ?"; params.push(startDate); }
  if (endDate) { where += " AND o.created_at <= ?"; params.push(endDate+"T23:59:59"); }

  const rows = db.prepare(`
    SELECT COALESCE(o.department_name, d.name, '') as dn,
      COUNT(o.id) as oc, COALESCE(SUM(o.amount),0) as oa,
      SUM(CASE WHEN o.order_type='初诊' THEN 1 ELSE 0 END) as nc,
      COALESCE(SUM(CASE WHEN o.order_type='初诊' THEN o.amount ELSE 0 END),0) as na,
      SUM(CASE WHEN o.order_type IN ('复诊') THEN 1 ELSE 0 END) as rc,
      COALESCE(SUM(CASE WHEN o.order_type IN ('复诊') THEN o.amount ELSE 0 END),0) as ra,
      SUM(CASE WHEN o.payment='订金' THEN 1 ELSE 0 END) as dc,
      COALESCE(SUM(CASE WHEN o.payment='订金' THEN o.amount ELSE 0 END),0) as da,
      SUM(CASE WHEN o.payment='全款' THEN 1 ELSE 0 END) as fc,
      COALESCE(SUM(CASE WHEN o.payment='全款' THEN o.amount ELSE 0 END),0) as fa,
      (SELECT COALESCE(SUM(pd2.followers),0) FROM promotion_daily pd2 WHERE pd2.department_name=COALESCE(o.department_name,d.name)) as add_cnt,
      (SELECT COALESCE(SUM(pd.spend),0) FROM promotion_daily pd WHERE pd.department_name=COALESCE(o.department_name,d.name)) as total_spend
    FROM orders o LEFT JOIN departments d ON o.department_id=d.id
    ${where} AND COALESCE(o.department_name, d.name, '') != ''
    GROUP BY dn ORDER BY oa DESC
  `).all(...params) as any[];

  return NextResponse.json(rows.map((r:any)=>{
    const oc = r.oc || 0; const oa = r.oa || 0; const ac = r.add_cnt || 0;
    return {
      id: r.dn, departmentName: r.dn||"未知", statDate: new Date().toISOString().split("T")[0],
      totalSpend: r.total_spend||0, addCount: ac, resourceCost: ac>0?(r.total_spend/ac).toFixed(2):"0",
      roiFirst: r.total_spend>0&&r.na>0?(r.na/r.total_spend).toFixed(4):"0",
      roiTotal: r.total_spend>0&&oa>0?(oa/r.total_spend).toFixed(4):"0",
      orderRate: ac>0?(oc/ac*100).toFixed(1):"0", newRate: oc>0?(r.nc/oc*100).toFixed(1):"0",
      orderCount: oc, orderAmount: oa, avgOrderAmount: oc>0?Math.round(oa/oc):0,
      newOrderCount: r.nc||0, newOrderAmount: r.na||0, newOrderRatio: oc>0?Math.round(r.nc/oc*100):0, newAvgAmount: r.nc>0?Math.round(r.na/r.nc):0,
      reorderCount: r.rc||0, reorderAmount: r.ra||0, reorderRatio: oc>0?Math.round(r.rc/oc*100):0, reorderAvgAmount: r.rc>0?Math.round(r.ra/r.rc):0,
      depositCount: r.dc||0, depositAmount: r.da||0, depositRatio: oc>0?Math.round(r.dc/oc*100):0,
      fullCount: r.fc||0, fullAmount: r.fa||0, fullRatio: oc>0?Math.round(r.fc/oc*100):0,
    };
  }));
}
