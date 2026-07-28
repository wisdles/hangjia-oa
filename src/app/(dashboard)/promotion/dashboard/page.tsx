"use client";
import { useEffect, useState } from "react";
import { Card, Typography, Button, Space, Table, Tag, App, Row, Col, Statistic, Modal, Form, InputNumber, DatePicker, Popconfirm, Select } from "antd";
import { ReloadOutlined, DollarOutlined, UserAddOutlined, RiseOutlined, ShoppingCartOutlined, PlusOutlined, EditOutlined, DeleteOutlined } from "@ant-design/icons";
import { useSession } from "next-auth/react";
import { currentMonthRange } from "@/lib/date-range";
import dayjs from "dayjs";
const { Title, Text } = Typography;

export default function PromotionDashboard() {
  const { message } = App.useApp(); const { data: session } = useSession();
  const [daily, setDaily] = useState<any[]>([]); const [loading, setLoading] = useState(false);
  const [conversion, setConversion] = useState<any>(null);
  const [addOpen, setAddOpen] = useState(false); const [editRec, setEditRec] = useState<any>(null);
  const [dateRange, setDateRange] = useState(currentMonthRange());
  const [depts, setDepts] = useState<string[]>([]);
  const [deptWechats, setDeptWechats] = useState<any[]>([]);
  const [actualFollows, setActualFollows] = useState<Record<string,number>>({});
  const [form] = Form.useForm(); const [editForm] = Form.useForm();
  const [monthStart, monthEnd] = dateRange;

  const fetchData = () => { setLoading(true);
    fetch("/api/promotion/daily?type=daily").then(r=>r.json()).then(d=>setDaily((d||[]).filter((r:any)=>r.date>=monthStart&&r.date<=monthEnd).sort((a:any,b:any)=>a.date>b.date?1:-1)));
    fetch("/api/promotion/daily?type=conversion").then(r=>r.json()).then(setConversion); setLoading(false);
  };
  useEffect(()=>{fetchData();},[monthStart]);
  useEffect(()=>{
    const u = session?.user as any;
    if (!u) return;
    fetch("/api/departments").then(r=>r.json()).then((d:any[])=>setDepts(d.filter(x=>x.promotion_name===u.name).map(x=>x.name)));
    fetch("/api/wechat").then(r=>r.json()).then((d:any[])=>setDeptWechats(d.filter((w:any)=>w.status!=="inactive" && w.wx_type==="enterprise" && w.promotion_user_id===u.id)));
  },[session]);

  const handleAdd = async (v:any) => {
    const dt = v.date?.format?.("YYYY-MM-DD")||new Date().toISOString().split("T")[0];
    const wxF = v.wxFollows || {};
    const totalFlw = Object.values(wxF).reduce((s:number,f:any)=>s+(Number(f)||0), 0);

    // 校验：对比销售实际加粉数
    const mismatches: string[] = [];
    for (const [wx, count] of Object.entries(wxF)) {
      const actual = actualFollows[wx] || 0;
      if (Number(count) !== actual) {
        mismatches.push(`${wx}: 推广填${count}人，实际加客户${actual}人`);
      }
    }
    if (mismatches.length > 0) {
      message.warning(`数量不一致：${mismatches.map(m=>m).join("；")}`);
    }

    // 信息流
    await fetch("/api/promotion/daily",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({type:"daily",data:[{date:dt,impressions:v.impressions||0,clicks:v.clicks||0,spend:v.spend||0,followers:totalFlw,departmentName:v.departmentName||""}]})});
    // 各微信加粉
    const fd = Object.entries(wxF).filter(([_,f]:any)=>Number(f)>0).map(([wx,f]:any)=>({date:dt,wechatId:wx,followers:Number(f)}));
    if (fd.length>0) await fetch("/api/promotion/daily",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"follows",data:fd})});
    message.success("已添加"); setAddOpen(false); form.resetFields(); fetchData();
  };

  const handleEdit = (r:any) => { setEditRec(r); editForm.setFieldsValue({...r, date:r.date?dayjs(r.date):null}); setAddOpen(false); };
  const handleDelete = async (id:string) => {
    await fetch(`/api/promotion/daily?id=${id}&type=daily`,{method:"DELETE"}); message.success("已删除"); fetchData();
  };

  const sums = daily.reduce((a:any,b:any)=>({spend:a.spend+(b.spend||0),flw:a.flw+(b.followers||0),imp:a.imp+(b.impressions||0),clk:a.clk+(b.clicks||0)}),{spend:0,flw:0,imp:0,clk:0});

  const dailyCols=[
    { title:"日期",dataIndex:"date",width:110 },
    { title:"消费",dataIndex:"spend",width:90,render:(v:number)=>`¥${(v||0).toLocaleString()}` },
    { title:"加粉",dataIndex:"followers",width:70 },
    { title:"成本",key:"cost",width:80,render:(_:any,r:any)=>r.followers>0?`¥${(r.spend/r.followers).toFixed(2)}`:"¥0.00" },
    { title:"展现",dataIndex:"impressions",width:90,render:(v:number)=>v?.toLocaleString() },
    { title:"点击",dataIndex:"clicks",width:70 },
    { title:"点击率",key:"ctr",width:80,render:(_:any,r:any)=>r.impressions>0?(r.clicks/r.impressions*100).toFixed(2)+"%":"0.00%" },
    { title:"科室",dataIndex:"department_name",width:100 },
    { title:"操作",width:100,render:(_:any,r:any)=>(<Space size="small">
      <Button size="small" icon={<EditOutlined/>} onClick={()=>handleEdit(r)}/>
      <Popconfirm title="删除？" onConfirm={()=>handleDelete(r.id)}><Button size="small" danger icon={<DeleteOutlined/>}/></Popconfirm>
    </Space>)},
  ];

  return (<div>
    <Title level={4} className="!mb-4">推广工作台 — {session?.user?.name}</Title>
    <Row gutter={[12,12]} className="mb-4">
      <Col xs={12} sm={4}><Card size="small"><Statistic title="总消费" value={sums.spend} prefix={<DollarOutlined className="text-red-500"/>} suffix="元" precision={0}/></Card></Col>
      <Col xs={12} sm={4}><Card size="small"><Statistic title="总加粉" value={sums.flw} prefix={<UserAddOutlined className="text-blue-500"/>} suffix="人"/></Card></Col>
      <Col xs={12} sm={4}><Card size="small"><Statistic title="总展现" value={sums.imp} prefix={<RiseOutlined className="text-green-500"/>}/></Card></Col>
      <Col xs={12} sm={4}><Card size="small"><Statistic title="加粉成本" value={sums.flw>0?(sums.spend/sums.flw).toFixed(2):"0"} suffix="元/人"/></Card></Col>
      <Col xs={12} sm={4}><Card size="small"><Statistic title="转化订单" value={conversion?.orderCount||0} prefix={<ShoppingCartOutlined className="text-purple-500"/>} suffix="单"/></Card></Col>
      <Col xs={12} sm={4}><Card size="small"><Statistic title="转化金额" value={conversion?.orderAmount||0} prefix={<DollarOutlined className="text-green-500"/>} suffix="元"/></Card></Col>
    </Row>
    {conversion?.deptNames?.length>0&&<Card size="small" className="mb-4"><Text type="secondary">负责科室：</Text><Space wrap>{conversion.deptNames.map((d:string)=><Tag key={d} color="blue">{d}</Tag>)}</Space></Card>}
    <Card size="small" className="mb-3"><Space>
      <DatePicker.RangePicker style={{width:260}} value={[dayjs(monthStart),dayjs(monthEnd)]} onChange={d=>{if(d?.[0]&&d?.[1])setDateRange([d[0].format("YYYY-MM-DD"),d[1].format("YYYY-MM-DD")]);else setDateRange(currentMonthRange());}}/>
      <Text type="secondary">{monthStart} ~ {monthEnd}</Text>
    </Space></Card>
    <Card title={<Button type="primary" icon={<PlusOutlined/>} onClick={async ()=>{
      // 获取实际加粉数
      const r = await fetch("/api/promotion/daily?type=actual");
      const d = await r.json();
      setActualFollows(d||{});
      setAddOpen(true);
    }}>添加当日数据</Button>} extra={<Button icon={<ReloadOutlined/>} onClick={fetchData}>刷新</Button>} size="small">
      <Table columns={dailyCols} dataSource={daily} rowKey="id" loading={loading} scroll={{x:900}} pagination={false}/>
    </Card>

    <Modal title="添加当日数据" open={addOpen} onCancel={()=>setAddOpen(false)} onOk={()=>form.submit()} okText="添加" width={500}>
      <Form form={form} layout="vertical" onFinish={handleAdd}>
        <Form.Item name="date" label="日期" rules={[{required:true}]}><DatePicker style={{width:"100%"}}/></Form.Item>
        <div className="grid grid-cols-2 gap-x-4">
          <Form.Item name="spend" label="消费(元)"><InputNumber style={{width:"100%"}} min={0}/></Form.Item>
          <Form.Item name="impressions" label="展现(次)"><InputNumber style={{width:"100%"}} min={0}/></Form.Item>
          <Form.Item name="clicks" label="点击(次)"><InputNumber style={{width:"100%"}} min={0}/></Form.Item>
          <Form.Item name="departmentName" label="科室"><Select allowClear placeholder="选择科室" options={depts.map((n:string)=>({label:n,value:n}))}/></Form.Item>
        </div>
        <div className="border-t pt-3 mt-2"><Text strong>企业微信加粉数</Text>
          {deptWechats.filter((w:any)=>w.wx_type==="enterprise").map((w:any)=>(
            <Form.Item key={w.wechat_id} name={["wxFollows", w.wechat_id]} label={w.wechat_id} initialValue={0}>
              <InputNumber style={{width:"100%"}} min={0} placeholder="加粉人数"/>
            </Form.Item>
          ))}
        </div>
      </Form>
    </Modal>
  </div>);
}
