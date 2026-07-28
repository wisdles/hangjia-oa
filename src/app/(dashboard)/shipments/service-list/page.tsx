"use client";
import { useEffect, useState } from "react";
import { Table, Card, Button, Typography, Tag, Space, Modal, Descriptions } from "antd";
import { ReloadOutlined, EyeOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
const { Title } = Typography;

export default function ServiceListPage() {
  const [data, setData] = useState<any[]>([]); const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1); const [detailOpen, setDetailOpen] = useState(false); const [detail, setDetail] = useState<any>(null);

  const fetchData = () => { setLoading(true);
    fetch(`/api/shipments/service?page=${page}`).then(r=>r.json()).then(r=>{setData(r.data||[]);}).finally(()=>setLoading(false));
  };
  useEffect(()=>{fetchData();},[page]);

  const columns = [
    { title: "ID", key:"idx", width:60, render:(_:any,__:any,i:number)=>i+1 },
    { title: "发货单号", dataIndex:"shipmentNo", width:200, render:(v:string)=><span className="font-mono text-xs">{v}</span> },
    { title: "订单号", dataIndex:"orderNo", width:170 },
    { title: "客户", dataIndex:"receiverName", width:100 },
    { title: "备注", dataIndex:"operatorRemark", width:150, ellipsis:true },
    { title: "保价", key:"insured", width:60, render:(_:any,r:any)=>r.isInsured?<Tag color="orange">是</Tag>:"否" },
    { title: "状态", dataIndex:"status", width:80, render:(v:string)=><Tag color="green">{v||"已发货"}</Tag> },
    { title: "发货时间", dataIndex:"shippedAt", width:150 },
    { title: "申请时间", dataIndex:"createdAt", width:150 },
    { title: "操作", width:80, render:(_:any,r:any)=><Button size="small" icon={<EyeOutlined/>} onClick={()=>{setDetail(r);setDetailOpen(true);}}>查看</Button> },
  ];

  return (<div>
    <div className="flex justify-between items-center mb-4"><Title level={4} className="!mb-0">服务单列表</Title><Button icon={<ReloadOutlined/>} onClick={fetchData}>刷新</Button></div>
    <Card><Table columns={columns} dataSource={data} rowKey="id" loading={loading} scroll={{x:1300}}
      pagination={{current:page,pageSize:15,showTotal:t=>`共 ${t} 条`,onChange:p=>setPage(p)}}/></Card>

    <Modal title="服务单详情" open={detailOpen} onCancel={()=>setDetailOpen(false)} footer={null} width={600}>
      {detail&&<Descriptions column={2} size="small" bordered>
        <Descriptions.Item label="发货单号">{detail.shipmentNo}</Descriptions.Item>
        <Descriptions.Item label="订单号">{detail.orderNo}</Descriptions.Item>
        <Descriptions.Item label="收货人">{detail.receiverName}</Descriptions.Item>
        <Descriptions.Item label="电话">{detail.receiverPhone}</Descriptions.Item>
        <Descriptions.Item label="快递">{detail.courier}</Descriptions.Item>
        <Descriptions.Item label="快递单号">{detail.trackingNo||"-"}</Descriptions.Item>
        <Descriptions.Item label="保价">{detail.isInsured?"是":"否"}</Descriptions.Item>
        <Descriptions.Item label="保额">¥{detail.insuredAmount||0}</Descriptions.Item>
        <Descriptions.Item label="备注" span={2}>{detail.operatorRemark||"-"}</Descriptions.Item>
        <Descriptions.Item label="发货时间">{detail.shippedAt}</Descriptions.Item>
        <Descriptions.Item label="创建时间">{detail.createdAt}</Descriptions.Item>
      </Descriptions>}
    </Modal>
  </div>);
}
