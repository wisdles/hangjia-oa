import Link from "next/link";
import { Button, Result } from "antd";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Result
        status="404"
        title="404"
        subTitle="抱歉，您访问的页面不存在"
        extra={
          <Link href="/dashboard">
            <Button type="primary" size="large">返回首页</Button>
          </Link>
        }
      />
    </div>
  );
}
