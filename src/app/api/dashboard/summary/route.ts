import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";

export async function GET() {
  const db = await getDb();
  const user = await getCurrentUser();
  const uid = user.id;

  const orderFilter = !user.isAdmin && uid ? " WHERE sales_user_id = ?" : "";
  const custFilter = !user.isAdmin && uid ? " WHERE sales_user_id = ?" : "";
  const op = !user.isAdmin && uid ? [uid] : [];

  const { c: totalOrders } = db.prepare(`SELECT COUNT(*) as c FROM orders${orderFilter}`).get(...op) as any;
  const { s: totalAmount } = db.prepare(`SELECT COALESCE(SUM(amount), 0) as s FROM orders WHERE status != '已取消'${orderFilter?orderFilter.replace("WHERE","AND"):""}`).get(...op) as any;
  const { c: totalCustomers } = db.prepare(`SELECT COUNT(*) as c FROM customers${custFilter}`).get(...op) as any;
  const { c: totalAdds } = db.prepare("SELECT COUNT(*) as c FROM promotion_adds").get() as any;
  const { c: pendingOrders } = db.prepare(`SELECT COUNT(*) as c FROM orders WHERE status = '待审核'${orderFilter?orderFilter.replace("WHERE","AND"):""}`).get(...op) as any;
  const { c: deferredOrders } = db.prepare(`SELECT COUNT(*) as c FROM orders WHERE defer_reason IS NOT NULL${orderFilter?orderFilter.replace("WHERE","AND"):""}`).get(...op) as any;

  // 最近订单
  const recentOrders = db.prepare(`
    SELECT o.id, o.order_no, o.order_type, o.amount, o.payment, o.status, o.created_at,
           c.name as customer_name, u.name as sales_name
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN users u ON o.sales_user_id = u.id
    ORDER BY o.created_at DESC LIMIT 10
  `).all() as any[];

  // 科室排名
  const deptStats = db.prepare(`
    SELECT d.name, d.id,
      (SELECT COUNT(*) FROM orders WHERE department_id = d.id AND status != '已取消') as order_count,
      (SELECT COALESCE(SUM(amount), 0) FROM orders WHERE department_id = d.id AND status != '已取消') as order_amount
    FROM departments d ORDER BY order_amount DESC
  `).all() as any[];

  // 近7天订单趋势
  const orderTrend = db.prepare(`
    SELECT DATE(created_at) as date, COUNT(*) as count, COALESCE(SUM(amount), 0) as amount
    FROM orders WHERE created_at >= DATE('now', '-6 days')
    GROUP BY DATE(created_at) ORDER BY date
  `).all() as any[];

  // 销售业绩排名
  const salesRank = db.prepare(`
    SELECT u.name,
      COUNT(o.id) as order_count,
      COALESCE(SUM(o.amount), 0) as total_amount,
      SUM(CASE WHEN o.order_type = '新购' THEN 1 ELSE 0 END) as new_count,
      SUM(CASE WHEN o.order_type = '复购' THEN 1 ELSE 0 END) as re_count
    FROM users u
    LEFT JOIN orders o ON u.id = o.sales_user_id AND o.status != '已取消'
    WHERE u.role = 'sales'
    GROUP BY u.id ORDER BY total_amount DESC
  `).all() as any[];

  // 订单类型分布
  const orderTypeDist = db.prepare(`
    SELECT order_type as name, COUNT(*) as value
    FROM orders WHERE status != '已取消'
    GROUP BY order_type
  `).all() as any[];

  // 付款方式分布
  const paymentDist = db.prepare(`
    SELECT payment as name, COUNT(*) as value, COALESCE(SUM(amount), 0) as amount
    FROM orders WHERE status != '已取消'
    GROUP BY payment
  `).all() as any[];

  return NextResponse.json({
    totalOrders, totalAmount, totalCustomers, totalAdds,
    pendingOrders, deferredOrders,
    recentOrders: recentOrders.map((o: any) => ({
      id: o.id, orderNo: o.order_no, customerName: o.customer_name,
      salesName: o.sales_name, orderType: o.order_type, amount: o.amount,
      payment: o.payment, status: o.status, createdAt: o.created_at,
    })),
    deptStats: deptStats.map((d: any) => ({
      name: d.name, orderCount: d.order_count, orderAmount: d.order_amount,
    })),
    orderTrend,
    salesRank,
    orderTypeDist,
    paymentDist,
  });
}
