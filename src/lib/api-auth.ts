import { auth } from "@/lib/auth";

// 获取当前用户信息，用于 API 权限过滤
export async function getCurrentUser() {
  const session = await auth();
  return {
    id: (session?.user as any)?.id as string | undefined,
    role: (session?.user as any)?.role as string,
    isAdmin: (session?.user as any)?.role === "admin",
    isSales: (session?.user as any)?.role === "sales",
    name: session?.user?.name,
  };
}

// 为 SQL 查询添加销售用户过滤条件
// 返回 { whereClause, params } 用于追加到 SQL WHERE
export function salesFilter(user: { isAdmin: boolean; id?: string }, field: string) {
  if (user.isAdmin) return { where: "", params: [] as any[] };
  return { where: ` AND ${field} = ?`, params: [user.id] };
}
