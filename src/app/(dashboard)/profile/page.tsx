"use client";

import { useState } from "react";
import { Card, Typography, Form, Input, Button, App, Divider } from "antd";
import { useSession } from "next-auth/react";
import { LockOutlined } from "@ant-design/icons";

const { Title, Text } = Typography;

export default function ProfilePage() {
  const { message } = App.useApp();
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const handleChangePwd = async (values: any) => {
    if (values.newPassword !== values.confirmPassword) {
      message.error("两次输入的新密码不一致");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/profile/password", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ oldPassword: values.oldPassword, newPassword: values.newPassword }),
    });
    if (res.ok) { message.success("密码修改成功，下次登录生效"); form.resetFields(); }
    else { const e = await res.json(); message.error(e.error || "修改失败"); }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 500 }}>
      <Title level={4} className="!mb-4">个人信息</Title>

      <Card className="mb-4" size="small">
        <div className="text-sm space-y-2">
          <div><Text type="secondary">用户名：</Text>{session?.user?.name}</div>
          <div><Text type="secondary">角色：</Text>{(session?.user as any)?.role === "admin" ? "管理员" : "销售"}</div>
        </div>
      </Card>

      <Card title={<span><LockOutlined className="mr-2" />修改密码</span>} size="small">
        <Form form={form} layout="vertical" onFinish={handleChangePwd}>
          <Form.Item name="oldPassword" label="当前密码" rules={[{ required: true, message: "请输入当前密码" }]}>
            <Input.Password placeholder="当前密码" />
          </Form.Item>
          <Form.Item name="newPassword" label="新密码" rules={[{ required: true, min: 6, message: "至少6位" }]}>
            <Input.Password placeholder="新密码" />
          </Form.Item>
          <Form.Item name="confirmPassword" label="确认新密码" rules={[{ required: true, message: "请再次输入新密码" }]}>
            <Input.Password placeholder="确认新密码" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} block>修改密码</Button>
        </Form>
      </Card>
    </div>
  );
}
