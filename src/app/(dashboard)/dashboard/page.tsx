"use client";

import { useEffect, useState } from "react";
import { Card, Col, Row, Statistic, Table, Spin, Typography, Tag } from "antd";
import {
  DollarOutlined, ShoppingCartOutlined, UserAddOutlined,
  RiseOutlined, AuditOutlined, PauseCircleOutlined,
} from "@ant-design/icons";
import ReactECharts from "echarts-for-react";

const { Title } = Typography;

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/summary")
      .then((r) => r.json()).then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-96"><Spin size="large" /></div>;

  const orderColumns = [
    { title: "订单号", dataIndex: "orderNo", width: 150, render: (v: string) => <span className="font-mono text-xs">{v}</span> },
    { title: "客户", dataIndex: "customerName", width: 90 },
    { title: "出单人", dataIndex: "salesName", width: 70 },
    { title: "类型", dataIndex: "orderType", width: 60 },
    { title: "金额", dataIndex: "amount", width: 90, render: (v: number) => `¥${v.toLocaleString()}` },
    { title: "状态", dataIndex: "status", width: 70, render: (v: string) => <Tag color={v === "待审核" ? "orange" : "green"}>{v}</Tag> },
  ];

  const deptColumns = [
    { title: "科室", dataIndex: "name", width: 100 },
    { title: "订单量", dataIndex: "orderCount", width: 80 },
    { title: "订单金额", dataIndex: "orderAmount", width: 110, render: (v: number) => `¥${v.toLocaleString()}` },
  ];

  // 订单趋势图 - 双折线
  const trendOption = {
    tooltip: { trigger: "axis" },
    legend: { data: ["订单量", "金额"], bottom: 0 },
    grid: { left: 55, right: 55, top: 20, bottom: 30 },
    xAxis: { type: "category", data: (data?.orderTrend || []).map((d: any) => d.date.slice(5)), boundaryGap: false },
    yAxis: [
      { type: "value", name: "单" },
      { type: "value", name: "¥" },
    ],
    series: [
      { name: "订单量", type: "line", data: (data?.orderTrend || []).map((d: any) => d.count),
        smooth: true, symbol: "circle", symbolSize: 6,
        lineStyle: { width: 2, color: "#1677ff" }, itemStyle: { color: "#1677ff" },
        areaStyle: { color: { type: "linear", x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [{ offset: 0, color: "rgba(22,119,255,0.15)" }, { offset: 1, color: "rgba(22,119,255,0)" }] } } },
      { name: "金额", type: "line", yAxisIndex: 1, data: (data?.orderTrend || []).map((d: any) => d.amount),
        smooth: true, symbol: "diamond", symbolSize: 8,
        lineStyle: { width: 2, color: "#52c41a" }, itemStyle: { color: "#52c41a" },
        areaStyle: { color: { type: "linear", x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [{ offset: 0, color: "rgba(82,196,26,0.15)" }, { offset: 1, color: "rgba(82,196,26,0)" }] } } },
    ],
  };

  // 科室饼图
  const deptPieOption = {
    tooltip: { trigger: "item", formatter: "{b}: ¥{c} ({d}%)" },
    legend: { orient: "horizontal", bottom: 0, type: "scroll", textStyle: { fontSize: 11 } },
    series: [{
      type: "pie", radius: ["45%", "75%"], center: ["50%", "45%"],
      data: (data?.deptStats || []).map((d: any) => ({ name: d.name, value: d.orderAmount })),
      label: { fontSize: 11, formatter: "{b}\n{d}%", overflow: "truncate", width: 60 },
      emphasis: { label: { fontSize: 14, fontWeight: "bold" } },
      itemStyle: { borderRadius: 4 },
    }],
  };

  // 销售排名
  const salesBarOption = {
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    grid: { left: 60, right: 30, top: 10, bottom: 20 },
    xAxis: { type: "value" },
    yAxis: { type: "category", data: (data?.salesRank || []).map((d: any) => d.name).reverse(), inverse: true },
    series: [
      { name: "订单量", type: "bar", data: (data?.salesRank || []).map((d: any) => d.order_count).reverse(),
        itemStyle: { color: "#1677ff", borderRadius: [0, 4, 4, 0] } },
    ],
  };

  return (
    <div>
      <Title level={4} className="!mb-4">数据概览</Title>

      {/* 6 张统计卡片 */}
      <Row gutter={[12, 12]} className="mb-4">
        {[
          { title: "总订单数", value: data?.totalOrders, icon: <ShoppingCartOutlined />, color: "text-blue-500", bg: "bg-blue-50" },
          { title: "订单金额", value: `¥${(data?.totalAmount || 0).toLocaleString()}`, icon: <DollarOutlined />, color: "text-green-500", bg: "bg-green-50" },
          { title: "待审核", value: data?.pendingOrders, icon: <AuditOutlined />, color: "text-orange-500", bg: "bg-orange-50" },
          { title: "暂不发货", value: data?.deferredOrders, icon: <PauseCircleOutlined />, color: "text-red-500", bg: "bg-red-50" },
          { title: "客户总数", value: data?.totalCustomers, icon: <UserAddOutlined />, color: "text-purple-500", bg: "bg-purple-50" },
          { title: "推广加人", value: data?.totalAdds, icon: <RiseOutlined />, color: "text-cyan-500", bg: "bg-cyan-50" },
        ].map((item, i) => (
          <Col xs={12} sm={8} md={4} key={i}>
            <Card size="small" className="hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg ${item.bg} flex items-center justify-center ${item.color} text-lg`}>
                  {item.icon}
                </div>
                <div>
                  <div className="text-xs text-gray-400">{item.title}</div>
                  <div className="text-lg font-bold">{item.value}</div>
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* 图表行 */}
      <Row gutter={[12, 12]} className="mb-4">
        <Col xs={24} lg={14}>
          <Card title="近7天订单趋势" size="small">
            <ReactECharts option={trendOption} style={{ height: 280 }} />
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="科室金额分布" size="small">
            <ReactECharts option={deptPieOption} style={{ height: 280 }} />
          </Card>
        </Col>
      </Row>

      {/* 表格行 */}
      <Row gutter={[12, 12]}>
        <Col xs={24} lg={10}>
          <Card title="最近订单" size="small">
            <Table columns={orderColumns} dataSource={data?.recentOrders || []} rowKey="id" size="small" pagination={false} scroll={{ x: 600 }} />
          </Card>
        </Col>
        <Col xs={24} lg={6}>
          <Card title="科室排名" size="small">
            <Table columns={deptColumns} dataSource={data?.deptStats || []} rowKey="name" size="small" pagination={false} />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="销售业绩" size="small">
            <ReactECharts option={salesBarOption} style={{ height: 240 }} />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
