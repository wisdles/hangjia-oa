"use client";

import { useEffect, useState } from "react";
import { Card, Typography, Row, Col, Statistic, Progress, Spin, Select, DatePicker, Button, Space, Table, Tag } from "antd";
import { useSession } from "next-auth/react";
import { ReloadOutlined } from "@ant-design/icons";
import ReactECharts from "echarts-for-react";

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

export default function CsPromotionStatsPage() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.role === "admin";
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [salesUsers, setSalesUsers] = useState<any[]>([]);
  const [salesId, setSalesId] = useState("");
  const [dateRange, setDateRange] = useState<[string, string] | null>(null);

  useEffect(() => {
    if (isAdmin) fetch("/api/users").then(r => r.json()).then(setSalesUsers);
    fetchData();
  }, []);

  const fetchData = (extra?: Record<string, string>) => {
    setLoading(true);
    const params = new URLSearchParams();
    const d = extra || { salesUserId: salesId };
    if (d.salesUserId) params.set("salesUserId", d.salesUserId);
    if (dateRange) { params.set("startDate", dateRange[0]); params.set("endDate", dateRange[1]); }
    fetch(`/api/stats/cs-promotion?${params}`).then(r => r.json()).then(setData).finally(() => setLoading(false));
  };

  if (loading) return <div className="flex items-center justify-center h-96"><Spin size="large" /></div>;

  const currentUserId = (session?.user as any)?.id;
  const allData = data.filter((d: any) => d.id !== "summary").sort((a: any, b: any) => b.totalAmount - a.totalAmount);

  // 管理员看全员汇总，销售看自己
  const myData = isAdmin
    ? {
        salesName: "全员汇总", addCount: allData.reduce((s: number, d: any) => s + d.addCount, 0),
        totalOrders: allData.reduce((s: number, d: any) => s + d.totalOrders, 0),
        totalAmount: allData.reduce((s: number, d: any) => s + d.totalAmount, 0),
        conversionRate: (allData.length > 0 ? (allData.reduce((s: number, d: any) => s + (d.addCount > 0 ? d.newOrderCount / d.addCount : 0), 0) / allData.length * 100).toFixed(1) : "0.0") + "%",
        newOrderCount: allData.reduce((s: number, d: any) => s + d.newOrderCount, 0),
        newOrderAmount: allData.reduce((s: number, d: any) => s + d.newOrderAmount, 0),
        reorderCount: allData.reduce((s: number, d: any) => s + d.reorderCount, 0),
        reorderAmount: allData.reduce((s: number, d: any) => s + d.reorderAmount, 0),
        targetOrders: 0, targetAmount: 0, orderRate: 0, amountRate: 0,
      }
    : (data.find((d: any) => d.id === currentUserId) || {});

  // 排行榜
  const rankColumns = [
    { title: "排名", key: "rank", width: 50, render: (_:any,__:any,i:number) => {
      if (i===0) return <Tag color="gold">🥇</Tag>; if (i===1) return <Tag>🥈</Tag>; if (i===2) return <Tag color="orange">🥉</Tag>;
      return <span className="text-gray-400">{i+1}</span>;
    }},
    { title: "销售姓名", dataIndex:"salesName", width:100, render:(v:string,r:any)=>r.id===currentUserId?<strong>⭐ {v}</strong>:v },
    { title: "加人量", dataIndex:"addCount", width:80 },
    { title: "转化率", dataIndex:"conversionRate", width:80 },
    { title: "新单量", dataIndex:"newOrderCount", width:80 },
    { title: "新单金额", dataIndex:"newOrderAmount", width:110, render:(v:number)=>`¥${v.toLocaleString()}` },
    { title: "复购量", dataIndex:"reorderCount", width:80 },
    { title: "复购金额", dataIndex:"reorderAmount", width:110, render:(v:number)=>`¥${v.toLocaleString()}` },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Title level={4} className="!mb-0">{isAdmin ? "推广客服数据统计" : "我的业绩板"}</Title>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => fetchData()}>刷新</Button>
        </Space>
      </div>

      {/* 管理员筛选 */}
      {isAdmin && (
        <Card className="mb-4" size="small">
          <Space>
            <Select placeholder="选择销售" allowClear value={salesId || undefined} style={{ width: 200 }}
              options={salesUsers.map((u: any) => ({ label: u.name, value: u.id }))}
              onChange={(v) => setSalesId(v || "")} />
            <RangePicker onChange={(dates) => {
              if (dates?.[0] && dates?.[1]) setDateRange([dates[0].format("YYYY-MM-DD"), dates[1].format("YYYY-MM-DD")]);
              else setDateRange(null);
            }} />
            <Button type="primary" onClick={() => fetchData()}>查询</Button>
          </Space>
        </Card>
      )}

      {/* ===== 个人业绩板 ===== */}
      <Title level={5} className="!mb-3">
        {isAdmin ? "📊 全员汇总" : `📊 我的业绩 — ${myData.salesName}`}
      </Title>

      <Row gutter={[12, 12]} className="mb-4">
        <Col xs={12} sm={8} md={4}>
          <Card size="small"><Statistic title="加人量" value={myData.addCount || 0} suffix="人" /></Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card size="small"><Statistic title="订单数" value={myData.totalOrders || 0} suffix="单" /></Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card size="small"><Statistic title="订单金额" value={myData.totalAmount || 0} prefix="¥" precision={0} /></Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card size="small"><Statistic title="转化率" value={myData.conversionRate || "0%" } /></Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card size="small"><Statistic title="新单" value={myData.newOrderCount || 0} suffix={`单 / ¥${(myData.newOrderAmount || 0).toLocaleString()}`} styles={{ content: { fontSize: 16 } }} /></Card>
        </Col>
        <Col xs={12} sm={8} md={4}>
          <Card size="small"><Statistic title="复购" value={myData.reorderCount || 0} suffix={`单 / ¥${(myData.reorderAmount || 0).toLocaleString()}`} styles={{ content: { fontSize: 16 } }} /></Card>
        </Col>
      </Row>

      {/* 目标进度 */}
      {(myData.targetOrders > 0) && (
        <Row gutter={[12, 12]} className="mb-4">
          <Col xs={24} sm={12}>
            <Card size="small" title="订单目标达成">
              <Progress percent={myData.orderRate || 0} format={() => `${myData.totalOrders}/${myData.targetOrders} 单`}
                status={myData.orderRate >= 100 ? "success" : "active"} size={16} />
            </Card>
          </Col>
          <Col xs={24} sm={12}>
            <Card size="small" title="金额目标达成">
              <Progress percent={myData.amountRate || 0} format={() => `${myData.amountRate}%`}
                status={myData.amountRate >= 100 ? "success" : "active"} size={16}
                strokeColor={myData.amountRate >= 100 ? "#52c41a" : "#1677ff"} />
            </Card>
          </Col>
        </Row>
      )}

      {/* ===== 全员销售排行榜（仅管理员可见）===== */}
      {isAdmin && (
        <Card title="🏆 销售排行榜" size="small" className="mb-4">
          <Table columns={rankColumns} dataSource={allData} rowKey="id" pagination={false} size="small"
            rowClassName={(r: any) => r.id === currentUserId ? "bg-blue-50" : ""} />
        </Card>
      )}

      {/* 管理员柱状对比图 */}
      {isAdmin && allData.length > 0 && (
        <Card title="销售业绩对比" size="small">
          <ReactECharts option={{
            tooltip: { trigger: "axis" },
            legend: { data: ["订单金额", "新单金额", "复购金额"], bottom: 0 },
            grid: { left: 70, right: 30, top: 20, bottom: 30 },
            xAxis: { type: "category", data: allData.map((d: any) => d.salesName) },
            yAxis: { type: "value" },
            series: [
              { name: "订单金额", type: "bar", data: allData.map((d: any) => d.totalAmount), itemStyle: { color: "#1677ff", borderRadius: [4, 4, 0, 0] } },
              { name: "新单金额", type: "bar", data: allData.map((d: any) => d.newOrderAmount), itemStyle: { color: "#52c41a" } },
              { name: "复购金额", type: "bar", data: allData.map((d: any) => d.reorderAmount), itemStyle: { color: "#faad14" } },
            ],
          }} style={{ height: 300 }} />
        </Card>
      )}
    </div>
  );
}
