"use client";
import { useEffect, useState } from "react";
import { Table, Button, Typography, Modal, Form, Input, Select, Tag, App, Popconfirm, Space, Card } from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined, MinusCircleOutlined } from "@ant-design/icons";
const { Title } = Typography;

function baseName(name:string):string {
  return name.replace(/[一二三四五六七八九十]+$/,"").replace(/[A-Za-z0-9]+$/,"").trim();
}
function sortByPrefixMatch(depts:any[]):any[] {
  return [...depts].sort((a,b)=>{
    const ba=baseName(a.name), bb=baseName(b.name);
    const pa=ba.slice(0,4), pb=bb.slice(0,4);
    if (pa!==pb) return pa.localeCompare(pb,"zh");
    return ba.localeCompare(bb,"zh");
  });
}
const roleTagColor = (role:string) => role==='promotion'?'purple':'blue';

export default function DepartmentsPage() {
  const { message } = App.useApp();
  const [depts, setDepts] = useState<any[]>([]);
  const [wechats, setWechats] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [open, setOpen] = useState(false); const [editOpen, setEditOpen] = useState(false);
  const [editRec, setEditRec] = useState<any>(null);
  const [form] = Form.useForm(); const [editForm] = Form.useForm();

  const fetchData = () => {
    fetch("/api/departments").then(r=>r.json()).then(setDepts).catch(e=>console.error("获取科室失败",e));
    fetch("/api/wechat").then(r=>r.json()).then(d=>setWechats(d.filter((w:any)=>w.status==='active'))).catch(e=>console.error("获取微信失败",e));
    fetch("/api/users?all=1").then(r=>r.json()).then((d:any[])=>setAllUsers(d)).catch(e=>console.error("获取用户失败",e));
  };
  useEffect(()=>{fetchData();},[]);

  const handleAdd = async (v:any) => {
    const userIds = (v.roles||[]).map((r:any)=>r.userId).filter(Boolean);
    const wechatIds = (v.roles||[]).flatMap((r:any)=>r.wechatIds||[]).filter(Boolean);
    const res = await fetch("/api/departments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:v.name, userIds, wechatIds})});
    const data = await res.json();
    if (data.error) { message.error(data.error); return; }
    message.success("已添加"); setOpen(false); form.resetFields(); fetchData();
  };

  const handleEdit = (r:any) => {
    setEditRec(r);
    const entries = (r.users||[]).map((u:any)=>({
      userId: u.id,
      wechatIds: (r.wechats||[]).filter((w:any)=>w.user_id===u.id||w.promotion_user_id===u.id).map((w:any)=>w.id),
    }));
    const matchedWxIds = entries.flatMap((e:any)=>e.wechatIds);
    const orphanWxIds = (r.wechat_ids||[]).filter((id:string)=>!matchedWxIds.includes(id));
    if (orphanWxIds.length>0) entries.push({userId:undefined,wechatIds:orphanWxIds});
    editForm.resetFields();
    editForm.setFieldsValue({name:r.name, roles:entries.length>0?entries:[{}]});
    setEditOpen(true);
  };

  const handleEditSave = async (v:any) => {
    const userIds = (v.roles||[]).map((r:any)=>r.userId).filter(Boolean);
    const wechatIds = (v.roles||[]).flatMap((r:any)=>r.wechatIds||[]).filter(Boolean);
    const res = await fetch("/api/departments",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:editRec.id, name:v.name, userIds, wechatIds})});
    const data = await res.json();
    if (data.error) { message.error(data.error); return; }
    message.success("已更新"); setEditOpen(false); fetchData();
  };

  const handleDelete = async (id:string) => {
    await fetch(`/api/departments?id=${id}`,{method:"DELETE"}); message.success("已删除"); fetchData();
  };

  const sortedDepts = sortByPrefixMatch(depts);
  const userOptions = allUsers.map((u:any)=>({label:`${u.name} (${u.role==='promotion'?'推广':'销售'})`,value:u.id}));
  const allUsedWechatIds = new Set(depts.flatMap((d:any)=>d.wechat_ids||[]));

  // 微信号选项：编辑时保留当前科室自己的，新增时排除所有已用的
  const makeWxOpts = (isEdit:boolean) => wechats.map((w:any)=>({
    label: `${w.wechat_id}${w.user_name ? ` (${w.user_name})` : ''}${w.wx_type==='enterprise'?' [企微]':''}`,
    value: w.id,
    disabled: isEdit ? (allUsedWechatIds.has(w.id) && !(editRec?.wechat_ids||[]).includes(w.id)) : allUsedWechatIds.has(w.id),
  }));

  const roleFormItems = (isEdit:boolean) => (<>
    <Form.Item name="name" label="科室名称" rules={[{required:true}]}>
      <Input placeholder="如: 妇科一"/>
    </Form.Item>
    <Form.List name="roles">
      {(fields, {add,remove})=>(
        <div>
          {fields.map((f)=>(
            <Card key={f.key} size="small" className="mb-2"
              extra={fields.length>1
                ? <Button type="link" danger size="small" icon={<MinusCircleOutlined/>} onClick={()=>remove(f.name)}>删除</Button>
                : null}>
              <Form.Item name={[f.name,'userId']} label="角色" rules={[{required:true,message:'请选择角色'}]}>
                <Select placeholder="选择用户" allowClear options={userOptions}/>
              </Form.Item>
              <Form.Item name={[f.name,'wechatIds']} label="微信号">
                <Select mode="multiple" placeholder="选择微信号" allowClear options={makeWxOpts(isEdit)} filterOption={(input,option)=>((option?.label as string)||'').toLowerCase().includes(input.toLowerCase())}/>
              </Form.Item>
            </Card>
          ))}
          <Button type="dashed" block icon={<PlusOutlined/>} onClick={()=>add({})}>添加新角色</Button>
        </div>
      )}
    </Form.List>
  </>);

  return (<div>
    <div className="flex justify-between items-center mb-4"><Title level={4} className="!mb-0">科室管理</Title><Button type="primary" icon={<PlusOutlined/>} onClick={()=>{form.resetFields();form.setFieldsValue({roles:[{}]});setOpen(true);}}>新增科室</Button></div>

    <Card>
      <Table
        columns={[
          { title:"科室名称",dataIndex:"name",width:140 },
          { title:"角色 / 微信号",key:"rolesWx",render:(_:any,r:any)=>{
            if (!r.users || r.users.length===0) {
              const wxOnly = (r.wechats||[]);
              if (wxOnly.length>0) return wxOnly.map((w:any)=><Tag key={w.id} color={w.wx_type==='enterprise'?'purple':'green'} className="text-xs">{w.wechat_id}</Tag>);
              return <Tag>未分配</Tag>;
            }
            const matchedIds = (r.users||[]).flatMap((u:any)=>(r.wechats||[]).filter((w:any)=>w.user_id===u.id||w.promotion_user_id===u.id).map((w:any)=>w.id));
            const orphan = (r.wechats||[]).filter((w:any)=>!matchedIds.includes(w.id));
            return (<div>
              {r.users.map((u:any)=>{
                const wxList = (r.wechats||[]).filter((w:any)=>w.user_id===u.id||w.promotion_user_id===u.id);
                return (<div key={u.id} className="mb-1">
                  <Tag color={roleTagColor(u.role)}>{u.name}</Tag>
                  {wxList.length>0
                    ? wxList.map((w:any)=><Tag key={w.id} color={w.wx_type==='enterprise'?'purple':'green'} className="text-xs">{w.wechat_id}</Tag>)
                    : <span className="text-gray-400 text-xs">无微信号</span>}
                </div>);
              })}
              {orphan.length>0 && (<div key="orphan" className="mb-1">
                <Tag>其他</Tag>
                {orphan.map((w:any)=><Tag key={w.id} color={w.wx_type==='enterprise'?'purple':'green'} className="text-xs">{w.wechat_id}</Tag>)}
              </div>)}
            </div>);
          }},
          { title:"操作",width:120,render:(_:any,r:any)=>(<Space size="small">
            <Button size="small" type="link" icon={<EditOutlined/>} onClick={()=>handleEdit(r)}>编辑</Button>
            <Popconfirm title="确定删除？" onConfirm={()=>handleDelete(r.id)}><Button size="small" type="link" danger icon={<DeleteOutlined/>}/></Popconfirm>
          </Space>)},
        ]}
        dataSource={sortedDepts} rowKey="id" pagination={false}/>
    </Card>

    <Modal title="新增科室" open={open} onCancel={()=>setOpen(false)} onOk={()=>form.submit()} width={560}>
      <Form form={form} layout="vertical" onFinish={handleAdd}>{roleFormItems(false)}</Form>
    </Modal>
    <Modal title="编辑科室" open={editOpen} onCancel={()=>setEditOpen(false)} onOk={()=>editForm.submit()} width={560}>
      <Form form={editForm} layout="vertical" onFinish={handleEditSave}>{roleFormItems(true)}</Form>
    </Modal>
  </div>);
}
