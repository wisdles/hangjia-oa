"use client";
import { useEffect, useState } from "react";
import { Table, Card, Button, Space, Typography, Tag, Modal, Descriptions, Form, Input, App } from "antd";
import { ReloadOutlined, EyeOutlined, EditOutlined } from "@ant-design/icons";
const { Title } = Typography;

export default function ShipmentListPage() {
  const { message } = App.useApp();
  const [data, setData] = useState<any[]>([]); const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false); const [page, setPage] = useState(1);
  const [detailOpen, setDetailOpen] = useState(false); const [detail, setDetail] = useState<any>(null);
  const [editOpen, setEditOpen] = useState(false); const [editRec, setEditRec] = useState<any>(null);
  const [editForm] = Form.useForm();

  const showEdit = (r:any) => { setEditRec(r); editForm.setFieldsValue(r); setEditOpen(true); };
  const handleEditSave = async (v:any) => {
    await fetch("/api/shipments", {method:"PUT", headers:{"Content-Type":"application/json"}, body:JSON.stringify({id:editRec.id, ...v})});
    message.success("已更新"); setEditOpen(false); fetchData();
  };

  const fetchData = () => { setLoading(true); fetch(`/api/shipments?page=${page}`).then(r=>r.json()).then(r=>{setData(r.data);setTotal(r.total);}).finally(()=>setLoading(false)); };
  useEffect(()=>{fetchData();},[page]);

  const showDetail=(r:any)=>{setDetail(r);setDetailOpen(true);};

  const columns=[
    { title:"ID", key:"idx", width:60, render:(_:any,__:any,i:number)=>i+1 },
    { title:"单号",key:"nos",width:280,render:(_:any,r:any)=><div className="text-xs"><div>发货单:{r.shipmentNo}</div><div>订单号:{r.orderNo}</div><div>快递:{r.trackingNo||"未填"}</div></div>},
    { title:"客户",dataIndex:"receiverName",width:120 },
    { title:"备注",dataIndex:"operatorRemark",width:150,ellipsis:true },
    { title:"保价",key:"insured",width:60,render:(_:any,r:any)=>r.isInsured?<Tag color="orange">是</Tag>:"否"},
    { title:"状态",dataIndex:"status",width:80,render:(v:string)=><Tag color="green">{v}</Tag>},
    { title:"发货时间",dataIndex:"shippedAt",width:160},
    { title:"创建时间",dataIndex:"createdAt",width:160},
    { title:"操作",width:140,render:(_:any,r:any)=>(<Space size="small">
      <Button size="small" icon={<EyeOutlined/>} onClick={()=>showDetail(r)}>查看</Button>
      <Button size="small" icon={<EditOutlined/>} onClick={()=>showEdit(r)}>编辑</Button>
    </Space>)},
  ];

  return (<div>
    <div className="flex justify-between items-center mb-4"><Title level={4} className="!mb-0">发货单列表</Title><Button icon={<ReloadOutlined/>} onClick={fetchData}>刷新</Button></div>
    <Card><Table columns={columns} dataSource={data} rowKey="id" loading={loading} scroll={{x:1200}}
      pagination={{current:page,pageSize:15,total,showTotal:t=>`共 ${t} 条`,onChange:p=>setPage(p)}}/></Card>

    <Modal title="编辑发货单" open={editOpen} onCancel={()=>setEditOpen(false)} onOk={()=>editForm.submit()} okText="保存">
      <Form form={editForm} layout="vertical" onFinish={handleEditSave}>
        <Form.Item name="courier" label="快递公司"><Input/></Form.Item>
        <Form.Item name="trackingNo" label="快递单号"><Input/></Form.Item>
        <Form.Item name="receiverName" label="收货人"><Input/></Form.Item>
        <Form.Item name="receiverPhone" label="联系电话"><Input/></Form.Item>
        <Form.Item name="receiverAddress" label="收货地址"><Input.TextArea rows={2}/></Form.Item>
        <Form.Item name="operatorRemark" label="备注"><Input.TextArea rows={2}/></Form.Item>
      </Form>
    </Modal>

    <Modal title="发货单详情" open={detailOpen} onCancel={()=>setDetailOpen(false)} footer={null} width={650}>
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
