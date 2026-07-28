"use client";
import { useEffect, useState } from "react";
import { Table, Card, Button, Space, Typography, Tag, Modal, Form, Input, Select, App, Popconfirm } from "antd";
import { PlusOutlined, ReloadOutlined, EditOutlined, DeleteOutlined, SearchOutlined } from "@ant-design/icons";
const { Title } = Typography;

export default function WechatManagePage() {
  const { message } = App.useApp();
  const [data, setData] = useState<any[]>([]); const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false); const [editOpen, setEditOpen] = useState(false);
  const [editRec, setEditRec] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]); const [promos, setPromos] = useState<any[]>([]);
  const [form] = Form.useForm(); const [editForm] = Form.useForm();
  const [search, setSearch] = useState("");

  const fetchData = () => { setLoading(true); fetch("/api/wechat").then(r=>r.json()).then(setData).finally(()=>setLoading(false)); };
  const filtered = search ? data.filter((r:any)=>r.wechat_id?.includes(search)||r.user_name?.includes(search)||r.promo_name?.includes(search)) : data;
  useEffect(()=>{fetchData(); fetch("/api/users?all=1").then(r=>r.json()).then(d=>{setUsers(d);setPromos(d.filter((u:any)=>u.role==='promotion'));});},[]);

  const handleAdd = async (v:any) => {
    await fetch("/api/wechat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(v)});
    message.success("已添加"); setModalOpen(false); form.resetFields(); fetchData();
  };

  const handleEdit = (r:any) => { setEditRec(r); editForm.setFieldsValue({
    userId: r.user_id, wechatId: r.wechat_id, wxType: r.wx_type, promotionUserId: r.promotion_user_id
  }); setEditOpen(true); };
  const handleEditSave = async (v:any) => {
    await fetch("/api/wechat",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({...v,id:editRec.id})});
    message.success("已更新"); setEditOpen(false); fetchData();
  };

  const handleDelete = async (id:string) => {
    await fetch(`/api/wechat?id=${id}`,{method:"DELETE"}); message.success("已删除"); fetchData();
  };
  const toggleStatus = async (r:any) => {
    const newStatus = r.status==="active"?"inactive":"active";
    await fetch("/api/wechat",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:r.id,status:newStatus})});
    message.success(newStatus==="active"?"已启用":"已停用"); fetchData();
  };

  const columns = [
    { title: "微信号", dataIndex:"wechat_id", width:160 },
    { title: "类型", dataIndex:"wx_type", width:80, render:(v:string)=><Tag color={v==="enterprise"?"purple":"blue"}>{v==="enterprise"?"企业微信":"普通微信"}</Tag> },
    { title: "所属推广", dataIndex:"promo_name", width:70, render:(v:string)=>v?<Tag color="purple">{v}</Tag>:"-" },
    { title: "所属销售", dataIndex:"user_name", width:90 },
    { title: "状态", key:"status", width:100, render:(_:any,r:any)=>(r.status==="active"
      ?<Tag color="green" className="cursor-pointer" onClick={()=>toggleStatus(r)}>在用</Tag>
      :<Tag color="default" className="cursor-pointer" onClick={()=>toggleStatus(r)}>停用</Tag>) },
    { title: "创建时间", dataIndex:"created_at", width:160 },
    { title: "操作", width:120, render:(_:any,r:any)=>(<Space>
      <Button size="small" icon={<EditOutlined/>} onClick={()=>handleEdit(r)}>编辑</Button>
      <Popconfirm title="确定删除？" onConfirm={()=>handleDelete(r.id)}><Button size="small" danger icon={<DeleteOutlined/>}/></Popconfirm>
    </Space>)},
  ];

  const formItems = (<>
    <Form.Item name="userId" label="所属销售" rules={[{required:true}]}><Select options={users.map((u:any)=>({label:u.name,value:u.id}))} placeholder="选择销售"/></Form.Item>
    <Form.Item name="wechatId" label="微信号" rules={[{required:true}]}><Input placeholder="微信号/ID"/></Form.Item>
    <Form.Item name="wxType" label="微信类型" initialValue="personal"><Select options={[{label:"普通微信(个人)",value:"personal"},{label:"企业微信(推广)",value:"enterprise"}]}/></Form.Item>
    <Form.Item name="promotionUserId" label="所属推广"><Select placeholder="选择推广" allowClear options={promos.map((u:any)=>({label:u.name,value:u.id}))}/></Form.Item>
  </>);

  return (<div>
    <div className="flex justify-between items-center mb-4"><Title level={4} className="!mb-0">微信号管理</Title><Space><Button type="primary" icon={<PlusOutlined/>} onClick={()=>setModalOpen(true)}>添加微信</Button><Button icon={<ReloadOutlined/>} onClick={fetchData}>刷新</Button></Space></div>
    <Card className="mb-3" size="small"><Input placeholder="搜索微信号/所属人/推广" prefix={<SearchOutlined/>} value={search} onChange={e=>setSearch(e.target.value)} allowClear style={{width:300}}/></Card>
    <Card><Table columns={columns} dataSource={filtered} rowKey="id" loading={loading} pagination={false}/></Card>

    <Modal title="添加微信号" open={modalOpen} onCancel={()=>setModalOpen(false)} onOk={()=>form.submit()}>
      <Form form={form} layout="vertical" onFinish={handleAdd}>{formItems}</Form>
    </Modal>

    <Modal title="编辑微信号" open={editOpen} onCancel={()=>setEditOpen(false)} onOk={()=>editForm.submit()}>
      <Form form={editForm} layout="vertical" onFinish={handleEditSave}>{formItems}</Form>
    </Modal>
  </div>);
}
