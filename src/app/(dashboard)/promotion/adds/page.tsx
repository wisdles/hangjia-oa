"use client";

import { useEffect, useState } from "react";
import { Table, Card, Input, Button, Space, Typography, DatePicker, Modal, Form, InputNumber, Select, Row, Col, Statistic, App, Popconfirm } from "antd";
import { SearchOutlined, ReloadOutlined, PlusOutlined, EditOutlined, DeleteOutlined, TeamOutlined, UserAddOutlined, RiseOutlined } from "@ant-design/icons";
import { useSession } from "next-auth/react";
import { currentMonthRange } from "@/lib/date-range";
import dayjs from "dayjs";

const { Title } = Typography;
const { RangePicker } = DatePicker;

export default function PromotionAddsPage() {
  const { message } = App.useApp();
  const { data: session } = useSession();
  const currentUser = session?.user as any;
  const isAdmin = currentUser?.role === "admin";
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [name, setName] = useState("");
  const [dateRange, setDateRange] = useState<[string, string] | null>(currentMonthRange());
  const [modalOpen, setModalOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<any>(null);
  const [form] = Form.useForm();
  const [users, setUsers] = useState<any[]>([]);

  const fetchData = () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: "15" });
    if (name) params.set("name", name);
    if (dateRange) { params.set("startDate", dateRange[0]); params.set("endDate", dateRange[1]); }
    fetch(`/api/promotion/adds?${params}`).then(r => r.json()).then(res => {
      setData(res.data || []); setTotal(res.total || 0); setSummary(res.summary || {});
    }).finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); fetch("/api/users").then(r => r.json()).then(setUsers); }, [page]);

  const openAdd = () => { setEditRecord(null); form.resetFields(); setModalOpen(true); };
  const openEdit = (r: any) => { setEditRecord(r); form.setFieldsValue({ ...r, addedAt: r.addedAt ? dayjs(r.addedAt) : null }); setModalOpen(true); };

  const handleSubmit = async (values: any) => {
    const payload = { ...values, salesUserId: isAdmin ? values.salesUserId : currentUser?.id };
    const url = editRecord ? `/api/promotion/adds` : "/api/promotion/adds";
    const method = editRecord ? "PUT" : "POST";
    if (editRecord) payload.id = editRecord.id;

    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    if (res.ok) { message.success(editRecord ? "已更新" : "已添加"); setModalOpen(false); form.resetFields(); fetchData(); }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/promotion/adds?id=${id}`, { method: "DELETE" });
    message.success("已删除"); fetchData();
  };

  const columns = [
    { title: "销售姓名", dataIndex: "salesName", width: 100 },
    { title: "微信号码", dataIndex: "wechat", width: 150, render: (v: string) => v || "-" },
    { title: "加人数量", dataIndex: "addCount", width: 100, render: (v: number) => <strong>{v}</strong> },
    { title: "加人时间", dataIndex: "addedAt", width: 130 },
    {
      title: "操作", width: 120,
      render: (_: any, r: any) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(r)}>编辑</Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(r.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Title level={4} className="!mb-4">加人管理</Title>

      {/* 汇总卡片 */}
      <Row gutter={[12, 12]} className="mb-4">
        <Col xs={12} sm={8} md={6}>
          <Card size="small"><Statistic title="总加人数" value={summary.totalAdds || 0} prefix={<UserAddOutlined className="text-blue-500" />} suffix="人" /></Card>
        </Col>
        <Col xs={12} sm={8} md={6}>
          <Card size="small"><Statistic title="记录条数" value={summary.totalRecords || 0} prefix={<RiseOutlined className="text-green-500" />} /></Card>
        </Col>
        <Col xs={12} sm={8} md={6}>
          <Card size="small"><Statistic title="涉及销售" value={summary.totalSales || 0} prefix={<TeamOutlined className="text-purple-500" />} suffix="人" /></Card>
        </Col>
        <Col xs={12} sm={8} md={6}>
          <Card size="small"><Statistic title="总记录数" value={total} prefix={<RiseOutlined className="text-orange-500" />} suffix="条" /></Card>
        </Col>
      </Row>

      <Card className="mb-4">
        <Space wrap>
          <Input placeholder="销售姓名" value={name} onChange={e => setName(e.target.value)}
            onPressEnter={() => { setPage(1); fetchData(); }} style={{ width: 180 }} />
          <RangePicker onChange={(dates) => {
            if (dates?.[0] && dates?.[1]) setDateRange([dates[0].format("YYYY-MM-DD"), dates[1].format("YYYY-MM-DD")]);
            else setDateRange(null);
          }} />
          <Button type="primary" icon={<SearchOutlined />} onClick={() => { setPage(1); fetchData(); }}>搜索</Button>
          <Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>添加记录</Button>
        </Space>
      </Card>

      <Card>
        <Table columns={columns} dataSource={data} rowKey="id" loading={loading}
          pagination={{ current: page, pageSize: 15, total, showTotal: t => `共 ${t} 条`, onChange: p => setPage(p) }} />
      </Card>

      <Modal title={editRecord ? "编辑记录" : "添加加人记录"} open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => form.submit()} okText="保存">
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item name="salesUserId" label="销售" initialValue={isAdmin ? undefined : currentUser?.id} rules={[{ required: true }]}>
            {isAdmin ? <Select placeholder="选择销售" options={users.map((u: any) => ({ label: u.name, value: u.id }))} />
              : <Input disabled value={currentUser?.name} />}
          </Form.Item>
          <Form.Item name="wechat" label="微信号码"><Input placeholder="微信号" /></Form.Item>
          <Form.Item name="addCount" label="加人数量" rules={[{ required: true }]}>
            <InputNumber min={0} style={{ width: "100%" }} placeholder="加人人数" />
          </Form.Item>
          <Form.Item name="addedAt" label="加人日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
