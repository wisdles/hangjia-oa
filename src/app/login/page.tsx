"use client";

import { useState, useEffect, useCallback } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Form, Input, Button, Card, Typography, App, Spin } from "antd";
import { UserOutlined, LockOutlined, MedicineBoxOutlined, SafetyCertificateOutlined, ReloadOutlined } from "@ant-design/icons";

const { Title, Text } = Typography;

export default function LoginPage() {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [captchaId, setCaptchaId] = useState("");
  const [captchaSvg, setCaptchaSvg] = useState("");
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const router = useRouter();

  const refreshCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    try {
      const res = await fetch("/api/captcha");
      setCaptchaId(res.headers.get("X-Captcha-Id") || "");
      setCaptchaSvg(await res.text());
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => { refreshCaptcha(); }, [refreshCaptcha]);

  const onFinish = async (values: { username: string; password: string; captcha: string }) => {
    if (!captchaId) { message.error("验证码未加载，请刷新"); return; }

    // 先验证验证码
    const verifyRes = await fetch("/api/captcha", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ captchaId, captchaCode: values.captcha }),
    });
    const { valid } = await verifyRes.json();
    if (!valid) { message.error("验证码错误"); refreshCaptcha(); return; }

    setLoading(true);
    try {
      const result = await signIn("credentials", {
        username: values.username,
        password: values.password,
        redirect: false,
      });

      if (result?.error) {
        message.error("用户名或密码错误");
        refreshCaptcha();
      } else {
        const sessionRes = await fetch("/api/auth/session");
        const session = await sessionRes.json();
        const role = session?.user?.role || "sales";
        // 记录登录日志（含IP、浏览器、位置）
        fetch("/api/auth/login-log", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: session?.user?.id, userName: session?.user?.name }) }).catch(()=>{});

        if (role === "admin") { router.push("/dashboard"); }
        else if (role === "promotion") { router.push("/promotion/dashboard"); }
        else { router.push("/sales"); }
        router.refresh();
      }
    } catch {
      message.error("登录失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100">
      <Card className="w-[400px] shadow-lg" styles={{ body: { padding: "40px" } }}>
        <div className="text-center mb-8">
          <MedicineBoxOutlined className="text-4xl text-blue-500 mb-2" />
          <Title level={3} className="!mb-1">航嘉 OA 系统</Title>
          <Text type="secondary">代预约门诊号数据管理系统</Text>
        </div>
        <Form name="login" onFinish={onFinish} size="large" layout="vertical">
          <Form.Item name="username" rules={[{ required: true, message: "请输入用户名" }]}>
            <Input prefix={<UserOutlined />} placeholder="用户名" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: "请输入密码" }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="密码" />
          </Form.Item>
          <Form.Item name="captcha" rules={[{ required: true, message: "请输入验证码" }]}>
            <div className="flex gap-2">
              <Input prefix={<SafetyCertificateOutlined />} placeholder="验证码" className="flex-1" />
              <div className="w-[120px] h-[44px] rounded border border-gray-200 cursor-pointer flex items-center justify-center overflow-hidden bg-gray-50" onClick={refreshCaptcha} title="点击刷新">
                {captchaLoading ? <Spin size="small" /> : <div dangerouslySetInnerHTML={{ __html: captchaSvg }} />}
              </div>
            </div>
          </Form.Item>
          <Form.Item className="!mb-0">
            <Button type="primary" htmlType="submit" loading={loading} block>登录</Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
