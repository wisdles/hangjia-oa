"use client";

import { useEffect, useState } from "react";
import { Card, Col, Row, Statistic, Table, Spin, Typography, Tag, Progress } from "antd";
import { useSession } from "next-auth/react";
import {
  DollarOutlined, ShoppingCartOutlined, UserAddOutlined, AimOutlined,
  PhoneOutlined, RiseOutlined,
} from "@ant-design/icons";

const { Title } = Typography;

export default function SalesDashboard() {
  const { data: session } = useSession();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetch("/api/dashboard/summary").then(r => r.json()).then(setData).finally(() => setLoading(false)); }, []);

  if (loading) return <div className="flex items-center justify-center h-96"><Spin size="large" /></div>;

  return (
    <div>
      <Title level={4} className="!mb-4">我的工作台 — {session?.user?.name}</Title>

      <Row gutter={[12, 12]} className="mb-4">
        {[
          { title: "我的订单", value: data?.totalOrders || 0, icon: <ShoppingCartOutlined />, color: "text-blue-500", bg: "bg-blue-50" },
          { title: "成交金额", value: `¥${(data?.totalAmount || 0).toLocaleString()}`, icon: <DollarOutlined />, color: "text-green-500", bg: "bg-green-50" },
          { title: "我的客户", value: data?.totalCustomers || 0, icon: <UserAddOutlined />, color: "text-purple-500", bg: "bg-purple-50" },
          { title: "推广加人", value: data?.totalAdds || 0, icon: <RiseOutlined />, color: "text-cyan-500", bg: "bg-cyan-50" },
        ].map((item, i) => (
          <Col xs={12} sm={6} key={i}>
            <Card size="small"><div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg ${item.bg} flex items-center justify-center ${item.color} text-lg`}>{item.icon}</div>
              <div><div className="text-xs text-gray-400">{item.title}</div><div className="text-lg font-bold">{item.value}</div></div>
            </div></Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[12, 12]}>
        <Col xs={24} lg={12}>
          <Card title="最近订单" size="small">
            <Table
              columns={[
                { title: "订单号", dataIndex: "orderNo", width: 140, render: (v: string) => <span className="font-mono text-xs">{v}</span> },
                { title: "客户", dataIndex: "customerName", width: 80 },
                { title: "金额", dataIndex: "amount", width: 80, render: (v: number) => `¥${v.toLocaleString()}` },
                { title: "状态", dataIndex: "status", width: 70, render: (v: string) => <Tag color={v==="待审核"?"orange":"green"}>{v}</Tag> },
              ]}
              dataSource={data?.recentOrders || []} rowKey="id" size="small" pagination={false} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="快捷操作" size="small">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "新建订单", icon: <ShoppingCartOutlined />, href: "/orders" },
                { label: "客户跟进", icon: <PhoneOutlined />, href: "/follow-ups" },
                { label: "查看目标", icon: <AimOutlined />, href: "/targets" },
                { label: "我的业绩", icon: <RiseOutlined />, href: "/stats/cs-promotion" },
              ].map((item, i) => (
                <a key={i} href={item.href} className="flex items-center gap-2 p-3 border rounded-lg hover:border-blue-400 hover:bg-blue-50 transition-colors text-sm">
                  {item.icon} {item.label}
                </a>
              ))}
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
