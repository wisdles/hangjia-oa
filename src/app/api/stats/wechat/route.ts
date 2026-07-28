import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const db = await getDb();
  let ki = 0;

  const rows = db.prepare(`
    SELECT w.wechat_id, w.promotion_user_id,
      (SELECT u.name FROM users u WHERE u.id=w.user_id) as owner,
      (SELECT d.name FROM departments d JOIN department_wechats dw ON d.id=dw.department_id WHERE dw.wechat_id=w.id AND d.status='active' LIMIT 1) as dname,
      (SELECT COALESCE(SUM(pf.followers),0) FROM promotion_follows pf WHERE pf.wechat_id=w.wechat_id) as cust_cnt,
      (SELECT COUNT(*) FROM orders o WHERE o.wechat_id=w.wechat_id AND o.status!='已取消') as oc,
      (SELECT COALESCE(SUM(o.amount),0) FROM orders o WHERE o.wechat_id=w.wechat_id AND o.status!='已取消') as oa,
      (SELECT COUNT(*) FROM orders o WHERE o.wechat_id=w.wechat_id AND o.order_type='初诊' AND o.status!='已取消') as nc,
      (SELECT COALESCE(SUM(o.amount),0) FROM orders o WHERE o.wechat_id=w.wechat_id AND o.order_type='初诊' AND o.status!='已取消') as na,
      (SELECT COUNT(*) FROM orders o WHERE o.wechat_id=w.wechat_id AND o.order_type IN ('复诊') AND o.status!='已取消') as rc,
      (SELECT COALESCE(SUM(o.amount),0) FROM orders o WHERE o.wechat_id=w.wechat_id AND o.order_type IN ('复诊') AND o.status!='已取消') as ra,
      (SELECT COUNT(*) FROM orders o WHERE o.wechat_id=w.wechat_id AND o.payment='订金' AND o.status!='已取消') as dc,
      (SELECT COALESCE(SUM(o.amount),0) FROM orders o WHERE o.wechat_id=w.wechat_id AND o.payment='订金' AND o.status!='已取消') as da,
      (SELECT COUNT(*) FROM orders o WHERE o.wechat_id=w.wechat_id AND o.payment='全款' AND o.status!='已取消') as fc,
      (SELECT COALESCE(SUM(o.amount),0) FROM orders o WHERE o.wechat_id=w.wechat_id AND o.payment='全款' AND o.status!='已取消') as fa,
      (SELECT COALESCE(SUM(pd.spend),0) FROM promotion_daily pd WHERE pd.user_id=w.promotion_user_id) as promo_spend,
      (SELECT COUNT(*) FROM wechat_accounts w2 WHERE w2.promotion_user_id=w.promotion_user_id AND w2.status='active') as wx_cnt,
      (SELECT COALESCE(SUM(pd.followers),0) FROM promotion_daily pd WHERE pd.user_id=w.promotion_user_id) as promo_flw
    FROM wechat_accounts w WHERE w.status='active'
    ORDER BY (oa+0)=0 ASC, dname, (oa+0) DESC
  `).all() as any[];

  return NextResponse.json(rows.map((r:any)=>{
    const oc=r.oc||0, oa=r.oa||0, nc=r.nc||0, na=r.na||0, rc=r.rc||0, ra=r.ra||0;
    const dc=r.dc||0, da=r.da||0, fc=r.fc||0, fa=r.fa||0;
    const cust=r.cust_cnt||0, promoSpend=r.promo_spend||0, promoFlw=r.promo_flw||1;
    const mySpend = promoFlw>0 ? (promoSpend * cust / promoFlw) : 0;
    // 资源成本 = 推广总花费 / 所有号加粉总数（每个号一样）
    const resourceCost = (promoSpend / promoFlw).toFixed(2);
    return {
      projectName: r.dname||"",
      salesName: r.owner||"",
      wechat: r.wechat_id,
      resourceCost,
      addCount: cust,
      roiFirst: mySpend>0&&na>0 ? (na/mySpend).toFixed(4) : "0",
      roiTotal: mySpend>0&&oa>0 ? (oa/mySpend).toFixed(4) : "0",
      orderRate: cust>0 ? (oc/cust*100).toFixed(2)+"%" : "0%",
      newRate: cust>0 ? (nc/cust*100).toFixed(1)+"%" : "0%",
      orderCount: oc, orderAmount: oa,
      avgAmount: oc>0 ? Math.round(oa/oc) : 0,
      newAvgAmount: nc>0 ? Math.round(na/nc) : 0,
      reorderAvgAmount: rc>0 ? Math.round(ra/rc) : 0,
      newCount: nc, newAmount: na, newRatio: oc>0 ? (nc/oc*100).toFixed(1)+"%" : "0%",
      reorderCount: rc, reorderAmount: ra, reorderRatio: oc>0 ? (rc/oc*100).toFixed(1)+"%" : "0%",
      depositCount: dc, depositAmount: da, depositRatio: oc>0 ? (dc/oc*100).toFixed(1)+"%" : "0%",
      fullCount: fc, fullAmount: fa, fullRatio: oc>0 ? (fc/oc*100).toFixed(1)+"%" : "0%",
      _key: "wx"+(ki++),
    };
  }));
}
