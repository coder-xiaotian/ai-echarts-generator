const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  console.log("🗄️  正在初始化 SQLite 数据库...");

  try {
    // 测试数据库连接
    await prisma.$connect();
    console.log("✅ 数据库连接成功");

    // 检查是否已有用户数据
    const userCount = await prisma.user.count();
    console.log(`📊 当前用户数量: ${userCount}`);

    if (userCount === 0) {
      console.log("💡 数据库为空，您可以通过应用注册第一个用户");
    }
  } catch (error) {
    console.error("❌ 数据库初始化失败:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
