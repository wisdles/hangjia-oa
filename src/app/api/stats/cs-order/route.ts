import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const db = await getDb();
  const { searchParams } = new URL(req.url);
  const salesUserId = searchParams.get("salesUserId") || "";
  const departmentId = searchParams.get("departmentId") || "";
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";

  let where = "WHERE (o.status IS NULL OR o.status!='已取消')";
  const params: any[] = [];
  if (salesUserId) { where += " AND o.sales_user_id = ?"; params.push(salesUserId); }
  if (departmentId) { where += " AND o.department_id = ?"; params.push(departmentId); }
  if (startDate) { where += " AND (o.created_at >= ? OR o.created_at IS NULL)"; params.push(startDate); }
  if (endDate) { where += " AND (o.created_at <= ? OR o.created_at IS NULL)"; params.push(endDate+"T23:59:59"); }

  const rows = db.prepare(`
    SELECT u.name as sn,
      COUNT(o.id) as oc, COALESCE(SUM(o.amount),0) as oa,
      SUM(CASE WHEN o.order_type='初诊' THEN 1 ELSE 0 END) as nc,
      COALESCE(SUM(CASE WHEN o.order_type='初诊' THEN o.amount ELSE 0 END),0) as na,
      SUM(CASE WHEN o.order_type IN ('复诊') THEN 1 ELSE 0 END) as rc,
      COALESCE(SUM(CASE WHEN o.order_type IN ('复诊') THEN o.amount ELSE 0 END),0) as ra,
      SUM(CASE WHEN o.payment='订金' THEN 1 ELSE 0 END) as dc,
      COALESCE(SUM(CASE WHEN o.payment='订金' THEN o.amount ELSE 0 END),0) as da,
      SUM(CASE WHEN o.payment='全款' THEN 1 ELSE 0 END) as fc,
      COALESCE(SUM(CASE WHEN o.payment='全款' THEN o.amount ELSE 0 END),0) as fa,
      (SELECT COALESCE(SUM(pf.followers),0) FROM promotion_follows pf JOIN wechat_accounts w ON pf.wechat_id=w.wechat_id WHERE w.user_id=o.sales_user_id) as add_cnt
    FROM orders o RIGHT JOIN users u ON o.sales_user_id=u.id
    ${where} AND u.role='sales' GROUP BY sn ORDER BY oa DESC
  `).all(...params) as any[];

  return NextResponse.json(rows.map((r:any)=>{
    const oc=r.oc||0, oa=r.oa||0, nc=r.nc||0, na=r.na||0, rc=r.rc||0, ra=r.ra||0;
    const dc=r.dc||0, da=r.da||0, fc=r.fc||0, fa=r.fa||0;
    return {
      id:r.sn, salesName:r.sn||"-", statDate:"",
      totalSales:oa, orderCount:oc, addCount:r.add_cnt||0,
      newCount:nc, newAmount:na, newRatio:oc>0?(nc/oc*100).toFixed(1)+"%":"0%",
      reorderCount:rc, reorderAmount:ra, reorderRatio:oc>0?(rc/oc*100).toFixed(1)+"%":"0%",
      depositCount:dc, depositAmount:da, depositRatio:oc>0?(dc/oc*100).toFixed(1)+"%":"0%",
      fullCount:fc, fullAmount:fa, fullRatio:oc>0?(fc/oc*100).toFixed(1)+"%":"0%",
      avgAmount:oc>0?Math.round(oa/oc):0,
      newAvgAmount:nc>0?Math.round(na/nc):0,
      reorderAvgAmount:rc>0?Math.round(ra/rc):0,
    };
  }));
}
