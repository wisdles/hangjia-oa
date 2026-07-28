"use client";
import { useEffect, useState } from "react";
import { Table, Card, Typography, Button, Space, DatePicker, Input } from "antd";
import { ReloadOutlined, SearchOutlined } from "@ant-design/icons";
import { currentMonthRange } from "@/lib/date-range";
import dayjs from "dayjs";
const { Title } = Typography;

export default function WechatStatsPage() {
  const [data, setData] = useState<any[]>([]); const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState<[string,string]|null>(currentMonthRange());

  const fetchData = () => { setLoading(true); fetch("/api/stats/wechat").then(r=>r.json()).then(setData).finally(()=>setLoading(false)); };
  useEffect(()=>{fetchData();},[]);

  const filtered = search ? data.filter((r:any)=>r.wechat?.includes(search)||r.salesName?.includes(search)||r.projectName?.includes(search)) : data;

  const s = (a:any,b:any,k:string)=> (a[k]||0) - (b[k]||0);
  const r = (v:number)=>`¥${(v||0).toLocaleString()}`;
  const cols = [
    { title:"项目名称",dataIndex:"projectName",width:90,fixed:"left" as const },
    { title:"销售姓名",dataIndex:"salesName",width:80,fixed:"left" as const },
    { title:"微信号",dataIndex:"wechat",width:140,fixed:"left" as const },
    { title:"资源成本",dataIndex:"resourceCost",width:85,render:(v:any)=>`¥${Number(v).toFixed(2)}`,sorter:(a:any,b:any)=>Number(a.resourceCost)-Number(b.resourceCost)},
    { title:"加人量",dataIndex:"addCount",width:70,sorter:(a:any,b:any)=>s(a,b,"addCount")},
    { title:"一次投产比",dataIndex:"roiFirst",width:85,sorter:(a:any,b:any)=>Number(a.roiFirst)-Number(b.roiFirst)},
    { title:"总次投产比",dataIndex:"roiTotal",width:85,sorter:(a:any,b:any)=>Number(a.roiTotal)-Number(b.roiTotal)},
    { title:"总订购率",dataIndex:"orderRate",width:80,sorter:(a:any,b:any)=>parseFloat(a.orderRate)-parseFloat(b.orderRate)},
    { title:"新购率",dataIndex:"newRate",width:65,sorter:(a:any,b:any)=>parseFloat(a.newRate)-parseFloat(b.newRate)},
    { title:"订单量",dataIndex:"orderCount",width:65,sorter:(a:any,b:any)=>s(a,b,"orderCount")},
    { title:"订单金额",dataIndex:"orderAmount",width:95,render:(v:number)=>r(v),sorter:(a:any,b:any)=>s(a,b,"orderAmount")},
    { title:"客单价",dataIndex:"avgAmount",width:75,render:(v:number)=>r(v),sorter:(a:any,b:any)=>s(a,b,"avgAmount")},
    { title:"新购客单价",dataIndex:"newAvgAmount",width:90,render:(v:number)=>r(v),sorter:(a:any,b:any)=>s(a,b,"newAvgAmount")},
    { title:"复购客单价",dataIndex:"reorderAvgAmount",width:90,render:(v:number)=>r(v),sorter:(a:any,b:any)=>s(a,b,"reorderAvgAmount")},
    { title:"新单单量",dataIndex:"newCount",width:75,sorter:(a:any,b:any)=>s(a,b,"newCount")},
    { title:"新单金额",dataIndex:"newAmount",width:95,render:(v:number)=>r(v),sorter:(a:any,b:any)=>s(a,b,"newAmount")},
    { title:"新单占比",dataIndex:"newRatio",width:75,sorter:(a:any,b:any)=>parseFloat(a.newRatio)-parseFloat(b.newRatio)},
    { title:"复购单量",dataIndex:"reorderCount",width:80,sorter:(a:any,b:any)=>s(a,b,"reorderCount")},
    { title:"复购单金额",dataIndex:"reorderAmount",width:100,render:(v:number)=>r(v),sorter:(a:any,b:any)=>s(a,b,"reorderAmount")},
    { title:"复购单占比",dataIndex:"reorderRatio",width:80,sorter:(a:any,b:any)=>parseFloat(a.reorderRatio)-parseFloat(b.reorderRatio)},
    { title:"订金单量",dataIndex:"depositCount",width:80,sorter:(a:any,b:any)=>s(a,b,"depositCount")},
    { title:"订金单金额",dataIndex:"depositAmount",width:100,render:(v:number)=>r(v),sorter:(a:any,b:any)=>s(a,b,"depositAmount")},
    { title:"订金单占比",dataIndex:"depositRatio",width:80,sorter:(a:any,b:any)=>parseFloat(a.depositRatio)-parseFloat(b.depositRatio)},
    { title:"全款单量",dataIndex:"fullCount",width:80,sorter:(a:any,b:any)=>s(a,b,"fullCount")},
    { title:"全款单金额",dataIndex:"fullAmount",width:100,render:(v:number)=>r(v),sorter:(a:any,b:any)=>s(a,b,"fullAmount")},
    { title:"全款单占比",dataIndex:"fullRatio",width:80,sorter:(a:any,b:any)=>parseFloat(a.fullRatio)-parseFloat(b.fullRatio)},
  ];

  return (<div>
    <div className="flex justify-between items-center mb-4"><Title level={4} className="!mb-0">微信推广统计</Title><Button icon={<ReloadOutlined/>} onClick={fetchData}>刷新</Button></div>
    <Card className="mb-3" size="small"><Space>
      <Input placeholder="搜索项目/销售/微信号" prefix={<SearchOutlined/>} value={search} onChange={e=>setSearch(e.target.value)} allowClear style={{width:240}}/>
      <DatePicker.RangePicker style={{width:240}} value={dateRange?[dayjs(dateRange[0]),dayjs(dateRange[1])]:null} onChange={d=>{if(d?.[0]&&d?.[1])setDateRange([d[0].format("YYYY-MM-DD"),d[1].format("YYYY-MM-DD")]);else setDateRange(null);}}/>
      <Button type="primary" icon={<SearchOutlined/>} onClick={fetchData}>查询</Button>
    </Space></Card>
    <Card><Table columns={cols} dataSource={filtered} rowKey="_key" loading={loading} scroll={{x:2500}} pagination={false} size="small"/></Card>
  </div>);
}
