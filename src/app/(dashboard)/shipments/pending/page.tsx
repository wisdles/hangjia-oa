"use client";import { useEffect, useState } from "react";
import { Table, Card, Button, Space, Typography, Tag, Input, DatePicker } from "antd";
import { SearchOutlined, ReloadOutlined, FileAddOutlined, EyeOutlined } from "@ant-design/icons";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
const { Title } = Typography;
export default function PendingShipmentPage() {
  const router = useRouter();
  const [data, setData] = useState<any[]>([]); const [total, setTotal] = useState(0); const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1); const [keyword, setKeyword] = useState("");
  const [dateRange, setDateRange] = useState<[string,string]|null>(null);

  const fetchData = () => { setLoading(true);
    const p = new URLSearchParams({ page:String(page), pageSize:"15", shippingStatus:"未发货", status:"正常" });
    if (keyword) p.set("keyword", keyword);
    if (dateRange) { p.set("startDate", dateRange[0]); p.set("endDate", dateRange[1]+"T23:59:59"); }
    fetch(`/api/orders?${p}`).then(r=>r.json()).then(r=>{setData(r.data||[]);setTotal(r.total||0);}).finally(()=>setLoading(false)); };
  useEffect(()=>{fetchData();},[page]);

  const columns=[
    { title:"订单号",dataIndex:"orderNo",width:170,render:(v:string)=><span className="font-mono text-xs">{v}</span>},
    { title:"客户名称",dataIndex:"customerName",width:110},{ title:"出单人",dataIndex:"salesName",width:80},
    { title:"订单类型",dataIndex:"orderType",width:70},{ title:"付款",dataIndex:"payment",width:60},
    { title:"状态",dataIndex:"status",width:70,render:(v:string)=><Tag color="green">{v}</Tag>},
    { title:"快递",dataIndex:"courier",width:100},{ title:"部门",dataIndex:"departmentName",width:80},
    { title:"创建时间",dataIndex:"createdAt",width:150,render:(v:string)=>dayjs(v).format("YYYY-MM-DD HH:mm:ss")},
    { title:"操作",width:180,render:(_:any,r:any)=>(<Space size="small">
      <Button size="small" icon={<EyeOutlined/>} onClick={()=>router.push("/orders")}>查看详情</Button>
      <Button size="small" type="primary" icon={<FileAddOutlined/>} onClick={()=>router.push(`/shipments/generate?id=${r.id}&orderNo=${r.orderNo}&name=${r.customerName}&phone=${r.customerPhone}&address=${r.customerAddress||""}&courier=${r.courier||"京东"}&dept=${r.departmentName||""}`)}>生成发货单</Button>
    </Space>)},
  ];
  return (<div>
    <div className="flex justify-between items-center mb-4"><Title level={4} className="!mb-0">待发货订单</Title><Button icon={<ReloadOutlined/>} onClick={fetchData}>刷新</Button></div>
    <Card className="mb-4" size="small"><Space wrap>
      <Input placeholder="搜索" prefix={<SearchOutlined/>} value={keyword} onChange={e=>setKeyword(e.target.value)} onPressEnter={()=>{setPage(1);fetchData();}} style={{width:200}}/>
      <DatePicker.RangePicker style={{width:240}} onChange={dates=>{if(dates?.[0]&&dates?.[1])setDateRange([dates[0].format("YYYY-MM-DD"),dates[1].format("YYYY-MM-DD")]);else setDateRange(null);}}/>
      <Button type="primary" icon={<SearchOutlined/>} onClick={()=>{setPage(1);fetchData();}}>搜索</Button>
    </Space></Card>
    <Card><Table columns={columns} dataSource={data} rowKey="id" loading={loading} scroll={{x:1400}} pagination={{current:page,pageSize:15,total,showTotal:t=>`共 ${t} 条`,onChange:p=>setPage(p)}}/></Card>
  </div>);
}
