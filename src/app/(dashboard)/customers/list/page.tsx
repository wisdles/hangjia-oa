"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Table, Card, Input, Button, Space, Typography, Modal, Form, Select, App, Popconfirm, Row, Col, Tag, DatePicker } from "antd";
import { SearchOutlined, ReloadOutlined, PlusOutlined, EditOutlined, FileAddOutlined, EyeOutlined, DeleteOutlined } from "@ant-design/icons";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
const { Title, Text } = Typography;

export default function CustomersPage() {
  const { message } = App.useApp();
  const { data: session } = useSession(); const currentUser = session?.user as any; const isAdmin = currentUser?.role === "admin";
  const router = useRouter();
  const [data, setData] = useState<any[]>([]); const [total, setTotal] = useState(0); const [loading, setLoading] = useState(false); const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState(""); const [modalOpen, setModalOpen] = useState(false); const [editModalOpen, setEditModalOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<any>(null); const [users, setUsers] = useState<any[]>([]); const [form] = Form.useForm(); const [editForm] = Form.useForm();
  const [caseOpen, setCaseOpen] = useState(false); const [caseCustomer, setCaseCustomer] = useState<any>(null); const [caseForm] = Form.useForm();
  const [recOpen, setRecOpen] = useState(false); const [recCustomer, setRecCustomer] = useState<any>(null); const [recData, setRecData] = useState<any[]>([]);
  const [wechatList, setWechatList] = useState<any[]>([]);

  const fetchData = () => { setLoading(true); const p = new URLSearchParams({ page:String(page), pageSize:"15" });
    if (keyword) p.set("keyword", keyword); fetch(`/api/customers?${p}`).then(r=>r.json()).then(r=>{setData(r.data); setTotal(r.total);}).finally(()=>setLoading(false)); };
  useEffect(()=>{fetchData(); fetch("/api/users").then(r=>r.json()).then(setUsers); fetch("/api/wechat").then(r=>r.json()).then((d:any[])=>setWechatList(d.filter(w=>w.status!=="inactive")));},[page]);

  const handleAdd = async (v:any) => { const r = await fetch("/api/customers",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(v)});
    if(r.ok){message.success("已添加");setModalOpen(false);form.resetFields();fetchData();} };
  const handleEdit = (r:any) => { setEditRecord(r); editForm.setFieldsValue({...r, birthday: r.birthday?dayjs(r.birthday):null}); setEditModalOpen(true); };
  const handleEditSave = async (v:any) => { const r = await fetch("/api/customers",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:editRecord.id,...v})});
    if(r.ok){message.success("已更新");setEditModalOpen(false);fetchData();} };
  const handleDelete = async (id:string) => { await fetch(`/api/customers?id=${id}`,{method:"DELETE"}); message.success("已删除"); fetchData(); };
  const handleCreateCase = async (v:any) => {
    const id = "ord" + Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
      orderNo:"MY-CASE-"+Date.now().toString(36).toUpperCase(), customerId:caseCustomer.id,
      salesUserId: v.salesUserId||currentUser?.id, orderType:"复购", amount:0, payment:"全款",
      prescription:v.prescription, doctorName:v.doctorName, remark:v.remark, departmentId:""
    })});
    message.success("病例已创建"); setCaseOpen(false); caseForm.resetFields();
  };

  const columns = [
    { title: "客户姓名", dataIndex: "name", width: 110 }, { title: "性别", key:"g", width: 50, render: (_:any,r:any)=>r.gender||"-" },
    { title: "手机号", dataIndex: "phone", width: 120 },
    { title: "年龄", key:"a", width: 50, render: (_:any,r:any)=>r.age||"-" },
    { title: "微信号", dataIndex:"wechat", width:100, render:(v:string)=>v||"-" },
    { title: "销售", dataIndex: "salesName", width: 80 },
    { title: "等级", key:"lv", width: 70, render: (_:any,r:any)=>r.level?<Tag>{r.level}</Tag>:"-" },
    { title: "活跃", key:"act", width: 70, render: (_:any,r:any)=>r.activeStatus?<Tag color={r.activeStatus==="活跃"?"green":"default"}>{r.activeStatus}</Tag>:"-" },
    { title: "添加时间", dataIndex: "createdAt", width: 100, render:(v:string)=>v?.split("T")[0] },
    { title: "操作", width: 260, render: (_:any,r:any)=>(<Space size="small">
      <Button size="small" color="orange" variant="solid" icon={<EditOutlined/>} onClick={()=>handleEdit(r)}>编辑</Button>
      <Button size="small" color="green" variant="solid" icon={<FileAddOutlined/>} onClick={()=>router.push(`/records/emr?customerId=${r.id}&customerName=${r.name}&customerPhone=${r.phone||""}`)}>创建病例</Button>
      <Button size="small" color="cyan" variant="solid" icon={<EyeOutlined/>} onClick={async()=>{
        setRecCustomer(r);
        fetch(`/api/emr?customerId=${r.id}`).then(res=>res.json()).then(d=>{setRecData(Array.isArray(d)?d:[d]);setRecOpen(true);});
      }}>查看病例</Button>
    </Space>)},
  ];

  const formFields = (<>
    <div className="grid grid-cols-2 gap-x-4">
      <Form.Item name="name" label="客户姓名" rules={[{required:true}]}><Input/></Form.Item>
      <Form.Item name="gender" label="性别"><Select placeholder="选择" options={[{label:"男",value:"男"},{label:"女",value:"女"}]}/></Form.Item>
      <Form.Item name="phone" label="手机号"><Input/></Form.Item>
      <Form.Item name="wechat" label="微信号"><Select placeholder="选择微信号" showSearch allowClear options={wechatList.filter((w:any)=>isAdmin||w.user_name===currentUser?.name).map((w:any)=>({label:w.wechat_id,value:w.wechat_id}))}/></Form.Item>
      <Form.Item name="age" label="年龄"><Input type="number"/></Form.Item>
      <Form.Item name="birthday" label="出生日期"><DatePicker style={{width:"100%"}}/></Form.Item>
      <Form.Item name="province" label="省"><Input placeholder="省"/></Form.Item>
      <Form.Item name="city" label="市"><Input placeholder="市"/></Form.Item>
      <Form.Item name="district" label="区/县"><Input placeholder="区/县"/></Form.Item>
      <Form.Item name="address" label="详细地址"><Input.TextArea rows={1}/></Form.Item>
      <Form.Item name="level" label="客户等级"><Select placeholder="选择" options={[{label:"普通",value:"普通"},{label:"VIP",value:"VIP"},{label:"重要",value:"重要"}]}/></Form.Item>
      <Form.Item name="activeStatus" label="活跃状态"><Select placeholder="选择" options={[{label:"活跃",value:"活跃"},{label:"一般",value:"一般"},{label:"沉默",value:"沉默"}]}/></Form.Item>
    </div>
  </>);

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Title level={4} className="!mb-0">客户管理</Title>
        <Space><Button icon={<PlusOutlined/>} type="primary" onClick={()=>setModalOpen(true)}>新增客户</Button><Button icon={<ReloadOutlined/>} onClick={fetchData}>刷新</Button></Space>
      </div>
      <Card className="mb-4" size="small">
        <Row gutter={[8,8]}>
          <Col xs={24} sm={6}><Input placeholder="客户姓名" value={keyword} onChange={e=>setKeyword(e.target.value)} onPressEnter={()=>{setPage(1);fetchData();}}/></Col>
          <Col xs={24} sm={6}><Button type="primary" icon={<SearchOutlined/>} onClick={()=>{setPage(1);fetchData();}}>搜索</Button></Col>
        </Row>
      </Card>
      <Card><Table columns={columns} dataSource={data} rowKey="id" loading={loading} scroll={{x:1100}}
        pagination={{current:page,pageSize:15,total,showTotal:t=>`共 ${t} 条`,onChange:p=>setPage(p)}}/></Card>

      <Modal title="新增客户" open={modalOpen} onCancel={()=>setModalOpen(false)} onOk={()=>form.submit()} width={600}>
        <Form form={form} layout="vertical" onFinish={handleAdd}>
          <Form.Item name="salesUserId" label="所属销售" initialValue={isAdmin?undefined:currentUser?.id}>
            {isAdmin?<Select options={users.map((u:any)=>({label:u.name,value:u.id}))} placeholder="选择销售"/>:<Input disabled value={currentUser?.name}/>}
          </Form.Item>
          {formFields}
        </Form>
      </Modal>

      <Modal title="编辑客户" open={editModalOpen} onCancel={()=>setEditModalOpen(false)}
        footer={[<Popconfirm key="del" title="确定删除此客户？" onConfirm={()=>{handleDelete(editRecord?.id);setEditModalOpen(false);}}><Button danger icon={<DeleteOutlined/>}>删除</Button></Popconfirm>,
          <Button key="cancel" onClick={()=>setEditModalOpen(false)}>取消</Button>,
          <Button key="save" type="primary" onClick={()=>editForm.submit()}>保存</Button>]}
        width={600}>
        <Form form={editForm} layout="vertical" onFinish={handleEditSave}>{formFields}</Form>
      </Modal>

      <Modal title={`病例记录 - ${recCustomer?.name||""}`} open={recOpen} onCancel={()=>setRecOpen(false)} footer={null} width={600}>
        {recData.length===0 ? <div className="text-center py-8 text-gray-400">暂无病例记录</div> :
          recData.map((r,i)=>(<Card key={i} size="small" className="mb-2">
            <div className="grid grid-cols-3 gap-2 text-sm">
              <div><Text type="secondary">方剂类型：</Text>{r.formula_type||"-"}</div>
              <div><Text type="secondary">服用天数：</Text>{r.dosage_days||"-"}天</div>
              <div><Text type="secondary">诊单类型：</Text>{r.visit_type||"-"}</div>
              <div className="col-span-3"><Text type="secondary">主诉：</Text>{r.chief_complaint||"-"}</div>
              <div className="col-span-3"><Text type="secondary">问诊时间：</Text>{r.created_at||"-"}</div>
            </div>
          </Card>))
        }
      </Modal>

      <Modal title={`创建病例 - ${caseCustomer?.name||""}`} open={caseOpen} onCancel={()=>setCaseOpen(false)} onOk={()=>caseForm.submit()} width={500} okText="创建">
        <Form form={caseForm} layout="vertical" onFinish={handleCreateCase}>
          <Form.Item name="prescription" label="处方" rules={[{required:true}]}><Input placeholder="如: 30天水丸"/></Form.Item>
          <Form.Item name="doctorName" label="开方医生"><Input placeholder="如: 于志敏"/></Form.Item>
          <Form.Item name="remark" label="备注"><Input.TextArea rows={3} placeholder="用药说明、患者主诉等"/></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
