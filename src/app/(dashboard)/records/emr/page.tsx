"use client";
import { useEffect, useState } from "react";
import { Card, Typography, Form, Input, InputNumber, Select, Button, Space, App, Upload, Image, Row, Col, Divider } from "antd";
import { useSearchParams, useRouter } from "next/navigation";
import { PrinterOutlined, UploadOutlined, SaveOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
const { Title, Text } = Typography;

const symptomFields = [
  { name:"chiefComplaint", label:"主诉", ph:"患者主要症状和诉求" },
  { name:"chestDiscomfort", label:"胸闷/乏力/没劲/怕冷", ph:"描述胸闷、乏力、怕冷等情况" },
  { name:"bowelMovement", label:"大便/小便", ph:"描述大小便频率、性状等" },
  { name:"sleepEmotion", label:"睡眠/情绪", ph:"描述入睡、多梦、情绪状态" },
  { name:"dietText", label:"吃饭", ph:"描述食欲、饭量、消化情况" },
  { name:"menstruation", label:"肠胃", ph:"口干、口苦、口臭、反酸、恶心、打嗝、腹胀、呕吐" },
  { name:"leukorrhea", label:"过敏/三高史", ph:"高血压、高血糖、高血脂、过敏史、手术史、服药史" },
  { name:"otherNote", label:"其他补充", ph:"" },
];

export default function EmrPage() {
  const { message } = App.useApp();
  const params = useSearchParams(); const router = useRouter();
  const customerId = params.get("customerId")||"";
  const customerName = params.get("customerName")||"";
  const customerPhone = params.get("customerPhone")||"";
  const emrId = params.get("id")||"";
  const [form] = Form.useForm(); const [loading, setLoading] = useState(false);
  const [tongueImgs, setTongueImgs] = useState<string[]>([]);
  const [labImgs, setLabImgs] = useState<string[]>([]);

  useEffect(() => {
    if (emrId) fetch(`/api/emr?id=${emrId}`).then(r=>r.json()).then(d=>{
      if (d.id) { form.setFieldsValue(d); if(d.tonguePhotos) setTongueImgs(d.tonguePhotos.split(",").filter(Boolean)); if(d.labReports) setLabImgs(d.labReports.split(",").filter(Boolean)); }
    });
  }, [emrId]);

  const handleUpload = async (file:File, type:string) => {
    const fd = new FormData(); fd.append("file", file);
    const r = await fetch("/api/upload",{method:"POST",body:fd});
    const d = await r.json();
    if (d.url) { if (type==="tongue") setTongueImgs(prev=>[...prev,d.url]); else setLabImgs(prev=>[...prev,d.url]); message.success("上传成功"); }
  };

  const handleSave = async (v:any) => {
    setLoading(true);
    const payload = {...v, customerId, tonguePhotos:tongueImgs.join(","), labReports:labImgs.join(",")};
    const url = emrId ? "/api/emr" : "/api/emr";
    const method = emrId ? "PUT" : "POST";
    if (emrId) payload.id = emrId;
    const r = await fetch(url,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    if (r.ok) { message.success("保存成功"); router.back(); }
    else { message.error("保存失败"); }
    setLoading(false);
  };

  return (<div style={{maxWidth:900}}>
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-4"><Button onClick={()=>router.back()}>← 返回</Button><Title level={4} className="!mb-0">{emrId?"编辑电子病例":"新建电子病例"} — {customerName}</Title></div>
      <Button icon={<PrinterOutlined/>} onClick={()=>window.print()}>打印</Button>
    </div>

    <Form form={form} layout="vertical" onFinish={handleSave}>
      {/* 基本信息 */}
      <Card title="基本信息" className="mb-4" size="small">
        <div className="grid grid-cols-3 gap-x-4">
          <div><Text type="secondary">客户姓名</Text><div className="font-bold">{customerName}</div></div>
          <div><Text type="secondary">电话</Text><div>{customerPhone||"-"}</div></div>
          <Form.Item name="gender" label="性别"><Select placeholder="选择" options={[{label:"男",value:"男"},{label:"女",value:"女"}]}/></Form.Item>
          <Form.Item name="age" label="年龄"><Input placeholder="年龄"/></Form.Item>
          <Form.Item name="height" label="身高(cm)"><Input placeholder="身高"/></Form.Item>
          <Form.Item name="weight" label="体重(kg)"><Input placeholder="体重"/></Form.Item>
          <Form.Item name="province" label="省"><Input placeholder="省"/></Form.Item>
          <Form.Item name="city" label="市"><Input placeholder="市"/></Form.Item>
          <Form.Item name="district" label="区/县"><Input placeholder="区/县"/></Form.Item>
          <Form.Item name="street" label="街道"><Input placeholder="街道"/></Form.Item>
          <div className="col-span-2"><Form.Item name="address" label="地址详情"><Input.TextArea rows={1} placeholder="详细地址"/></Form.Item></div>
        </div>
      </Card>

      {/* 诊单信息 */}
      <Card title="诊单信息" className="mb-4" size="small">
        <div className="grid grid-cols-3 gap-x-4">
          <Form.Item name="formulaType" label="方剂类型"><Select placeholder="请选择" options={[
            {label:"蜜丸",value:"蜜丸"},{label:"水丸",value:"水丸"},{label:"汤剂",value:"汤剂"},{label:"散剂",value:"散剂"},{label:"胶囊",value:"胶囊"},
          ]}/></Form.Item>
          <Form.Item name="dosageDays" label="服用天数"><Input placeholder="天数"/></Form.Item>
          <Form.Item name="splitShip" label="是否需要分开发货"><Select placeholder="选择" options={[{label:"是",value:"是"},{label:"否",value:"否"}]}/></Form.Item>
        </div>
      </Card>

      {/* 问诊信息 */}
      <Card title="问诊信息" className="mb-4" size="small">
        {symptomFields.map(f => (
          <Form.Item key={f.name} name={f.name} label={<Text strong>{f.label}</Text>}>
            <Input.TextArea rows={2} placeholder={f.ph}/>
          </Form.Item>
        ))}
      </Card>

      {/* 附件 */}
      <Row gutter={16} className="mb-4">
        <Col span={12}>
          <Card title="舌苔照片" size="small" extra={<Upload showUploadList={false} beforeUpload={f=>{handleUpload(f,"tongue");return false;}}><Button icon={<UploadOutlined/>} size="small">上传</Button></Upload>}>
            <div className="flex gap-2 flex-wrap">{(tongueImgs||[]).map((u,i)=><Image key={i} src={u} width={100} className="rounded border"/>)}</div>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="报告化验单" size="small" extra={<Upload showUploadList={false} beforeUpload={f=>{handleUpload(f,"lab");return false;}}><Button icon={<UploadOutlined/>} size="small">上传</Button></Upload>}>
            <div className="flex gap-2 flex-wrap">{(labImgs||[]).map((u,i)=><Image key={i} src={u} width={100} className="rounded border"/>)}</div>
          </Card>
        </Col>
      </Row>

      <Divider/>
      <Space>
        <Button onClick={()=>router.back()}>取消</Button>
        <Button type="primary" htmlType="submit" loading={loading} size="large" icon={<SaveOutlined/>}>保存病例</Button>
        <Button icon={<PrinterOutlined/>} size="large" onClick={()=>window.print()}>打印</Button>
      </Space>
    </Form>
  </div>);
}
