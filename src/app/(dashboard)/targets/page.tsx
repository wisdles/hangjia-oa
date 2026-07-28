"use client";

import { useEffect, useState } from "react";
import { Table, Card, Button, Space, Typography, Modal, Form, InputNumber, Select, Progress, App } from "antd";
import { PlusOutlined, ReloadOutlined } from "@ant-design/icons";

const { Title } = Typography;

export default function TargetsPage() {
  const { message } = App.useApp();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [form] = Form.useForm();

  const fetchData = () => {
    setLoading(true);
    fetch("/api/targets").then(r => r.json()).then(setData).finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); fetch("/api/users").then(r => r.json()).then(setUsers); }, []);

  const handleAdd = async (values: any) => {
    const now = new Date();
    const res = await fetch("/api/targets", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, year: now.getFullYear(), month: now.getMonth() + 1 }),
    });
    if (res.ok) { message.success("目标已设置"); setModalOpen(false); form.resetFields(); fetchData(); }
  };

  const columns = [
    { title: "销售", dataIndex: "salesName", width: 100 },
    {
      title: "订单目标", key: "orderTarget", width: 200,
      render: (_: any, r: any) => (
        <div>
          <div className="text-xs text-gray-400">{r.actualOrders} / {r.targetOrders} 单</div>
          <Progress percent={r.orderRate} size="small" status={r.orderRate >= 100 ? "success" : "active"} />
        </div>
      ),
    },
    {
      title: "金额目标", key: "amountTarget", width: 220,
      render: (_: any, r: any) => (
        <div>
          <div className="text-xs text-gray-400">¥{r.actualAmount.toLocaleString()} / ¥{r.targetAmount.toLocaleString()}</div>
          <Progress percent={r.amountRate} size="small" status={r.amountRate >= 100 ? "success" : "active"} />
        </div>
      ),
    },
    { title: "目标月份", key: "period", width: 100, render: (_: any, r: any) => `${r.year}-${String(r.month).padStart(2, "0")}` },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Title level={4} className="!mb-0">销售目标</Title>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>设定目标</Button>
          <Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button>
        </Space>
      </div>
      <Card>
        <Table columns={columns} dataSource={data} rowKey="id" loading={loading} pagination={false} />
      </Card>

      <Modal title="设定本月销售目标" open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleAdd}>
          <Form.Item name="salesUserId" label="销售" rules={[{ required: true }]}>
            <Select options={users.map((u: any) => ({ label: u.name, value: u.id }))} placeholder="选择销售" />
          </Form.Item>
          <Form.Item name="targetOrders" label="目标订单数（单）" rules={[{ required: true }]}>
            <InputNumber min={1} style={{ width: "100%" }} placeholder="例如: 30" />
          </Form.Item>
          <Form.Item name="targetAmount" label="目标金额（元）" rules={[{ required: true }]}>
            <InputNumber min={1000} step={1000} style={{ width: "100%" }} placeholder="例如: 80000" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
