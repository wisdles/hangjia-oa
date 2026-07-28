"use client";
import { useEffect, useState } from "react";
import { Table, Card, Button, Space, Typography, Modal, Form, Input, Select, Tag, App, Popconfirm } from "antd";
import { PlusOutlined, ReloadOutlined, EditOutlined, DeleteOutlined } from "@ant-design/icons";
const { Title } = Typography;

export default function UsersPage() {
  const { message } = App.useApp();
  const [data, setData] = useState<any[]>([]); const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false); const [editOpen, setEditOpen] = useState(false);
  const [editRec, setEditRec] = useState<any>(null);
  const [form] = Form.useForm(); const [editForm] = Form.useForm();

  const fetchData = () => { setLoading(true); fetch("/api/users?all=1").then(r=>r.json()).then(setData).finally(()=>setLoading(false)); };
  useEffect(()=>{fetchData();},[]);

  const handleCreate = async (v:any) => {
    const r = await fetch("/api/users",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(v)});
    if(r.ok){message.success("已创建");setModalOpen(false);form.resetFields();fetchData();}else{message.error("创建失败");}
  };
  const handleEdit = (r:any) => { setEditRec(r); editForm.setFieldsValue({name:r.name,username:r.username,role:r.role,phone:r.phone,status:r.status}); setEditOpen(true); };
  const handleEditSave = async (v:any) => {
    await fetch("/api/users",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:editRec.id,...v})});
    message.success("已更新"); setEditOpen(false); fetchData();
  };
  const handleDelete = async (id:string) => {
    await fetch(`/api/users?id=${id}`,{method:"DELETE"}); message.success("已删除"); fetchData();
  };
  const toggleStatus = async (r:any) => {
    const newStatus = r.status==="active"?"inactive":"active";
    await fetch("/api/users",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:r.id,status:newStatus})});
    message.success(newStatus==="active"?"已启用":"已停用"); fetchData();
  };

  const columns = [
    { title:"姓名",dataIndex:"name",width:100 },
    { title:"用户名",dataIndex:"username",width:120 },
    { title:"角色",dataIndex:"role",width:80,render:(v:string)=><Tag color={v==="admin"?"red":v==="promotion"?"purple":"blue"}>{v==="admin"?"管理员":v==="promotion"?"推广":"销售"}</Tag> },
    { title:"手机号",dataIndex:"phone",width:120,render:(v:string)=>v||"-" },
    { title:"状态",key:"st",width:100,render:(_:any,r:any)=>(
      r.username==="admin"?<Tag color="green">正常</Tag>:
      r.status==="active"
        ?<Tag color="green" className="cursor-pointer" onClick={()=>toggleStatus(r)}>正常</Tag>
        :<Tag color="default" className="cursor-pointer" onClick={()=>toggleStatus(r)}>停用</Tag>
    )},
    { title:"创建时间",dataIndex:"created_at",width:160 },
    { title:"操作",width:120,render:(_:any,r:any)=>r.username==="admin"?null:(
      <Space>
        <Button size="small" icon={<EditOutlined/>} onClick={()=>handleEdit(r)}>编辑</Button>
        <Popconfirm title="确定删除？" onConfirm={()=>handleDelete(r.id)}><Button size="small" danger icon={<DeleteOutlined/>}/></Popconfirm>
      </Space>
    )},
  ];

  return (<div>
    <div className="flex justify-between items-center mb-4"><Title level={4} className="!mb-0">用户管理</Title><Space><Button type="primary" icon={<PlusOutlined/>} onClick={()=>setModalOpen(true)}>添加账号</Button><Button icon={<ReloadOutlined/>} onClick={fetchData}>刷新</Button></Space></div>
    <Card><Table columns={columns} dataSource={data} rowKey="id" loading={loading} pagination={false}/></Card>

    <Modal title="添加账号" open={modalOpen} onCancel={()=>setModalOpen(false)} onOk={()=>form.submit()} okText="创建">
      <Form form={form} layout="vertical" onFinish={handleCreate}>
        <Form.Item name="name" label="姓名" rules={[{required:true}]}><Input placeholder="真实姓名"/></Form.Item>
        <Form.Item name="username" label="用户名" rules={[{required:true}]}><Input placeholder="登录用户名"/></Form.Item>
        <Form.Item name="password" label="密码" rules={[{required:true,min:6}]}><Input.Password placeholder="初始密码"/></Form.Item>
        <Form.Item name="role" label="角色" initialValue="sales"><Select options={[{label:"销售",value:"sales"},{label:"推广",value:"promotion"},{label:"管理员",value:"admin"}]}/></Form.Item>
        <Form.Item name="phone" label="手机号"><Input placeholder="选填"/></Form.Item>
      </Form>
    </Modal>

    <Modal title="编辑账号" open={editOpen} onCancel={()=>setEditOpen(false)} onOk={()=>editForm.submit()} okText="保存" width={400}>
      <Form form={editForm} layout="vertical" onFinish={handleEditSave}>
        <Form.Item name="name" label="姓名" rules={[{required:true}]}><Input/></Form.Item>
        <Form.Item name="username" label="用户名" rules={[{required:true}]}><Input/></Form.Item>
        <Form.Item name="role" label="角色"><Select options={[{label:"销售",value:"sales"},{label:"推广",value:"promotion"},{label:"管理员",value:"admin"}]}/></Form.Item>
        <Form.Item name="phone" label="手机号"><Input/></Form.Item>
        <Form.Item name="password" label="新密码"><Input.Password placeholder="留空不修改"/></Form.Item>
        <Form.Item name="status" label="状态"><Select options={[{label:"正常",value:"active"},{label:"停用",value:"inactive"}]}/></Form.Item>
      </Form>
    </Modal>
  </div>);
}
