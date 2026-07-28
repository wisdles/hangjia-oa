"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Table, Card, Button, Space, Typography, Modal, Form, Input, Select, DatePicker, Tag, App } from "antd";
import { PlusOutlined, ReloadOutlined, PhoneOutlined } from "@ant-design/icons";

const { Title } = Typography;

export default function FollowUpsPage() {
  const { message } = App.useApp();
  const { data: session } = useSession();
  const currentUser = session?.user as any;
  const isAdmin = currentUser?.role === "admin";
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [form] = Form.useForm();

  const fetchData = () => {
    setLoading(true);
    fetch(`/api/follow-ups?page=${page}&pageSize=15`).then(r => r.json())
      .then(res => { setData(res.data); setTotal(res.total); }).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
    fetch("/api/customers?pageSize=100").then(r => r.json()).then(res => setCustomers(res.data || []));
    fetch("/api/users").then(r => r.json()).then(setUsers);
  }, []);

  const handleAdd = async (values: any) => {
    const res = await fetch("/api/follow-ups", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, salesUserId: values.salesUserId || currentUser?.id }),
    });
    if (res.ok) { message.success("跟进记录已添加"); setModalOpen(false); form.resetFields(); fetchData(); }
  };

  const columns = [
    { title: "客户", dataIndex: "customerName", width: 100 },
    { title: "销售", dataIndex: "salesName", width: 80 },
    { title: "跟进内容", dataIndex: "content", width: 300, ellipsis: false },
    { title: "下次跟进", dataIndex: "nextAt", width: 110, render: (v: string) => v ? <Tag color="blue">{v}</Tag> : "-" },
    { title: "创建时间", dataIndex: "createdAt", width: 160 },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Title level={4} className="!mb-0">客户跟进</Title>
        <Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>添加跟进</Button>
          <Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button>
        </Space>
      </div>
      <Card>
        <Table columns={columns} dataSource={data} rowKey="id" loading={loading} scroll={{ x: 800 }}
          pagination={{ current: page, pageSize: 15, total, showTotal: t => `共 ${t} 条`, onChange: p => setPage(p) }} />
      </Card>

      <Modal title="添加跟进记录" open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()}>
        <Form form={form} layout="vertical" onFinish={handleAdd}>
          <Form.Item name="customerId" label="客户" rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label"
              options={customers.map((c: any) => ({ label: `${c.name} (${c.phone})`, value: c.id }))} placeholder="选择客户" />
          </Form.Item>
          <Form.Item name="salesUserId" label="销售" initialValue={isAdmin ? undefined : currentUser?.id}>
            {isAdmin ? (
              <Select options={users.map((u: any) => ({ label: u.name, value: u.id }))} placeholder="选择销售" />
            ) : (
              <Input disabled value={currentUser?.name || ""} />
            )}
          </Form.Item>
          <Form.Item name="content" label="跟进内容" rules={[{ required: true }]}>
            <Input.TextArea rows={3} placeholder="记录沟通内容..." />
          </Form.Item>
          <Form.Item name="nextAt" label="下次跟进日期">
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
