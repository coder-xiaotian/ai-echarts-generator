"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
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
import { Mail, Lock, User, Eye, EyeOff, Github, Chrome } from "lucide-react";

export default function SignUpPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [isVisible, setIsVisible] = useState(false);
  const [isConfirmVisible, setIsConfirmVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const toggleVisibility = () => setIsVisible(!isVisible);
  const toggleConfirmVisibility = () => setIsConfirmVisible(!isConfirmVisible);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setError(""); // 清除错误信息
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      setError("请输入姓名");
      return false;
    }
    if (!formData.email.trim()) {
      setError("请输入邮箱");
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      setError("邮箱格式不正确");
      return false;
    }
    if (formData.password.length < 6) {
      setError("密码至少需要6位字符");
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      setError("两次输入的密码不一致");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      // 调用注册API
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // 注册成功，自动登录
        const result = await signIn("credentials", {
          email: formData.email,
          password: formData.password,
          redirect: false,
        });

        if (result?.error) {
          setError("注册成功但登录失败，请手动登录");
        } else {
          router.push("/dashboard");
        }
      } else {
        setError(data.error || "注册失败，请重试");
      }
    } catch (error) {
      console.error("注册错误:", error);
      setError("网络错误，请重试");
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthSignIn = async (provider) => {
    try {
      await signIn(provider, { callbackUrl: "/dashboard" });
    } catch (error) {
      console.error(`${provider} 登录错误:`, error);
      setError("第三方登录失败，请重试");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-2xl border-none bg-white/90 backdrop-blur-sm">
          <CardHeader className="pb-4">
            <div className="text-center">
              <h1 className="text-2xl font-bold text-gray-800 mb-2">
                创建账号
              </h1>
              <p className="text-gray-600 text-sm">
                注册后开始使用 AI 图表生成工具
              </p>
            </div>
          </CardHeader>

          <CardBody className="gap-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                  <p className="text-red-600 text-sm">{error}</p>
                </div>
              )}

              <Input
                name="name"
                type="text"
                label="姓名"
                placeholder="请输入您的姓名"
                value={formData.name}
                onChange={handleInputChange}
                startContent={<User className="w-4 h-4 text-gray-400" />}
                variant="bordered"
                size="lg"
                required
              />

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
                placeholder="请输入密码（至少6位）"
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

              <Input
                name="confirmPassword"
                label="确认密码"
                placeholder="请再次输入密码"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                startContent={<Lock className="w-4 h-4 text-gray-400" />}
                endContent={
                  <button
                    className="focus:outline-none"
                    type="button"
                    onClick={toggleConfirmVisibility}
                  >
                    {isConfirmVisible ? (
                      <EyeOff className="w-4 h-4 text-gray-400" />
                    ) : (
                      <Eye className="w-4 h-4 text-gray-400" />
                    )}
                  </button>
                }
                type={isConfirmVisible ? "text" : "password"}
                variant="bordered"
                size="lg"
                required
              />

              <Button
                type="submit"
                color="primary"
                size="lg"
                className="w-full font-semibold"
                isLoading={loading}
                spinner={<Spinner size="sm" color="white" />}
              >
                {loading ? "注册中..." : "创建账号"}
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
                使用 Google 注册
              </Button>

              <Button
                variant="bordered"
                size="lg"
                className="w-full"
                startContent={<Github className="w-4 h-4" />}
                onPress={() => handleOAuthSignIn("github")}
              >
                使用 GitHub 注册
              </Button>
            </div>

            <div className="text-center pt-4">
              <p className="text-sm text-gray-600">
                已有账号？{" "}
                <Link
                  href="/auth/signin"
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  立即登录
                </Link>
              </p>
            </div>

            <div className="text-center">
              <p className="text-xs text-gray-500">
                注册即表示您同意我们的{" "}
                <Link href="/terms" className="text-blue-600 hover:underline">
                  服务条款
                </Link>{" "}
                和{" "}
                <Link href="/privacy" className="text-blue-600 hover:underline">
                  隐私政策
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
