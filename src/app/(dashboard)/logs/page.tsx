"use client";

import { useEffect, useState } from "react";
import { Table, Card, Typography, Tag, Select, Space, Button } from "antd";
import { ReloadOutlined } from "@ant-design/icons";

const { Title } = Typography;

const actionColors: Record<string, string> = {
  "创建订单": "blue", "编辑订单": "orange", "删除订单": "red",
  "审核通过": "green", "审核驳回": "red",
  "创建客户": "blue", "编辑客户": "orange", "删除客户": "red",
  "加急": "volcano", "暂不发货": "gold", "取消暂不发货": "cyan",
  "修改密码": "purple", "创建用户": "green", "删除用户": "red",
  "新增跟进": "lime",
};

export default function LogsPage() {
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState<any[]>([]);
  const [filterUser, setFilterUser] = useState("");
  const [filterAction, setFilterAction] = useState("");

  const fetchData = () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: "20" });
    if (filterUser) params.set("userId", filterUser);
    if (filterAction) params.set("action", filterAction);
    fetch(`/api/logs?${params}`).then(r => r.json()).then(res => { setData(res.data); setTotal(res.total); }).finally(() => setLoading(false));
  };

  useEffect(() => { fetch("/api/users?all=1").then(r => r.json()).then(setUsers); fetchData(); }, [page]);

  const columns = [
    { title: "操作人", dataIndex: "user_name", width: 100, render: (v: string) => <strong>{v}</strong> },
    { title: "操作", dataIndex: "action", width: 120, render: (v: string) => <Tag color={actionColors[v] || "default"}>{v}</Tag> },
    { title: "目标", dataIndex: "target", width: 80 },
    { title: "详情", dataIndex: "detail", width: 200, ellipsis: true, render: (v: string) => v || "-" },
    { title: "IP", dataIndex: "ip", width: 130, render: (v: string) => v || "-" },
    { title: "浏览器", dataIndex: "browser", width: 120, render: (v: string) => v || "-" },
    { title: "位置", dataIndex: "location", width: 160, ellipsis: true, render: (v: string) => v || "-" },
    { title: "时间", dataIndex: "created_at", width: 160 },
  ];

  const actions = [...new Set(data.map(d => d.action))].map(a => ({ label: a, value: a }));

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Title level={4} className="!mb-0">操作日志</Title>
        <Button icon={<ReloadOutlined />} onClick={fetchData}>刷新</Button>
      </div>
      <Card className="mb-4" size="small">
        <Space>
          <Select placeholder="操作人" allowClear style={{ width: 180 }} value={filterUser || undefined}
            options={users.map((u: any) => ({ label: u.name, value: u.id }))}
            onChange={v => { setFilterUser(v || ""); setPage(1); }} />
          <Select placeholder="操作类型" allowClear style={{ width: 160 }} value={filterAction || undefined}
            options={actions} onChange={v => { setFilterAction(v || ""); setPage(1); }} />
          <Button type="primary" onClick={() => { setPage(1); fetchData(); }}>查询</Button>
        </Space>
      </Card>
      <Card>
        <Table columns={columns} dataSource={data} rowKey="id" loading={loading} scroll={{ x: 800 }}
          pagination={{ current: page, pageSize: 20, total, showTotal: t => `共 ${t} 条`, onChange: p => setPage(p) }} />
      </Card>
    </div>
  );
}
