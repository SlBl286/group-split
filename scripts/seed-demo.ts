import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import bcrypt from "bcryptjs";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("❌ DATABASE_URL is not set");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function ensureUser(username: string, displayName: string, email: string) {
  const passwordHash = await bcrypt.hash("123456", 12);
  return prisma.user.upsert({
    where: { username },
    update: { displayName, email, isEmailVerified: true },
    create: {
      username,
      displayName,
      email,
      passwordHash,
      isEmailVerified: true,
      role: "USER",
    },
  });
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

async function main() {
  // 1) Members (reuse the two seeded users + add two more)
  const chi = await ensureUser("nguyengiangchi", "Nguyễn Giang Chi", "nguyengiangchi@gmail.com");
  const hung = await ensureUser("minhhung", "Minh Hưng", "minhhung@gmail.com");
  const lan = await ensureUser("lananh", "Lan Anh", "lananh@gmail.com");
  const huy = await ensureUser("quochuy", "Quốc Huy", "quochuy@gmail.com");
  const members = [chi, hung, lan, huy];

  // 2) Group owned by Chi
  const group = await prisma.group.create({
    data: {
      name: "Chuyến đi Đà Lạt 🌸",
      description: "Nhóm chia tiền cho chuyến du lịch Đà Lạt 3 ngày 2 đêm.",
      currency: "VND",
      ownerId: chi.id,
      fundManagerId: chi.id,
      members: {
        create: [
          { userId: chi.id, role: "OWNER" },
          { userId: hung.id, role: "MEMBER" },
          { userId: lan.id, role: "MEMBER" },
          { userId: huy.id, role: "MEMBER" },
        ],
      },
    },
  });

  // 3) Categories
  const catData = [
    { name: "Ăn uống", icon: "🍜" },
    { name: "Di chuyển", icon: "🚗" },
    { name: "Lưu trú", icon: "🏨" },
    { name: "Vui chơi", icon: "🎡" },
    { name: "Khác", icon: "📦" },
  ];
  const cats: Record<string, string> = {};
  for (const c of catData) {
    const created = await prisma.category.create({
      data: { name: c.name, icon: c.icon, groupId: group.id },
    });
    cats[c.name] = created.id;
  }

  // 4) Expenses (split EQUAL among all 4 members)
  const expenses = [
    { title: "Vé xe khách Sài Gòn - Đà Lạt", amount: 1_600_000, cat: "Di chuyển", payer: chi, day: 5, status: "APPROVED" },
    { title: "Khách sạn 2 đêm", amount: 2_400_000, cat: "Lưu trú", payer: hung, day: 5, status: "APPROVED" },
    { title: "Ăn tối lẩu gà lá é", amount: 800_000, cat: "Ăn uống", payer: lan, day: 4, status: "APPROVED" },
    { title: "Vé vào vườn hoa & cầu đáy kính", amount: 320_000, cat: "Vui chơi", payer: chi, day: 4, status: "APPROVED" },
    { title: "Cafe & ăn sáng", amount: 480_000, cat: "Ăn uống", payer: huy, day: 3, status: "APPROVED" },
    { title: "Thuê xe máy 2 ngày", amount: 600_000, cat: "Di chuyển", payer: hung, day: 3, status: "APPROVED" },
    { title: "Mua đặc sản & quà lưu niệm", amount: 450_000, cat: "Khác", payer: lan, day: 2, status: "PENDING" },
  ] as const;

  for (const e of expenses) {
    const n = members.length;
    const base = Math.floor(e.amount / n);
    const remainder = e.amount - base * n;
    await prisma.expense.create({
      data: {
        title: e.title,
        amount: e.amount,
        splitType: "EQUAL",
        status: e.status,
        category: e.cat,
        categoryId: cats[e.cat],
        fundingSource: "MEMBER",
        date: daysAgo(e.day),
        groupId: group.id,
        paidById: e.payer.id,
        createdById: e.payer.id,
        splits: {
          create: members.map((m, i) => ({
            userId: m.id,
            shares: 1,
            // put the rounding remainder on the first member
            amount: base + (i === 0 ? remainder : 0),
            isPaid: m.id === e.payer.id,
          })),
        },
      },
    });
  }

  console.log(`✅ Group: ${group.name} (id: ${group.id})`);
  console.log(`   inviteCode: ${group.inviteCode}`);
  console.log(`   Members: ${members.map((m) => m.username).join(", ")}`);
  console.log(`   Expenses: ${expenses.length} (6 APPROVED + 1 PENDING)`);
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  console.log(`   Tổng chi: ${total.toLocaleString("vi-VN")} ₫`);
  console.log("🎉 Hoàn tất tạo nhóm chi tiêu mẫu!");

  await pool.end();
}

main().catch(async (err) => {
  console.error("❌ Lỗi:", err);
  await pool.end();
  process.exit(1);
});
