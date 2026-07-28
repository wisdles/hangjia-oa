import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);
  const salesUserId = searchParams.get("salesUserId") || "";
  const startDate = searchParams.get("startDate") || "";
  const endDate = searchParams.get("endDate") || "";

  let userWhere = "WHERE role = 'sales'";
  const userParams: any[] = [];
  if (salesUserId) { userWhere += " AND id = ?"; userParams.push(salesUserId); }

  const users = db.prepare(`SELECT id, name FROM users ${userWhere}`).all(...userParams) as any[];

  const data = users.map((u: any) => {
    let oWhere = "sales_user_id = ? AND status != '已取消'";
    const oParams: any[] = [u.id];
    if (startDate) { oWhere += " AND created_at >= ?"; oParams.push(startDate); }
    if (endDate) { oWhere += " AND created_at <= ?"; oParams.push(endDate + "T23:59:59"); }

    let aWhere = "sales_user_id = ?"; const aParams: any[] = [u.id];
    if (startDate) { aWhere += " AND added_at >= ?"; aParams.push(startDate); }
    if (endDate) { aWhere += " AND added_at <= ?"; aParams.push(endDate + "T23:59:59"); }

    // 加粉量从 promotion_follows 聚合（通过微信号关联销售）
    const { c: addCount } = db.prepare(`SELECT COALESCE(SUM(pf.followers), 0) as c FROM promotion_follows pf JOIN wechat_accounts w ON pf.wechat_id=w.wechat_id WHERE w.user_id=?`).get(u.id) as any;
    let cWhere2 = "sales_user_id = ?"; const cParams2: any[] = [u.id];
    if (startDate) { cWhere2 += " AND created_at >= ?"; cParams2.push(startDate); }
    if (endDate) { cWhere2 += " AND created_at <= ?"; cParams2.push(endDate + "T23:59:59"); }
    const { c: custCount } = db.prepare(`SELECT COUNT(*) as c FROM customers WHERE ${cWhere2}`).get(...cParams2) as any;
    const { c: totalOrders, s: totalAmount } = db.prepare(`SELECT COUNT(*) as c, COALESCE(SUM(amount), 0) as s FROM orders WHERE ${oWhere}`).get(...oParams) as any;
    const { c: newCount, s: newAmount } = db.prepare(`SELECT COUNT(*) as c, COALESCE(SUM(amount), 0) as s FROM orders WHERE ${oWhere} AND order_type = '初诊'`).get(...oParams) as any;
    const { c: reCount, s: reAmount } = db.prepare(`SELECT COUNT(*) as c, COALESCE(SUM(amount), 0) as s FROM orders WHERE ${oWhere} AND order_type = '复诊'`).get(...oParams) as any;
    const rate = addCount > 0 ? ((custCount / addCount) * 100).toFixed(1) : "0.0";

    // 获取本月目标
    const now = new Date();
    const { target_orders: targetOrders, target_amount: targetAmount } = db.prepare(
      "SELECT target_orders, target_amount FROM sales_targets WHERE sales_user_id = ? AND year = ? AND month = ?"
    ).get(u.id, now.getFullYear(), now.getMonth() + 1) as any || { target_orders: 0, target_amount: 0 };

    const orderRate = targetOrders > 0 ? Math.round((totalOrders / targetOrders) * 100) : 0;
    const amountRate = targetAmount > 0 ? Math.round((totalAmount / targetAmount) * 100) : 0;

    return {
      id: u.id, salesName: u.name, addCount, conversionRate: rate + "%",
      totalOrders, totalAmount,
      newOrderCount: newCount, newOrderAmount: newAmount,
      reorderCount: reCount, reorderAmount: reAmount,
      targetOrders: targetOrders || 0, targetAmount: targetAmount || 0,
      orderRate, amountRate,
    };
  });

  return NextResponse.json(data);
}
