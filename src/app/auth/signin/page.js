"use client";

import { useState } from "react";
import { signIn, getSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Card,
  CardBody,
  CardHeader,
  Input,
  Button,
  Divider,
  Spinner,
} from "@heroui/react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Github,
  Chrome,
  AlertCircle,
} from "lucide-react";

export default function SignInPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
  const error = searchParams.get("error");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [isVisible, setIsVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  const toggleVisibility = () => setIsVisible(!isVisible);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setLoginError("");
  };

  const getErrorMessage = (error) => {
    switch (error) {
      case "CredentialsSignin":
        return "邮箱或密码错误";
      case "EmailNotVerified":
        return "邮箱未验证";
      case "AccountNotLinked":
        return "该邮箱已注册其他登录方式";
      default:
        return "登录失败，请重试";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.email.trim() || !formData.password.trim()) {
      setLoginError("请填写完整的邮箱和密码");
      return;
    }

    setLoading(true);
    setLoginError("");

    try {
      const result = await signIn("credentials", {
        email: formData.email,
        password: formData.password,
        redirect: false,
      });

      if (result?.error) {
        setLoginError(getErrorMessage(result.error));
      } else if (result?.ok) {
        // 登录成功，更新会话并跳转
        await getSession();
        router.push(callbackUrl);
      }
    } catch (error) {
      console.error("登录错误:", error);
      setLoginError("网络错误，请重试");
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthSignIn = async (provider) => {
    try {
      await signIn(provider, { callbackUrl });
    } catch (error) {
      console.error(`${provider} 登录错误:`, error);
      setLoginError("第三方登录失败，请重试");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-2xl border-none bg-white/90 backdrop-blur-sm">
          <CardHeader className="pb-4">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-gray-800 mb-2">
                欢迎回来
              </h1>
              <p className="text-gray-600 text-sm">
                登录您的账号继续使用 AI 图表生成工具
              </p>
            </div>
          </CardHeader>

          <CardBody className="gap-4">
            {/* 显示URL参数中的错误 */}
            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600" />
                <p className="text-red-600 text-sm">{getErrorMessage(error)}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {loginError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600" />
                  <p className="text-red-600 text-sm">{loginError}</p>
                </div>
              )}

              <Input
                name="email"
                type="email"
                label="邮箱"
                placeholder="请输入邮箱地址"
                value={formData.email}
                onChange={handleInputChange}
                startContent={<Mail className="w-4 h-4 text-gray-400" />}
                variant="bordered"
                size="lg"
                required
              />

              <Input
                name="password"
                label="密码"
                placeholder="请输入密码"
                value={formData.password}
                onChange={handleInputChange}
                startContent={<Lock className="w-4 h-4 text-gray-400" />}
                endContent={
                  <button
                    className="focus:outline-none"
                    type="button"
                    onClick={toggleVisibility}
                  >
                    {isVisible ? (
                      <EyeOff className="w-4 h-4 text-gray-400" />
                    ) : (
                      <Eye className="w-4 h-4 text-gray-400" />
                    )}
                  </button>
                }
                type={isVisible ? "text" : "password"}
                variant="bordered"
                size="lg"
                required
              />

              <div className="flex justify-end">
                <Link
                  href="/auth/forgot-password"
                  className="text-sm text-blue-600 hover:text-blue-700"
                >
                  忘记密码？
                </Link>
              </div>

              <Button
                type="submit"
                color="primary"
                size="lg"
                className="w-full font-semibold"
                isLoading={loading}
                spinner={<Spinner size="sm" color="white" />}
              >
                {loading ? "登录中..." : "登录"}
              </Button>
            </form>

            <Divider className="my-4" />

            <div className="space-y-3">
              <Button
                variant="bordered"
                size="lg"
                className="w-full"
                startContent={<Chrome className="w-4 h-4" />}
                onPress={() => handleOAuthSignIn("google")}
              >
                使用 Google 登录
              </Button>

              <Button
                variant="bordered"
                size="lg"
                className="w-full"
                startContent={<Github className="w-4 h-4" />}
                onPress={() => handleOAuthSignIn("github")}
              >
                使用 GitHub 登录
              </Button>
            </div>

            <div className="text-center pt-4">
              <p className="text-sm text-gray-600">
                还没有账号？{" "}
                <Link
                  href="/auth/signup"
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  立即注册
                </Link>
              </p>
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
