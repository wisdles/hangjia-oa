"use client";
import { useEffect, useState } from "react";
import { Table, Card, Typography, Button, Space, DatePicker } from "antd";
import { ReloadOutlined, SearchOutlined } from "@ant-design/icons";
import { currentMonthRange } from "@/lib/date-range";
import dayjs from "dayjs";
const { Title, Text } = Typography;

export default function CsPromotionDetailPage() {
  const [data, setData] = useState<any[]>([]); const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState<[string,string]|null>(currentMonthRange());

  const fetchData = () => { setLoading(true);
    const p = new URLSearchParams();
    if (dateRange) { p.set("startDate", dateRange[0]); p.set("endDate", dateRange[1]); }
    fetch(`/api/stats/channel?${p}`).then(r=>r.json()).then(setData).finally(()=>setLoading(false));
  };
  useEffect(()=>{fetchData();},[]);

  const cols = [
    { title:"项目名称",dataIndex:"deptName",width:100,fixed:"left" as const,render:(v:string,r:any)=>r.isSubtotal?<Text strong>{v}</Text>:v},
    { title:"销售姓名",dataIndex:"salesName",width:90,render:(v:string,r:any)=>r.isSubtotal?<Text strong>{v}</Text>:v},
    { title:"总消费",dataIndex:"totalSpend",width:90,render:(v:any,r:any)=>r.isSubtotal?`¥${(Number(v)||0).toLocaleString()}`:"¥0"},
    { title:"展现量",dataIndex:"impressions",width:80,render:(v:any,r:any)=>r.isSubtotal?v?.toLocaleString()||"-":"0"},
    { title:"点击量",dataIndex:"clicks",width:70,render:(v:any,r:any)=>r.isSubtotal?v||"-":"0"},
    { title:"点击率",dataIndex:"clickRate",width:70,render:(v:any,r:any)=>r.isSubtotal?v||"-":"0%"},
    { title:"资源成本",dataIndex:"resourceCost",width:85,render:(v:any,r:any)=>r.isSubtotal?`¥${Number(v).toFixed(2)}`:"¥0"},
    { title:"加人量",dataIndex:"addCount",width:70,render:(v:number,r:any)=>r.isSubtotal?<Text strong>{v}</Text>:v},
    { title:"订单量",dataIndex:"orderCount",width:65,render:(v:number,r:any)=>r.isSubtotal?<Text strong>{v}</Text>:v},
    { title:"订单金额",dataIndex:"orderAmount",width:100,render:(v:number,r:any)=><Text strong={r.isSubtotal}>¥{(v||0).toLocaleString()}</Text>},
    { title:"新单量",dataIndex:"newCount",width:65,render:(v:number,r:any)=>r.isSubtotal?<Text strong>{v}</Text>:v},
    { title:"新单金额",dataIndex:"newAmount",width:100,render:(v:number,r:any)=><Text strong={r.isSubtotal}>¥{(v||0).toLocaleString()}</Text>},
    { title:"新购率",dataIndex:"newRate",width:65},
    { title:"复购率",dataIndex:"reorderRate",width:65},
    { title:"复购金额",dataIndex:"reorderAmount",width:100,render:(v:number)=><Text>¥{(v||0).toLocaleString()}</Text>},
    { title:"订金单量",dataIndex:"depositCount",width:80,render:(v:number,r:any)=>r.isSubtotal?<Text strong>{v}</Text>:v},
    { title:"订金单金额",dataIndex:"depositAmount",width:100,render:(v:number,r:any)=><Text strong={r.isSubtotal}>¥{(v||0).toLocaleString()}</Text>},
    { title:"全款单量",dataIndex:"fullCount",width:80,render:(v:number,r:any)=>r.isSubtotal?<Text strong>{v}</Text>:v},
    { title:"全款单金额",dataIndex:"fullAmount",width:100,render:(v:number,r:any)=><Text strong={r.isSubtotal}>¥{(v||0).toLocaleString()}</Text>},
    { title:"一次投产比",dataIndex:"roiFirst",width:90,render:(v:any,r:any)=>r.isSubtotal?v||"-":"0"},
    { title:"总投产比",dataIndex:"roiTotal",width:85,render:(v:any,r:any)=>r.isSubtotal?v||"-":"0"},
    { title:"页转",dataIndex:"pageConv",width:65,render:(v:any,r:any)=>r.isSubtotal?v||"-":"0%"},
    { title:"客单价",dataIndex:"avgAmount",width:85,render:(v:number,r:any)=><Text strong={r.isSubtotal}>¥{(v||0).toLocaleString()}</Text>},
  ];

  return (<div>
    <div className="flex justify-between items-center mb-4"><Title level={4} className="!mb-0">客服推广统计</Title><Button icon={<ReloadOutlined/>} onClick={fetchData}>刷新</Button></div>
    <Card className="mb-3" size="small"><Space>
      <DatePicker.RangePicker style={{width:240}} value={dateRange?[dayjs(dateRange[0]),dayjs(dateRange[1])]:null} onChange={d=>{if(d?.[0]&&d?.[1])setDateRange([d[0].format("YYYY-MM-DD"),d[1].format("YYYY-MM-DD")]);else setDateRange(null);}}/>
      <Button type="primary" icon={<SearchOutlined/>} onClick={fetchData}>查询</Button>
    </Space></Card>
    <Card>
      <Table columns={cols} dataSource={data} rowKey={(r:any)=>r.deptName+r.salesName+r.isSubtotal} loading={loading} scroll={{x:2200}}
        pagination={false} size="small"
        rowClassName={(r:any)=>r.isSubtotal?"bg-blue-50 font-bold":""}/>
    </Card>
  </div>);
}
