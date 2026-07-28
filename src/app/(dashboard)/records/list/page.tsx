"use client";
import { useEffect, useState } from "react";
import { Table, Card, Button, Typography, Tag, Input, Select, Modal, Descriptions, App } from "antd";
import { SearchOutlined, ReloadOutlined, EyeOutlined, EditOutlined } from "@ant-design/icons";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
const { Title, Text } = Typography;

export default function RecordsListPage() {
  const { message } = App.useApp(); const router = useRouter();
  const [data, setData] = useState<any[]>([]); const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1); const [keyword, setKeyword] = useState("");
  const [detailOpen, setDetailOpen] = useState(false); const [detail, setDetail] = useState<any>(null);

  const fetchData = () => { setLoading(true);
    const p = new URLSearchParams({ page:String(page), pageSize:"15" }); if (keyword) p.set("keyword", keyword);
    fetch(`/api/emr?all=1&${p}`).then(r=>r.json()).then(r=>{setData(r||[]);}).finally(()=>setLoading(false));
  };
  useEffect(()=>{fetchData();},[page]);

  // 导航到EMR编辑页
  const goEmr = (r:any) => router.push(`/records/emr?customerId=${r.customer_id}&customerName=${r.customer_name||""}&customerPhone=${r.phone||""}&id=${r.id}`);

  const columns = [
    { title:"患者姓名", key:"name", width:100, render:(_:any,r:any)=>r.customer_name||"-" },
    { title:"诊单类型", key:"vt", width:80, render:(_:any,r:any)=>r.visit_type||"-" },
    { title:"方剂类型", key:"ft", width:80, render:(_:any,r:any)=>r.formula_type?<Tag color="blue">{r.formula_type}</Tag>:"-" },
    { title:"服用天数", key:"dd", width:70, render:(_:any,r:any)=>r.dosage_days||"-" },
    { title:"主诉", key:"cc", width:200, ellipsis:true, render:(_:any,r:any)=>r.chief_complaint?<span className="text-xs">{r.chief_complaint}</span>:"-" },
    { title:"问诊时间", key:"ct", width:120, render:(_:any,r:any)=>r.created_at?dayjs(r.created_at).format("YYYY-MM-DD"):"-" },
    { title:"操作", width:160, render:(_:any,r:any)=>(<>
      <Button size="small" type="primary" ghost icon={<EyeOutlined/>} onClick={()=>{setDetail(r);setDetailOpen(true);}}>详情</Button>
      <Button size="small" color="orange" variant="solid" icon={<EditOutlined/>} className="ml-1" onClick={()=>goEmr(r)}>编辑</Button>
    </>)},
  ];

  return (<div>
    <Title level={4} className="!mb-4">病例列表</Title>
    <Card className="mb-4" size="small"><Input placeholder="搜索患者" prefix={<SearchOutlined/>} value={keyword} onChange={e=>setKeyword(e.target.value)} onPressEnter={()=>{setPage(1);fetchData();}} style={{width:200}}/>
      <Button type="primary" icon={<SearchOutlined/>} className="ml-2" onClick={()=>{setPage(1);fetchData();}}>搜索</Button>
      <Button icon={<ReloadOutlined/>} className="ml-2" onClick={fetchData}>刷新</Button>
    </Card>
    <Card><Table columns={columns} dataSource={data} rowKey="id" loading={loading} scroll={{x:800}}
      pagination={{current:page,pageSize:15,showTotal:t=>`共 ${t} 条`,onChange:p=>setPage(p)}}/></Card>

    <Modal title="病例详情" open={detailOpen} onCancel={()=>setDetailOpen(false)} footer={null} width={700}>
      {detail&&<Descriptions column={2} size="small" bordered>
        <Descriptions.Item label="患者姓名">{detail.customer_name||"-"}</Descriptions.Item>
        <Descriptions.Item label="性别">{detail.gender||"-"}</Descriptions.Item>
        <Descriptions.Item label="年龄">{detail.age||"-"}</Descriptions.Item>
        <Descriptions.Item label="电话">{detail.phone||"-"}</Descriptions.Item>
        <Descriptions.Item label="诊单类型">{detail.visit_type||"-"}</Descriptions.Item>
        <Descriptions.Item label="方剂类型">{detail.formula_type||"-"}</Descriptions.Item>
        <Descriptions.Item label="服用天数">{detail.dosage_days||"-"}</Descriptions.Item>
        <Descriptions.Item label="主诉" span={2}>{detail.chief_complaint||"-"}</Descriptions.Item>
        <Descriptions.Item label="问诊时间" span={2}>{detail.created_at||"-"}</Descriptions.Item>
      </Descriptions>}
    </Modal>
  </div>);
}
