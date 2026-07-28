"use client";
import { useState } from "react";
import { Card, Typography, Form, Input, InputNumber, Select, Button, Space, App, Divider } from "antd";
import { useSearchParams, useRouter } from "next/navigation";
const { Title, Text } = Typography;

export default function GenerateShipmentPage() {
  const { message } = App.useApp();
  const params = useSearchParams(); const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const orderId = params.get("id")||"";
  const orderNo = params.get("orderNo")||"";
  const customerName = params.get("name")||"";
  const customerPhone = params.get("phone")||"";
  const customerAddress = params.get("address")||"";
  const courier = params.get("courier")||"京东";
  const department = params.get("dept")||"";
  const doctor = params.get("doctor")||"";
  const prescription = params.get("rx")||"";
  const remark = params.get("remark")||"";
  const amount = params.get("amount")||"0";

  const handleSubmit = async (v:any) => {
    setLoading(true);
    const r = await fetch("/api/shipments", { method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({ orderId, ...v, receiverName: customerName, receiverPhone: customerPhone, receiverAddress: customerAddress, department }) });
    if(r.ok){ message.success("发货单已生成"); router.push("/shipments/list"); }
    else { message.error("生成失败"); }
    setLoading(false);
  };

  return (<div style={{maxWidth:800}}>
    <div className="flex items-center gap-4 mb-4"><Button onClick={()=>router.back()}>← 返回</Button><Title level={4} className="!mb-0">生成发货单</Title></div>

    <Card title="基本信息" className="mb-4" size="small">
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div><Text type="secondary">订单号：</Text>{orderNo||"-"}</div>
        <div><Text type="secondary">支付方式：</Text>全款</div>
        <div><Text type="secondary">订单金额：</Text>¥{Number(amount).toLocaleString()}</div>
        <div><Text type="secondary">订单状态：</Text>正常,未配货,未发货</div>
        <div><Text type="secondary">部门：</Text>{department||"-"}</div>
        <div className="col-span-2"><Text type="secondary">订单备注：</Text>{prescription}【{doctor}开方】 {remark}</div>
      </div>
    </Card>

    <Card title="收货人信息" className="mb-4" size="small" extra={<Button size="small" type="link">✏️ 编辑</Button>}>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div><Text type="secondary">收货人：</Text>{customerName} {customerPhone?.replace(/(\d{3})\d{4}(\d+)/,"$1****$2")}</div>
        <div><Text type="secondary">手机号码：</Text>{customerPhone}</div>
        <div className="col-span-2"><Text type="secondary">收货地址：</Text>{customerAddress}</div>
      </div>
    </Card>

    <Card title="产品信息" className="mb-4" size="small">
      <Form form={form} layout="vertical" onFinish={handleSubmit}>
        <div className="grid grid-cols-3 gap-x-4">
          <Form.Item name="productName" label="产品名称"><Input placeholder="如: 30天水丸"/></Form.Item>
          <Form.Item name="spec" label="规格"><Input placeholder="如: 60颗"/></Form.Item>
          <Form.Item name="unit" label="单位"><Input placeholder="如: 瓶"/></Form.Item>
          <Form.Item name="unitPrice" label="单价"><InputNumber style={{width:"100%"}} min={0}/></Form.Item>
          <Form.Item name="quantity" label="数量"><InputNumber style={{width:"100%"}} min={0}/></Form.Item>
          <Form.Item name="shipQty" label="发货数量"><InputNumber style={{width:"100%"}} min={0}/></Form.Item>
        </div>
        <Divider/>
        <div className="grid grid-cols-2 gap-x-4">
          <Form.Item name="courier" label="配送方式" initialValue={courier}><Select options={[{label:"京东",value:"京东"},{label:"顺丰",value:"顺丰"},{label:"中通",value:"中通"}]}/></Form.Item>
          <Form.Item name="trackingNo" label="快递单号"><Input placeholder="快递单号"/></Form.Item>
          <Form.Item name="isInsured" label="是否保价" initialValue={0}><Select options={[{label:"否",value:0},{label:"是",value:1}]}/></Form.Item>
          <Form.Item name="insuredAmount" label="保价金额" initialValue={0}><InputNumber style={{width:"100%"}} min={0}/></Form.Item>
          <Form.Item name="deliveryFee" label="配送费用" initialValue={0}><InputNumber style={{width:"100%"}} min={0}/></Form.Item>
          <Form.Item name="warehouse" label="发货地址" initialValue="潍坊京东"><Input/></Form.Item>
        </div>
        <Form.Item name="operatorRemark" label="操作备注"><Input.TextArea rows={2}/></Form.Item>
        <Divider/>
        <Space>
          <Button danger onClick={()=>router.back()}>取消</Button>
          <Button type="primary" htmlType="submit" loading={loading}>确认生成发货单</Button>
        </Space>
      </Form>
    </Card>
  </div>);
}
