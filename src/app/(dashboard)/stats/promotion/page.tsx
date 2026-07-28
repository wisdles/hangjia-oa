"use client";
import { useEffect, useState } from "react";
import { Table, Card, Typography, Button, Space, Select, DatePicker, Row, Col } from "antd";
import { DownloadOutlined, ReloadOutlined, SearchOutlined, ClearOutlined } from "@ant-design/icons";
import { currentMonthRange } from "@/lib/date-range";
import dayjs from "dayjs";
import * as XLSX from "xlsx";
const { Title } = Typography; const { RangePicker } = DatePicker;

export default function PromotionStatsPage() {
  const [data, setData] = useState<any[]>([]); const [loading, setLoading] = useState(false);
  const [departments, setDepartments] = useState<any[]>([]);
  const [deptId, setDeptId] = useState("");
  const [dateRange, setDateRange] = useState<[string, string] | null>(currentMonthRange());

  useEffect(() => {
    fetch("/api/departments").then(r=>r.json()).then(setDepartments);
    fetchData();
  }, []);

  const fetchData = (extra?: Record<string, string>) => {
    setLoading(true);
    const params = new URLSearchParams();
    if (deptId) params.set("departmentId", deptId);
    const dr = extra ? null : dateRange;
    if (dr) { params.set("startDate", dr[0]); params.set("endDate", dr[1]); }
    fetch(`/api/stats/promotion?${params}`).then(r=>r.json()).then(setData).finally(()=>setLoading(false));
  };

  const handleReset = () => { setDeptId(""); setDateRange(currentMonthRange()); setTimeout(()=>fetchData(),0); };

  const columns = [
    { title:"科室",dataIndex:"departmentName",width:100,fixed:"left" as const },
    { title:"总花费",dataIndex:"totalSpend",width:100,render:(v:number)=>`¥${v.toLocaleString()}` },
    { title:"加人量",dataIndex:"addCount",width:80 },
    { title:"资源成本",dataIndex:"resourceCost",width:90 },
    { title:"一次投产比",dataIndex:"roiFirst",width:95 },{ title:"总次投产比",dataIndex:"roiTotal",width:95 },
    { title:"总订购率",dataIndex:"orderRate",width:90,render:(v:number)=>v+"%" },
    { title:"新购率",dataIndex:"newRate",width:80,render:(v:number)=>v+"%" },
    { title:"订单量",dataIndex:"orderCount",width:80 },
    { title:"订单金额",dataIndex:"orderAmount",width:100,render:(v:number)=>`¥${v.toLocaleString()}` },
    { title:"客单价",dataIndex:"avgOrderAmount",width:90,render:(v:number)=>`¥${v.toLocaleString()}` },
    { title:"新单量",dataIndex:"newOrderCount",width:80 },
    { title:"新单金额",dataIndex:"newOrderAmount",width:100,render:(v:number)=>`¥${v.toLocaleString()}` },
    { title:"新单占比",dataIndex:"newOrderRatio",width:80,render:(v:number)=>v+"%" },
    { title:"复购单量",dataIndex:"reorderCount",width:85 },
    { title:"复购金额",dataIndex:"reorderAmount",width:100,render:(v:number)=>`¥${v.toLocaleString()}` },
    { title:"复购占比",dataIndex:"reorderRatio",width:80,render:(v:number)=>v+"%" },
    { title:"订金单量",dataIndex:"depositCount",width:85 },
    { title:"订金金额",dataIndex:"depositAmount",width:100,render:(v:number)=>`¥${v.toLocaleString()}` },
    { title:"全款单量",dataIndex:"fullCount",width:85 },
    { title:"全款金额",dataIndex:"fullAmount",width:100,render:(v:number)=>`¥${v.toLocaleString()}` },
    { title:"更新日期",dataIndex:"statDate",width:100 },
  ];

  return (<div>
    <div className="flex justify-between items-center mb-4"><Title level={4} className="!mb-0">项目推广统计</Title><Space><Button icon={<ReloadOutlined/>} onClick={()=>fetchData()}>刷新</Button><Button type="primary" icon={<DownloadOutlined/>} onClick={()=>{}}>导出Excel</Button></Space></div>
    <Card className="mb-4"><Row gutter={[12,12]}><Col xs={24} sm={8} md={5}><Select placeholder="选择科室" allowClear value={deptId||undefined} options={departments.map((d:any)=>({label:d.name,value:d.id}))} onChange={v=>setDeptId(v||"")} style={{width:"100%"}}/></Col>
    <Col xs={24} sm={12} md={7}><RangePicker style={{width:"100%"}} value={dateRange?[dayjs(dateRange[0]),dayjs(dateRange[1])]:null} onChange={dates=>{if(dates?.[0]&&dates?.[1])setDateRange([dates[0].format("YYYY-MM-DD"),dates[1].format("YYYY-MM-DD")]);else setDateRange(null);}}/></Col>
    <Col xs={24} sm={4} md={4}><Space><Button type="primary" icon={<SearchOutlined/>} onClick={()=>fetchData()}>查询</Button><Button icon={<ClearOutlined/>} onClick={handleReset}>重置</Button></Space></Col></Row></Card>
    <Card><Table columns={columns} dataSource={data} rowKey="id" loading={loading} scroll={{x:2100}} pagination={false}/></Card>
  </div>);
}
