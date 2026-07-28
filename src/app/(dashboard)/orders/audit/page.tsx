"use client";

import { useEffect, useState } from "react";
import { Table, Card, Button, Space, Typography, Tag, App } from "antd";
import { ReloadOutlined, CheckOutlined, CloseOutlined } from "@ant-design/icons";
import dayjs from "dayjs";

const { Title } = Typography;

export default function AuditPage() {
  const { modal, message } = App.useApp();
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [urgentCount, setUrgentCount] = useState(0);

  const fetchData = () => {
    setLoading(true);
    fetch(`/api/orders?status=待审核&page=${page}&pageSize=15`)
      .then(r => r.json()).then(res => { setData(res.data); setTotal(res.total); }).finally(() => setLoading(false));
    // 加急订单数
    fetch("/api/orders?page=1&pageSize=1").then(r => r.json()).then(res => {
      const urg = res.data?.filter((o: any) => o.isUrgent).length || 0;
      setUrgentCount(urg);
    }).catch(() => {});
  };

  useEffect(() => { fetchData(); }, [page]);

  const handleAudit = async (id: string, action: "approve" | "reject") => {
    modal.confirm({
      title: action === "approve" ? "确认审核通过？" : "确认驳回？",
      content: action === "reject" ? "驳回后订单状态将变为「已取消」" : "通过后订单状态将变为「正常」",
      onOk: async () => {
        const res = await fetch(`/api/orders/${id}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, action }),
        });
        if (res.ok) { message.success(action === "approve" ? "审核通过" : "已驳回"); fetchData(); }
      },
    });
  };

  const columns = [
    { title: "订单号", dataIndex: "orderNo", width: 170, render: (v: string) => <span className="font-mono text-xs">{v}</span> },
    { title: "客户", dataIndex: "customerName", width: 90 },
    { title: "出单人", dataIndex: "salesName", width: 80 },
    { title: "订单类型", dataIndex: "orderType", width: 70 },
    { title: "金额", dataIndex: "amount", width: 90, render: (v: number) => `¥${v.toLocaleString()}` },
    { title: "付款方式", dataIndex: "payment", width: 70 },
    { title: "渠道", dataIndex: "channel", width: 80 },
    { title: "就诊", dataIndex: "visitStatus", width: 70, render: (v: string) => <Tag color={v==="已就诊"?"green":"default"}>{v||"待预约"}</Tag> },
    { title: "加急", key: "urgent", width: 60, render: (_:any, r:any) => r.isUrgent ? <Tag color="red">加急</Tag> : null },
    { title: "创建时间", dataIndex: "createdAt", width: 150, render: (v: string) => dayjs(v).format("YYYY-MM-DD HH:mm:ss") },
    {
      title: "审核操作", key: "action", width: 180, fixed: "right" as const,
      render: (_: any, r: any) => (
        <Space>
          <Button type="primary" size="small" icon={<CheckOutlined />} onClick={() => handleAudit(r.id, "approve")}>通过</Button>
          <Button color="danger" variant="solid" size="small" icon={<CloseOutlined />} onClick={() => handleAudit(r.id, "reject")}>驳回</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Title level={4} className="!mb-0">
          订单审核
          {urgentCount > 0 && <Tag color="red" className="ml-2">{urgentCount} 个加急</Tag>}
        </Title>
        <Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button>
      </div>
      <Card>
        <Table columns={columns} dataSource={data} rowKey="id" loading={loading} scroll={{ x: 1300 }}
          pagination={{ current: page, pageSize: 15, total, showTotal: t => `${t} 单待审核`, onChange: p => setPage(p) }} />
      </Card>
    </div>
  );
}
