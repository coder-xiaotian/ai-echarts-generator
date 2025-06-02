"use client";

import Link from "next/link";
import { Card, CardBody, CardHeader } from "@heroui/react";
import { ArrowLeft, Mail } from "lucide-react";

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-2xl border-none bg-white/90 backdrop-blur-sm">
          <CardHeader className="pb-4">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-gray-800 mb-2">
                忘记密码
              </h1>
              <p className="text-gray-600 text-sm">密码重置功能正在开发中</p>
            </div>
          </CardHeader>

          <CardBody className="gap-4">
            <div className="text-center p-6">
              <Mail className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-6">
                密码重置功能将在后续版本中提供。
                <br />
                目前请联系管理员重置密码。
              </p>

              <div className="space-y-3">
                <Link
                  href="/auth/signin"
                  className="flex items-center justify-center gap-2 w-full py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  返回登录
                </Link>

                <Link
                  href="/auth/signup"
                  className="block w-full py-2 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-center"
                >
                  注册新账号
                </Link>
              </div>
            </div>
          </CardBody>
        </Card>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-sm text-gray-600 hover:text-gray-800 transition-colors"
          >
            ← 返回首页
          </Link>
        </div>
      </div>
    </div>
  );
}
