import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/app/api/_utils/db";
import { z } from "zod";

const registerSchema = z.object({
  email: z.string().email("邮箱格式不正确"),
  password: z.string().min(6, "密码至少6位"),
  name: z.string().min(1, "请输入姓名"),
});

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password, name } = registerSchema.parse(body);

    // 检查用户是否已存在
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json({ error: "用户已存在" }, { status: 400 });
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 12);

    // 创建用户和订阅
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        subscription: {
          create: {
            plan: "FREE",
            monthlyLimit: 5,
            prioritySupport: false,
            apiAccess: false,
            teamFeatures: false,
          },
        },
      },
      include: {
        subscription: true,
      },
    });

    // 移除密码字段
    const { password: _, ...userWithoutPassword } = user;

    return NextResponse.json({
      message: "注册成功",
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error("注册错误:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      );
    }

    return NextResponse.json({ error: "注册失败，请重试" }, { status: 500 });
  }
}
