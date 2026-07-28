"use client";
import { useEffect, useState } from "react";
import { Table, Card, Button, Space, Typography, Tag, App } from "antd";
import { ReloadOutlined, CheckOutlined, CloseOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
const { Title } = Typography;

export default function PriceAuditPage() {
  const { modal, message } = App.useApp();
  const [data, setData] = useState<any[]>([]); const [loading, setLoading] = useState(false);
  const fetchData = () => { setLoading(true); fetch("/api/audit?type=改价").then(r=>r.json()).then(setData).finally(()=>setLoading(false)); };
  useEffect(()=>{fetchData();},[]);

  const handleAudit = async (id:string, action:string) => {
    modal.confirm({
      title: action==="approve"?"通过改价审核？":"驳回改价审核？",
      onOk: async () => {
        await fetch("/api/audit",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,action})});
        message.success(action==="approve"?"已通过":"已驳回"); fetchData();
      }
    });
  };

  const columns = [
    { title:"订单号", key:"order", width:170, render:(_:any,r:any)=><span className="font-mono text-xs">{r.order_no||r.order_id}</span> },
    { title:"客户", dataIndex:"customer_name", width:100 },
    { title:"新金额", dataIndex:"total_amount", width:100, render:(v:number)=><strong>¥{v?.toLocaleString()}</strong> },
    { title:"付款方式", dataIndex:"payment", width:70 },
    { title:"申请人", dataIndex:"submitter", width:80 },
    { title:"原因", dataIndex:"reason", width:150 },
    { title:"状态", dataIndex:"status", width:80, render:(v:string)=><Tag color={v==="已处理"?"green":v==="已驳回"?"red":"orange"}>{v}</Tag> },
    { title:"提交时间", dataIndex:"created_at", width:150, render:(v:string)=>dayjs(v).format("YYYY-MM-DD HH:mm:ss") },
    { title:"操作", width:160, render:(_:any,r:any)=>r.status==="待审核"?(
      <Space>
        <Button size="small" type="primary" icon={<CheckOutlined/>} onClick={()=>handleAudit(r.id,"approve")}>通过</Button>
        <Button size="small" danger icon={<CloseOutlined/>} onClick={()=>handleAudit(r.id,"reject")}>驳回</Button>
      </Space>
    ):<Tag>{r.status==="已处理"?"已通过":"已驳回"}</Tag> },
  ];

  return (<div>
    <div className="flex justify-between items-center mb-4"><Title level={4} className="!mb-0">改价审核</Title><Button icon={<ReloadOutlined/>} onClick={fetchData}>刷新</Button></div>
    <Card><Table columns={columns} dataSource={data} rowKey="id" loading={loading} scroll={{x:1300}} pagination={false}/></Card>
  </div>);
}
