"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  Table, Card, Input, Select, Button, Space, Tag, Typography, DatePicker, Row, Col,
  Dropdown, App, Modal, Form, InputNumber, Tabs, Upload,
} from "antd";
import {
  SearchOutlined, ReloadOutlined, DownOutlined,
  EyeOutlined, FieldTimeOutlined, FileTextOutlined,
  PauseCircleOutlined, EditOutlined, DollarOutlined,
  PlusOutlined, UploadOutlined, DeleteOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

const { Title } = Typography;
const { RangePicker } = DatePicker;

const statusColorMap: Record<string, string> = {
  "待审核": "orange", "正常": "green", "已完成": "blue", "已取消": "default",
};

export default function OrdersPage() {
  const { data: session } = useSession();
  const { modal, message } = App.useApp();
  const currentUser = session?.user as any;
  const isAdmin = currentUser?.role === "admin";

  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);

  // Filters
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [payment, setPayment] = useState("");
  const [orderType, setOrderType] = useState("");
  const [dateRange, setDateRange] = useState<[string, string] | null>(null);

  // Modal state
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailOrder, setDetailOrder] = useState<any>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editOrder, setEditOrder] = useState<any>(null);
  const [changePriceOpen, setChangePriceOpen] = useState(false);
  const [changePriceId, setChangePriceId] = useState("");
  const [changePriceForm] = Form.useForm();
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm] = Form.useForm();
  const [customers, setCustomers] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [salesUsers, setSalesUsers] = useState<any[]>([]);
  const [wechatList, setWechatList] = useState<any[]>([]);
  const [trackOpen, setTrackOpen] = useState(false); const [trackData, setTrackData] = useState<any>(null);
  const [trackLoading, setTrackLoading] = useState(false);

  const fetchOrders = () => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));
    if (keyword) params.set("keyword", keyword);
    if (status === "复诊") { params.set("orderType", "复诊"); } else if (status) { params.set("status", status); }
    if (payment) params.set("payment", payment);
    if (orderType) params.set("orderType", orderType);
    if (dateRange) {
      params.set("startDate", dateRange[0]);
      params.set("endDate", dateRange[1]);
    }

    fetch(`/api/orders?${params}`)
      .then((r) => r.json())
      .then((res) => {
        setData(res.data || []);
        setTotal(res.total || 0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrders(); }, [page, pageSize, status]);

  // 加载下拉数据
  useEffect(() => {
    fetch("/api/customers?pageSize=200").then(r => r.json()).then(res => setCustomers(res.data || []));
    fetch("/api/departments").then(r => r.json()).then(setDepartments);
    fetch("/api/users").then(r => r.json()).then(setSalesUsers);
    fetch("/api/wechat").then(r => r.json()).then(d => setWechatList((d||[]).filter((w:any)=>w.status!=="inactive")));
  }, []);

  const handleCreateOrder = async (values: any) => {
    // 销售强制用自己的 ID
    const salesUserId = isAdmin ? values.salesUserId : currentUser?.id;
    // 提取上传截图 URL
    const screenshotUrl = values.screenshot?.[0]?.response?.url || values.screenshot?.[0]?.url || "";
    const payload = { ...values, salesUserId, screenshotUrl };
    delete payload.screenshot;

    const res = await fetch("/api/orders", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    if (res.ok) { message.success("订单已创建"); setCreateOpen(false); createForm.resetFields(); fetchOrders(); }
    else { message.error("创建失败"); }
  };

  const handleDefer = async (id: string) => {
    const res = await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "defer" }),
    });
    if (res.ok) { message.success("已标记为暂不发货"); fetchOrders(); }
  };

  const handleCollect = async (record: any) => {
    modal.confirm({
      title: "确认收款", content: `将收齐尾款 ¥${record.balance.toLocaleString()}，订单变更为全款`,
      onOk: async () => {
        const res = await fetch(`/api/orders/${record.id}`, {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: record.id, payment: "全款", deposit: record.amount, balance: 0 }),
        });
        if (res.ok) { message.success("已收全款"); fetchOrders(); }
      },
    });
  };

  const toggleUrgent = async (record: any) => {
    const action = record.isUrgent ? "cancelUrgent" : "urgent";
    const msg = record.isUrgent ? "已取消加急" : "已标记为加急";
    const res = await fetch(`/api/orders/${record.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: record.id, action }),
    });
    if (res.ok) { message.success(msg); fetchOrders(); }
  };

  const showDetail = (record: any) => {
    setDetailOrder(record);
    setDetailOpen(true);
  };

  const showEdit = (record: any) => {
    setEditOrder(record);
    setEditOpen(true);
  };

  const columns = [
    { title: "订单号", dataIndex: "orderNo", key: "orderNo", width: 180, fixed: "left" as const, align: "center" as const,
      render: (v: string, r: any) => (
        <span>
          <span className="font-mono text-xs text-blue-600">{v}</span>
          {r.isUrgent && <Tag color="red" className="ml-1 text-[10px] leading-none" style={{ padding: "0 4px", fontSize: 10 }}>加急</Tag>}
        </span>
      )},
    { title: "客户名称", dataIndex: "customerName", key: "customerName", width: 100, align: "center" as const },
    { title: "项目", dataIndex: "departmentName", key: "departmentName", width: 85, align: "center" as const },
    { title: "出单人", dataIndex: "salesName", key: "salesName", width: 80, align: "center" as const },
    { title: "订单类型", dataIndex: "orderType", key: "orderType", width: 75, align: "center" as const },
    {
      title: "订单总金额", key: "amount_group", width: 140, align: "center" as const,
      render: (_: any, r: any) => (
        <div className="text-xs leading-tight">
          <div>总额: <span className="font-bold">¥{r.amount.toLocaleString()}</span></div>
          {r.deposit > 0 && <div className="text-gray-400">订金: ¥{r.deposit.toLocaleString()}</div>}
          {r.balance > 0 && <div className="text-orange-500">待收: ¥{r.balance.toLocaleString()}</div>}
        </div>
      ),
    },
    { title: "付款方式", dataIndex: "payment", key: "payment", width: 75, align: "center" as const },
    { title: "订单状态", dataIndex: "status", key: "status", width: 80, align: "center" as const,
      render: (v: string) => <Tag color={statusColorMap[v] || "default"}>{v}</Tag> },
    { title: "渠道", dataIndex: "channel", key: "channel", width: 80, align: "center" as const },
    { title: "备注", dataIndex: "remark", key: "remark", width: 140, ellipsis: true, align: "center" as const,
      render: (v: string) => v ? <span className="text-xs text-gray-500">{v}</span> : "-" },
    {
      title: "快递", key: "shipping", width: 100, align: "center" as const,
      render: (_: any, r: any) => (
        <div className="text-xs">
          {r.courier ? <div>快递: {r.courier}</div> : <div>未指定</div>}
          <div>{r.shippingStatus}</div>
        </div>
      ),
    },
    { title: "创建时间", dataIndex: "createdAt", key: "createdAt", width: 150, align: "center" as const,
      render: (v: string) => dayjs(v).format("YYYY-MM-DD HH:mm:ss") },
    {
      title: "操作", key: "action", width: 320, fixed: "right" as const, align: "center" as const,
      render: (_: any, record: any) => (
        <Space size={2} wrap>
          <Button type="primary" size="small" ghost icon={<EyeOutlined />}
            onClick={() => showDetail(record)}>查看详情</Button>
          <Button color={record.isUrgent ? "default" : "danger"} variant={record.isUrgent ? "outlined" : "solid"}
            size="small" icon={<FieldTimeOutlined />}
            onClick={() => toggleUrgent(record)}>
            {record.isUrgent ? "取消加急" : "加急"}
          </Button>
<Button color="orange" variant="solid" size="small" icon={<PauseCircleOutlined />}
            onClick={() => handleDefer(record.id)}>暂不发货</Button>
          {isAdmin && record.status === "正常" && (
            <Button color="green" variant="solid" size="small" icon={<DollarOutlined />}
              onClick={async () => {
                const res = await fetch(`/api/orders/${record.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: record.id, action: "complete" }) });
                if (res.ok) { message.success("已标记为已完成"); fetchOrders(); } else { message.error("操作失败"); }
              }}>标记完成</Button>
          )}
          {record.balance > 0 && (
            <Button color="green" variant="solid" size="small" icon={<DollarOutlined />}
              onClick={() => handleCollect(record)}>收款</Button>
          )}
          {record.courier && record.trackingNo && (
            <Button color="geekblue" variant="outlined" size="small"
              onClick={async () => { setTrackOpen(true); setTrackLoading(true);
                const r = await fetch(`/api/track?courier=${record.courier}&no=${record.trackingNo}`);
                setTrackData(await r.json()); setTrackLoading(false);
              }}>📦 查物流</Button>
          )}
          <Dropdown
            menu={{
              items: [
                { key: "edit", icon: <EditOutlined />, label: "修改", onClick: () => showEdit(record) },
                { key: "changePrice", icon: <DollarOutlined />, label: "申请改价", onClick: () => { setChangePriceId(record.id); setChangePriceOpen(true); } },
                { type: "divider" as const },
                { key: "delete", icon: <DeleteOutlined />, label: "删除订单", danger: true, onClick: () => {
                  modal.confirm({ title: "确认删除此订单？", content: `订单号: ${record.orderNo}`, okText: "删除", okType: "danger", onOk: async () => {
                    const res = await fetch(`/api/orders/${record.id}?id=${record.id}`, { method: "DELETE" });
                    if (res.ok) { message.success("已删除"); fetchOrders(); }
                  }});
                }},
              ],
            }}
          >
            <Button size="small">更多 <DownOutlined /></Button>
          </Dropdown>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Title level={4} className="!mb-0">订单列表</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>新增订单</Button>
      </div>

      <Tabs
        activeKey={status}
        onChange={(key) => { setStatus(key); setPage(1); }}
        className="mb-0"
        items={[
          { key: "", label: <span className="px-2">全部</span> },
          { key: "待审核", label: <span className="px-2">待审核</span> },
          { key: "正常", label: <span className="px-2">正常</span> },
          { key: "已完成", label: <span className="px-2">已完成</span> },
          { key: "已取消", label: <span className="px-2">已取消</span> },
          { key: "复诊", label: <span className="px-2">补发</span> },
        ]}
      />

      <Card className="mb-4">
        <Row gutter={[12, 12]}>
          <Col xs={24} sm={12} md={4}>
            <Input placeholder="搜索订单号/客户/手机号" prefix={<SearchOutlined />} allowClear
              value={keyword} onChange={(e) => setKeyword(e.target.value)}
              onPressEnter={() => { setPage(1); fetchOrders(); }} />
          </Col>
          <Col xs={12} sm={6} md={3}>
            <Select placeholder="订单状态" allowClear value={status || undefined}
              options={[{label:"全部",value:""},{label:"待审核",value:"待审核"},{label:"正常",value:"正常"},{label:"已完成",value:"已完成"},{label:"已取消",value:"已取消"}]}
              onChange={(v) => setStatus(v || "")} style={{ width: "100%" }} />
          </Col>
          <Col xs={12} sm={6} md={3}>
            <Select placeholder="付款方式" allowClear value={payment || undefined}
              options={[{label:"全部",value:""},{label:"全款",value:"全款"},{label:"订金",value:"订金"}]}
              onChange={(v) => setPayment(v || "")} style={{ width: "100%" }} />
          </Col>
          <Col xs={12} sm={6} md={3}>
            <Select placeholder="订单类型" allowClear value={orderType || undefined}
              options={[{label:"全部",value:""},{label:"初诊",value:"初诊"},{label:"复诊",value:"复诊"}]}
              onChange={(v) => setOrderType(v || "")} style={{ width: "100%" }} />
          </Col>
          <Col xs={12} sm={6} md={4}>
            <RangePicker style={{ width: "100%" }}
              onChange={(dates) => {
                if (dates && dates[0] && dates[1]) {
                  setDateRange([dates[0].format("YYYY-MM-DD"), dates[1].format("YYYY-MM-DD")]);
                } else { setDateRange(null); }
              }} />
          </Col>
          <Col xs={24} sm={6} md={4}>
            <Space>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => { setPage(1); fetchOrders(); }}>搜索</Button>
              <Button icon={<ReloadOutlined />} onClick={fetchOrders}>刷新</Button>
            </Space>
          </Col>
        </Row>
      </Card>

      <Card>
        <Table
          rowSelection={{
            selectedRowKeys,
            onChange: (keys) => setSelectedRowKeys(keys as string[]),
          }}
          columns={columns}
          dataSource={data}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1600 }}
          size="middle"
          pagination={{
            current: page, pageSize, total,
            showSizeChanger: true, showQuickJumper: true,
            pageSizeOptions: ["15", "30", "50", "100"],
            showTotal: (t) => `共 ${t} 条记录`,
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
        />
      </Card>

      {/* 订单详情弹窗 */}
      <Modal title="订单详情" open={detailOpen} onCancel={() => setDetailOpen(false)} footer={null} width={700}>
        {detailOrder && (
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><span className="text-gray-500">订单号：</span>{detailOrder.orderNo}</div>
            <div><span className="text-gray-500">订单状态：</span><Tag color={statusColorMap[detailOrder.status]}>{detailOrder.status}</Tag></div>
            <div><span className="text-gray-500">客户名称：</span>{detailOrder.customerName}</div>
            <div><span className="text-gray-500">手机号：</span>{detailOrder.customerPhone}</div>
            <div><span className="text-gray-500">出单人：</span>{detailOrder.salesName}</div>
            <div><span className="text-gray-500">订单类型：</span>{detailOrder.orderType}</div>
            <div><span className="text-gray-500">订单金额：</span>¥{detailOrder.amount.toLocaleString()}</div>
            <div><span className="text-gray-500">付款方式：</span>{detailOrder.payment}</div>
            {detailOrder.deposit > 0 && <div><span className="text-gray-500">订金：</span>¥{detailOrder.deposit.toLocaleString()}</div>}
            {detailOrder.balance > 0 && <div><span className="text-gray-500">待收金额：</span><span className="text-red-500 font-bold">¥{detailOrder.balance.toLocaleString()}</span></div>}
            {detailOrder.payment === "订金" && detailOrder.balance === 0 && <div><span className="text-gray-500">收款状态：</span><Tag color="green">已收全款</Tag></div>}
            {detailOrder.payment === "订金" && detailOrder.balance > 0 && <div><span className="text-gray-500">收款状态：</span><Tag color="orange">待收尾款</Tag></div>}
            <div><span className="text-gray-500">快递：</span>{detailOrder.courier || "未指定"} ({detailOrder.shippingStatus})</div>
            <div><span className="text-gray-500">部门：</span>{detailOrder.departmentName}</div>
            <div><span className="text-gray-500">开方医生：</span>{detailOrder.doctorName || "-"}</div>
            <div><span className="text-gray-500">处方：</span>{detailOrder.prescription || "-"}</div>
            <div><span className="text-gray-500">推广渠道：</span>{detailOrder.channel || "-"}</div>
            <div className="col-span-2"><span className="text-gray-500">备注：</span>{detailOrder.remark || "-"}</div>
            <div className="col-span-2"><span className="text-gray-500">地址：</span>{detailOrder.customerAddress || "-"}</div>
            <div className="col-span-2"><span className="text-gray-500">创建时间：</span>{dayjs(detailOrder.createdAt).format("YYYY-MM-DD HH:mm:ss")}</div>
            {detailOrder.screenshotUrl && (
              <div className="col-span-2"><span className="text-gray-500">收款截图：</span>
                <img src={detailOrder.screenshotUrl} alt="收款截图" className="mt-1 max-w-[200px] rounded border" />
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* 编辑订单弹窗 */}
      <Modal title="修改订单" open={editOpen} onCancel={() => setEditOpen(false)}
        onOk={async () => {
          const vals = { id: editOrder?.id, status: editOrder?.status, courier: editOrder?.courier, remark: editOrder?.remark };
          await fetch(`/api/orders/${editOrder?.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(vals) });
          message.success("已更新"); setEditOpen(false); fetchOrders();
        }} okText="保存">
        {editOrder && (
          <Form layout="vertical">
            <Form.Item label="订单状态">
              <Select defaultValue={editOrder.status}
                options={[{value:"待审核"},{value:"正常"},{value:"已完成"},{value:"已取消"}]} />
            </Form.Item>
            <Form.Item label="快递公司">
              <Input defaultValue={editOrder.courier} />
            </Form.Item>
            <Form.Item label="快递单号">
              <Input defaultValue={editOrder.trackingNo} />
            </Form.Item>
            <Form.Item label="备注">
              <Input.TextArea defaultValue={editOrder.remark} rows={3} />
            </Form.Item>
          </Form>
        )}
      </Modal>

      {/* 申请改价弹窗 */}
      <Modal title="申请改价" open={changePriceOpen} onCancel={() => setChangePriceOpen(false)}
        onOk={() => changePriceForm.submit()} okText="确认改价">
        <Form form={changePriceForm} layout="vertical" onFinish={async (vals) => {
          // 保存改价申请到审核记录
          const order = data.find((o:any)=>o.id===changePriceId);
          await fetch("/api/audit", { method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId: changePriceId, orderNo: order?.orderNo, customerName: order?.customerName,
              type: "改价", amount: vals.newAmount, payment: vals.payment, deposit: vals.deposit||0, reason: vals.reason||"申请改价" }),
          });
          message.success("改价申请已提交，等待审核"); setChangePriceOpen(false); changePriceForm.resetFields();
        }}>
          <Form.Item name="newAmount" label="新金额" rules={[{ required: true }]}>
            <InputNumber style={{ width: "100%" }} min={0} placeholder="¥" />
          </Form.Item>
          <Form.Item name="payment" label="付款方式" initialValue="全款">
            <Select options={[{ label: "全款", value: "全款" }, { label: "订金", value: "订金" }]} />
          </Form.Item>
          <Form.Item name="deposit" label="订金金额" initialValue={0}>
            <InputNumber style={{ width: "100%" }} min={0} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 物流追踪弹窗 */}
      <Modal title="快递追踪" open={trackOpen} onCancel={()=>setTrackOpen(false)} footer={null} width={600}>
        {trackLoading ? <div className="text-center py-8 text-gray-400">查询中...</div> :
         !trackData ? <div className="text-center py-8 text-gray-400">暂无数据</div> :
         trackData.status==="200" ? (
          <div className="text-sm">
            <div className="mb-2"><span className="text-gray-400">快递: </span>{trackData.com||trackData.nu}</div>
            <div className="border-l-2 border-blue-400 pl-4">
              {(trackData.data||[]).map((t:any,i:number)=>(<div key={i} className={`py-2 ${i===0?"text-blue-600 font-bold":"text-gray-500"}`}>
                <div>{t.context}</div>
                <div className="text-xs mt-1">{t.time||t.ftime}</div>
              </div>))}
            </div>
          </div>
        ) : <div className="text-center py-8 text-gray-400">{(trackData||{}).message||"查询失败"}</div>}
      </Modal>

      {/* 新增订单弹窗 */}
      <Modal title="新增订单" open={createOpen} onCancel={() => setCreateOpen(false)} onOk={() => createForm.submit()} width={640} okText="创建订单">
        <Form form={createForm} layout="vertical" onFinish={handleCreateOrder}>
          <div className="grid grid-cols-2 gap-x-4">
            <Form.Item name="customerId" label="客户" rules={[{ required: true }]}>
              <Select showSearch optionFilterProp="label" placeholder="选择客户"
                options={customers.map((c: any) => ({ label: c.name, value: c.id, wechat: c.wechat }))}
                onChange={(_, opt:any) => { if (opt?.wechat) createForm.setFieldValue("wechatId", opt.wechat); }} />
            </Form.Item>
            {isAdmin ? (
              <Form.Item name="salesUserId" label="出单人">
                <Select placeholder="选择销售" options={salesUsers.map((u: any) => ({ label: u.name, value: u.id }))} />
              </Form.Item>
            ) : (
              <div className="ant-form-item"><label className="ant-form-item-label"><span>出单人</span></label><Input disabled value={currentUser?.name || ""} /></div>
            )}
            <Form.Item name="departmentId" label="科室" rules={[{ required: true }]}>
              <Select placeholder="选择科室" options={departments.map((d: any) => ({ label: d.name, value: d.id }))} />
            </Form.Item>
            <Form.Item name="orderType" label="订单类型" initialValue="初诊">
              <Select options={[{ label: "初诊", value: "初诊" }, { label: "复诊", value: "复诊" }]} />
            </Form.Item>
            <Form.Item name="amount" label="订单金额" rules={[{ required: true }]}>
              <InputNumber min={0} style={{ width: "100%" }} placeholder="¥" />
            </Form.Item>
            <Form.Item name="payment" label="付款方式" initialValue="全款">
              <Select options={[{ label: "全款", value: "全款" }, { label: "订金", value: "订金" }]} />
            </Form.Item>
            <Form.Item name="deposit" label="订金金额" initialValue={0}>
              <InputNumber min={0} style={{ width: "100%" }} />
            </Form.Item>
            <Form.Item name="courier" label="快递公司">
              <Select placeholder="选择快递" options={[{ label: "顺丰", value: "顺丰" }, { label: "京东", value: "京东" }, { label: "中通", value: "中通" }]} />
            </Form.Item>
            <Form.Item name="wechatId" label="所属微信号"><Select placeholder="选择微信号" showSearch options={wechatList.filter((w:any)=>isAdmin||w.user_name===currentUser?.name).map((w:any)=>({label:w.wechat_id,value:w.wechat_id}))}/></Form.Item>
            <Form.Item name="channel" label="推广渠道" initialValue="">
              <Input placeholder="如：微信推广" />
            </Form.Item>
            <Form.Item name="doctorName" label="开方医生">
              <Input placeholder="医生姓名" />
            </Form.Item>
            <Form.Item name="prescription" label="处方">
              <Input placeholder="如：30天水丸" />
            </Form.Item>
          </div>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={2} placeholder="订单备注" />
          </Form.Item>
          <Form.Item name="screenshot" label="收款截图" valuePropName="fileList" getValueFromEvent={(e: any) => e?.fileList}>
            <Upload
              action="/api/upload"
              listType="picture-card"
              maxCount={1}
              accept="image/*"
              onChange={(info) => {
                if (info.file.status === "done") {
                  message.success("截图上传成功");
                } else if (info.file.status === "error") {
                  message.error("上传失败");
                }
              }}
            >
              <div><UploadOutlined className="text-xl" /><div className="text-xs mt-1">上传截图</div></div>
            </Upload>
          </Form.Item>
          <Form.Item name="orderNo" label="订单号" extra="留空则自动生成">
            <Input placeholder="自动生成" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
