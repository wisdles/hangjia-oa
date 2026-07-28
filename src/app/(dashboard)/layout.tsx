"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Layout, Menu, Button, Dropdown, Avatar, Typography, Breadcrumb, Badge, Tag } from "antd";
import {
  DashboardOutlined, OrderedListOutlined, PauseCircleOutlined,
  BarChartOutlined, TeamOutlined, MenuFoldOutlined, MenuUnfoldOutlined,
  UserOutlined, LogoutOutlined, HomeOutlined, CustomerServiceOutlined,
  AimOutlined, SendOutlined, PhoneOutlined, StarOutlined, FileTextOutlined, AuditOutlined,
} from "@ant-design/icons";

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

const breadcrumbMap: Record<string, string> = {
  dashboard: "首页", "orders": "订单列表", "orders/audit": "订单审核", "orders/deferred": "暂不发货订单",
  "stats/promotion": "项目推广统计", "stats/cs-order": "客服订单统计",
  "stats/cs-promotion": "推广客服数据统计", "stats/channel": "渠道来源统计",
  "promotion/adds": "加人管理", "customers/list": "客户列表", "profile": "个人信息", "users": "用户管理", "logs": "操作日志", "records/list": "病例列表", "records/emr": "电子病例", "audit/price-audit": "改价审核", "audit/cancel-audit": "取消审核", "system/wechat": "微信号管理", "system/departments": "科室管理", "shipments/list": "发货单列表", "shipments/pending": "待发货订单", "shipments/generate": "生成发货单", "orders/reissue": "补发订单",
  "follow-ups": "客户跟进", "targets": "销售目标",
  "sales": "销售后台",
};

// 管理员菜单
const adminMenuItems = [
  { key: "/dashboard", icon: <DashboardOutlined />, label: "首页" },
  {
    key: "customers", icon: <CustomerServiceOutlined />, label: "客户管理",
    children: [
      { key: "/customers/list", label: "客户列表" },
      { key: "/records/list", label: "病例列表" },
    ],
  },
  {
    key: "orders", icon: <OrderedListOutlined />, label: "订单管理",
    children: [
      { key: "/orders", label: "订单列表" },
      { key: "/orders/deferred", label: "暂不发货订单" },
    ],
  },
  {
    key: "audit2", icon: <AuditOutlined />, label: "审核管理",
    children: [
      { key: "/orders/audit", label: "订单审核" },
      { key: "/audit/price-audit", label: "改价审核" },
    ],
  },
  {
    key: "shipments", icon: <SendOutlined />, label: "发货管理",
    children: [
      { key: "/shipments/pending", label: "待发货订单" },
      { key: "/shipments/list", label: "发货单列表" },
    ],
  },
  {
    key: "stats", icon: <BarChartOutlined />, label: "数据统计",
    children: [
      { key: "/stats/promotion", label: "项目推广统计" },
      { key: "/stats/cs-order", label: "客服订单统计" },
      { key: "/stats/cs-promotion", label: "推广客服数据统计" },
      { key: "/stats/channel", label: "客服推广统计" },
      { key: "/stats/wechat", label: "微信推广统计" },
    ],
  },
  {
    key: "promotion", icon: <TeamOutlined />, label: "推广管理",
    children: [{ key: "/promotion/adds", label: "加人管理" }],
  },
  { key: "/system/wechat", icon: <PhoneOutlined />, label: "微信号管理" },
  {
    key: "crm", icon: <PhoneOutlined />, label: "CRM",
    children: [
      { key: "/follow-ups", label: "客户跟进" },
      { key: "/targets", label: "销售目标" },
    ],
  },
  {
    key: "system", icon: <OrderedListOutlined />, label: "系统管理",
    children: [
      { key: "/users", label: "用户管理" },
      { key: "/system/departments", label: "科室管理" },
    ],
  },
  { key: "/logs", icon: <OrderedListOutlined />, label: "操作日志" },
];

// 销售菜单（只看自己的数据）
const salesMenuItems = [
  { key: "/sales", icon: <DashboardOutlined />, label: "我的首页" },
  { key: "/customers/list", icon: <CustomerServiceOutlined />, label: "我的客户" },
  { key: "/orders", icon: <OrderedListOutlined />, label: "我的订单" },
  {
    key: "my-ship", icon: <SendOutlined />, label: "我的发货",
    children: [
      { key: "/shipments/pending", label: "待发货" },
      { key: "/shipments/list", label: "发货单" },
    ],
  },
  { key: "/follow-ups", icon: <PhoneOutlined />, label: "客户跟进" },
  { key: "/stats/cs-promotion", icon: <StarOutlined />, label: "我的业绩" },
];

// 推广菜单
const promotionMenuItems = [
  { key: "/promotion/dashboard", icon: <DashboardOutlined />, label: "推广工作台" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const sessionLoaded = status !== "loading";
  const role = sessionLoaded ? ((session?.user as any)?.role || "sales") : "";
  const isAdmin = role === "admin";

  const adminOnlyPaths = ["/stats/promotion", "/stats/cs-order", "/stats/channel", "/promotion/adds", "/audit/price-audit", "/orders/reissue", "/targets", "/users", "/system/departments", "/system/wechat", "/logs"];

  useEffect(() => {
    fetch("/api/dashboard/summary")
      .then(r => r.json()).then(d => setPendingCount(d.pendingOrders || 0)).catch(() => {});
    // 销售误入管理员页面 → 跳转（仅session加载完成后）
    if (!sessionLoaded) return;
    if (role === "sales" && (adminOnlyPaths.includes(pathname) || pathname === "/dashboard" || pathname === "/promotion/dashboard")) {
      router.replace("/sales");
    }
    if (role === "promotion" && pathname === "/dashboard") { router.replace("/promotion/dashboard"); }
  }, [pathname, role, sessionLoaded]);

  const segments = pathname.split("/").filter(Boolean);
  const openKeys = segments.length > 1 ? [segments[0]] : [];
  const r = sessionLoaded ? ((session?.user as any)?.role || "sales") : "";
  const menuItems = !sessionLoaded ? [] : r === "admin" ? adminMenuItems : r === "promotion" ? promotionMenuItems : salesMenuItems;

  const breadcrumbItems = [
    { title: <HomeOutlined />, path: isAdmin ? "/dashboard" : "/sales" },
    ...segments.map((seg, i) => ({
      title: breadcrumbMap[segments.slice(0, i + 1).join("/")] || seg,
      path: "/" + segments.slice(0, i + 1).join("/"),
    })),
  ];

  const userMenuItems = [
    { key: "role", icon: <UserOutlined />, label: `角色: ${r==="admin"?"管理员":r==="promotion"?"推广":"销售"}` },
    { key: "profile", icon: <UserOutlined />, label: "个人信息" },
    { type: "divider" as const },
    { key: "logout", icon: <LogoutOutlined />, label: "退出登录", danger: true },
  ];

  return (
    <Layout className="min-h-screen">
      <Sider trigger={null} collapsible collapsed={collapsed} width={220} style={{ background: "#001529" }}>
        <div className="h-16 flex items-center justify-center border-b border-gray-700">
          {collapsed ? <Text className="text-white text-lg font-bold">航嘉</Text>
            : <Text className="text-white text-base font-bold">航嘉 OA 系统</Text>}
        </div>
        <Menu theme="dark" mode="inline" selectedKeys={[pathname]}
          defaultOpenKeys={openKeys} items={menuItems}
          onClick={({ key }) => router.push(key)} />
      </Sider>
      <Layout>
        <Header style={{
          padding: "0 24px", background: "#fff",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          boxShadow: "0 1px 4px rgba(0,0,0,0.08)", zIndex: 10,
        }}>
          <div className="flex items-center gap-4">
            <Button type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)} className="text-lg" />
            <Breadcrumb items={breadcrumbItems.map(b => ({
              title: <a onClick={() => router.push(b.path)}>{b.title}</a>,
            }))} />
            {r==="promotion"&&<Tag color="purple">推广</Tag>}
            {r==="sales"&&<Tag color="blue">销售</Tag>}
            {r==="admin"&&<Tag color="red">管理员</Tag>}
          </div>
          <Dropdown menu={{ items: userMenuItems, onClick: ({ key }) => {
            if (key === "logout") signOut({ callbackUrl: "/login" });
            if (key === "profile") router.push("/profile");
          } }}
            placement="bottomRight">
            <div className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 px-3 py-1 rounded">
              <Avatar icon={<UserOutlined />} className={isAdmin ? "bg-red-500" : "bg-blue-500"} size="small" />
              <Text className="text-sm">{session?.user?.name || "用户"}</Text>
            </div>
          </Dropdown>
        </Header>
        <Content className="p-6 overflow-auto">{children}</Content>
      </Layout>
    </Layout>
  );
}
