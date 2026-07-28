"use client";

import { useEffect, useState } from "react";
import { Table, Card, Input, Button, Space, Tag, Typography, App } from "antd";
import { SearchOutlined, ReloadOutlined } from "@ant-design/icons";
import dayjs from "dayjs";

const { Title } = Typography;

export default function DeferredOrdersPage() {
  const { message } = App.useApp();
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");

  const fetchOrders = () => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("pageSize", "15");
    if (keyword) params.set("keyword", keyword);

    fetch(`/api/orders/deferred?${params}`)
      .then((r) => r.json())
      .then((res) => {
        setData(res.data || []);
        setTotal(res.total || 0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrders(); }, [page]);

  const handleCancelDefer = async (id: string) => {
    const res = await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      message.success("已取消暂不发货");
      fetchOrders();
    } else {
      message.error("操作失败");
    }
  };

  const columns = [
    { title: "订单号", dataIndex: "orderNo", key: "orderNo", width: 180, render: (v: string) => <span className="font-mono text-xs">{v}</span> },
    { title: "客户名称", dataIndex: "customerName", key: "customerName", width: 110 },
    { title: "出单人", dataIndex: "salesName", key: "salesName", width: 80 },
    { title: "订单类型", dataIndex: "orderType", key: "orderType", width: 70 },
    {
      title: "金额", dataIndex: "amount", key: "amount", width: 120,
      render: (v: number, r: any) => (
        <div>
          <div>总额: ¥{v.toLocaleString()}</div>
          {r.deposit > 0 && <div className="text-gray-400 text-xs">订金: ¥{r.deposit.toLocaleString()}</div>}
          {r.balance > 0 && <div className="text-orange-400 text-xs">待收: ¥{r.balance.toLocaleString()}</div>}
        </div>
      ),
    },
    { title: "付款方式", dataIndex: "payment", key: "payment", width: 70 },
    { title: "状态", dataIndex: "status", key: "status", width: 70, render: (v: string) => <Tag color="green">{v}</Tag> },
    { title: "快递", dataIndex: "courier", key: "courier", width: 80, render: (v: string) => v ? `${v} (未发货)` : "未发货" },
    { title: "部门", dataIndex: "departmentName", key: "departmentName", width: 90 },
    { title: "创建时间", dataIndex: "createdAt", key: "createdAt", width: 160, render: (v: string) => dayjs(v).format("YYYY-MM-DD HH:mm:ss") },
    {
      title: "操作", key: "action", width: 140, fixed: "right" as const,
      render: (_: any, record: any) => (
        <Button type="primary" size="small" onClick={() => handleCancelDefer(record.id)}>
          取消暂不发货
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Title level={4} className="!mb-4">暂不发货订单</Title>
      <Card className="mb-4">
        <Space>
          <Input
            placeholder="搜索订单号/客户"
            prefix={<SearchOutlined />}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onPressEnter={() => { setPage(1); fetchOrders(); }}
            style={{ width: 250 }}
          />
          <Button type="primary" icon={<SearchOutlined />} onClick={() => { setPage(1); fetchOrders(); }}>搜索</Button>
          <Button icon={<ReloadOutlined />} onClick={fetchOrders}>刷新</Button>
        </Space>
      </Card>
      <Card>
        <Table
          columns={columns}
          dataSource={data}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1200 }}
          pagination={{
            current: page, pageSize: 15, total,
            showSizeChanger: false,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (p) => setPage(p),
          }}
        />
      </Card>
    </div>
  );
}
