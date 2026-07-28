"use client";
import { useEffect, useState } from "react";
import { Table, Card, Button, Space, Typography, Tag, App } from "antd";
import { ReloadOutlined, CheckOutlined, CloseOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
const { Title } = Typography;

export default function CancelAuditPage() {
  const { modal, message } = App.useApp();
  const [data, setData] = useState<any[]>([]); const [loading, setLoading] = useState(false);
  const fetchData = () => { setLoading(true); fetch("/api/orders?page=1&pageSize=50").then(r=>r.json()).then(r=>{
    setData(r.data?.filter((o:any)=>o.remark?.includes("取消")||false)||[]);
  }).finally(()=>setLoading(false)); };
  useEffect(()=>{fetchData();},[]);

  const handleAudit = async (id:string, action:string) => {
    modal.confirm({
      title: action==="approve"?"同意取消？":"拒绝取消？",
      onOk: async () => {
        await fetch(`/api/orders/${id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,action:"reject"})});
        message.success(action==="approve"?"已同意取消":"已拒绝取消"); fetchData();
      }
    });
  };

  const columns = [
    { title: "订单号", dataIndex:"orderNo", width:170, render:(v:string)=><span className="font-mono text-xs">{v}</span> },
    { title: "客户", dataIndex:"customerName", width:100 },
    { title: "出单人", dataIndex:"salesName", width:80 },
    { title: "金额", dataIndex:"amount", width:100, render:(v:number)=><span className="font-bold">¥{v.toLocaleString()}</span> },
    { title: "付款方式", dataIndex:"payment", width:70 },
    { title: "状态", dataIndex:"status", width:80, render:(v:string)=><Tag color="orange">申请取消中</Tag> },
    { title: "备注", dataIndex:"remark", width:200, ellipsis:true },
    { title: "申请时间", dataIndex:"createdAt", width:150, render:(v:string)=>dayjs(v).format("YYYY-MM-DD HH:mm:ss") },
    { title: "操作", width:160, render:(_:any,r:any)=>(<Space>
      <Button size="small" type="primary" icon={<CheckOutlined/>} onClick={()=>handleAudit(r.id,"approve")}>同意</Button>
      <Button size="small" danger icon={<CloseOutlined/>} onClick={()=>handleAudit(r.id,"reject")}>拒绝</Button>
    </Space>)},
  ];

  return (<div>
    <div className="flex justify-between items-center mb-4"><Title level={4} className="!mb-0">取消审核</Title><Button icon={<ReloadOutlined/>} onClick={fetchData}>刷新</Button></div>
    <Card><Table columns={columns} dataSource={data} rowKey="id" loading={loading} scroll={{x:1200}} pagination={false}/></Card>
  </div>);
}
