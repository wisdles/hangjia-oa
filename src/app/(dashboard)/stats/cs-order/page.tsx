"use client";

import { useEffect, useState } from "react";
import { Table, Card, Typography, Button, Space, Select, DatePicker, Row, Col } from "antd";
import { DownloadOutlined, ReloadOutlined, SearchOutlined, ClearOutlined } from "@ant-design/icons";
import { currentMonthRange } from "@/lib/date-range";
import * as XLSX from "xlsx";

const { Title } = Typography;
const { RangePicker } = DatePicker;

export default function CsOrderStatsPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [departments, setDepartments] = useState<any[]>([]);
  const [salesUsers, setSalesUsers] = useState<any[]>([]);
  const [deptId, setDeptId] = useState("");
  const [salesId, setSalesId] = useState("");
  const [dateRange, setDateRange] = useState<[string, string] | null>(currentMonthRange());

  useEffect(() => {
    fetch("/api/departments").then(r => r.json()).then(setDepartments);
    fetch("/api/users").then(r => r.json()).then(setSalesUsers);
    fetchData();
  }, []);

  const fetchData = (extra?: Record<string, string>) => {
    setLoading(true);
    const params = new URLSearchParams();
    const d = extra || { departmentId: deptId, salesUserId: salesId };
    if (d.departmentId) params.set("departmentId", d.departmentId);
    if (d.salesUserId) params.set("salesUserId", d.salesUserId);
    if (dateRange) { params.set("startDate", dateRange[0]); params.set("endDate", dateRange[1]); }
    fetch(`/api/stats/cs-order?${params}`).then(r => r.json()).then(setData).finally(() => setLoading(false));
  };

  const handleReset = () => { setDeptId(""); setSalesId(""); setDateRange(null); setTimeout(() => fetchData({ departmentId: "", salesUserId: "" }), 0); };

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(data.map((d: any) => ({
      "销售姓名": d.salesName, "科室": d.departmentName, "日期": d.statDate,
      "加人量": d.addCount, "订单量": d.orderCount, "订单金额": d.orderAmount,
      "新单量": d.newOrderCount, "新单金额": d.newOrderAmount, "新购率": d.newRate + "%",
      "复购量": d.reorderCount, "复购金额": d.reorderAmount,
      "订金订单量": d.depositOrderCount, "订金金额": d.depositOrderAmount,
      "全款单量": d.fullOrderCount, "全款金额": d.fullOrderAmount,
      "一次投产比": d.roiFirst, "总投产比": d.roiTotal, "客单价": d.avgAmount,
    })));
    XLSX.utils.book_append_sheet(XLSX.utils.book_new(), ws, "客服订单统计");
    XLSX.writeFile({ Sheets: { "客服订单统计": ws }, SheetNames: ["客服订单统计"] }, "客服订单统计.xlsx");
  };

  const columns = [
    { title: "销售姓名", dataIndex: "salesName", width: 90, fixed: "left" as const },
    { title: "销售额", dataIndex: "totalSales", width: 100, sorter: (a:any,b:any)=>a.totalSales-b.totalSales, render: (v: number) => `¥${v.toLocaleString()}` },
    { title: "订单量", dataIndex: "orderCount", width: 70, sorter: (a:any,b:any)=>a.orderCount-b.orderCount },
    { title: "加人量", dataIndex: "addCount", width: 70, sorter: (a:any,b:any)=>a.addCount-b.addCount },
    { title: "新单单量", dataIndex: "newCount", width: 75, sorter: (a:any,b:any)=>a.newCount-b.newCount },
    { title: "新单金额", dataIndex: "newAmount", width: 100, sorter: (a:any,b:any)=>a.newAmount-b.newAmount, render: (v: number) => `¥${v.toLocaleString()}` },
    { title: "新单占比", dataIndex: "newRatio", width:75, sorter:(a:any,b:any)=>parseFloat(a.newRatio)-parseFloat(b.newRatio) },
    { title: "复购单量", dataIndex: "reorderCount", width:80, sorter:(a:any,b:any)=>a.reorderCount-b.reorderCount },
    { title: "复购单金额", dataIndex: "reorderAmount", width:105, sorter:(a:any,b:any)=>a.reorderAmount-b.reorderAmount, render:(v:number)=>`¥${v.toLocaleString()}` },
    { title: "复购单占比", dataIndex: "reorderRatio", width:80, sorter:(a:any,b:any)=>parseFloat(a.reorderRatio)-parseFloat(b.reorderRatio) },
    { title: "订金单量", dataIndex: "depositCount", width:80, sorter:(a:any,b:any)=>a.depositCount-b.depositCount },
    { title: "订金单金额", dataIndex: "depositAmount", width:105, sorter:(a:any,b:any)=>a.depositAmount-b.depositAmount, render:(v:number)=>`¥${v.toLocaleString()}` },
    { title: "订金单占比", dataIndex: "depositRatio", width:80, sorter:(a:any,b:any)=>parseFloat(a.depositRatio)-parseFloat(b.depositRatio) },
    { title: "全款单量", dataIndex: "fullCount", width:80, sorter:(a:any,b:any)=>a.fullCount-b.fullCount },
    { title: "全款单金额", dataIndex: "fullAmount", width:105, sorter:(a:any,b:any)=>a.fullAmount-b.fullAmount, render:(v:number)=>`¥${v.toLocaleString()}` },
    { title: "全款单占比", dataIndex: "fullRatio", width:80, sorter:(a:any,b:any)=>parseFloat(a.fullRatio)-parseFloat(b.fullRatio) },
    { title: "客单价", dataIndex: "avgAmount", width: 85, sorter: (a:any,b:any)=>a.avgAmount-b.avgAmount, render: (v: number) => `¥${v.toLocaleString()}` },
    { title: "新购客单价", dataIndex: "newAvgAmount", width: 95, sorter: (a:any,b:any)=>a.newAvgAmount-b.newAvgAmount, render: (v: number) => `¥${v.toLocaleString()}` },
    { title: "复购客单价", dataIndex: "reorderAvgAmount", width: 95, sorter: (a:any,b:any)=>a.reorderAvgAmount-b.reorderAvgAmount, render: (v: number) => `¥${v.toLocaleString()}` },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <Title level={4} className="!mb-0">客服订单统计</Title>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => fetchData()}>刷新</Button>
          <Button type="primary" icon={<DownloadOutlined />} onClick={exportExcel}>导出Excel</Button>
        </Space>
      </div>

      <Card className="mb-4">
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} sm={12} md={5}>
            <Select placeholder="选择销售" allowClear value={salesId || undefined}
              options={salesUsers.map((u: any) => ({ label: u.name, value: u.id }))}
              onChange={(v) => setSalesId(v || "")} style={{ width: "100%" }} />
          </Col>
          <Col xs={24} sm={12} md={5}>
            <Select placeholder="选择科室" allowClear value={deptId || undefined}
              options={departments.map((d: any) => ({ label: d.name, value: d.id }))}
              onChange={(v) => setDeptId(v || "")} style={{ width: "100%" }} />
          </Col>
          <Col xs={24} sm={12} md={6}>
            <RangePicker style={{ width: "100%" }}
              onChange={(dates) => {
                if (dates && dates[0] && dates[1]) {
                  setDateRange([dates[0].format("YYYY-MM-DD"), dates[1].format("YYYY-MM-DD")]);
                } else { setDateRange(null); }
              }} />
          </Col>
          <Col xs={24} sm={4} md={3}>
            <Space>
              <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchData()}>查询</Button>
              <Button icon={<ClearOutlined />} onClick={handleReset}>重置</Button>
            </Space>
          </Col>
        </Row>
      </Card>

      <Card>
        <Table columns={columns} dataSource={data} rowKey="id" loading={loading} scroll={{ x: 1600 }} pagination={false} />
      </Card>
    </div>
  );
}
