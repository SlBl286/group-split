import assert from "node:assert/strict";
import { test } from "node:test";
import { parseQuickExpense } from "./quick-expense";

const members = [
  { userId: "chi", displayName: "Nguyễn Giang Chi" },
  { userId: "hung", displayName: "Minh Hưng" },
  { userId: "lan", displayName: "Lan Anh" },
];

test("Tách tên, số tiền và người trả từ một câu, bù phần lẻ vào người trả", () => {
  const result = parseQuickExpense("Cà phê 50k Minh Hưng trả", members, "chi");
  assert.deepEqual(result.expense, {
    title: "Cà phê",
    amount: 50_000,
    paidById: "hung",
    splitType: "EQUAL",
    category: "Khác",
    categoryId: null,
    description: "",
    fundingSource: "MEMBER",
    splits: [
      { userId: "chi", amount: 16_667, shares: 1 },
      { userId: "hung", amount: 16_666, shares: 1 },
      { userId: "lan", amount: 16_667, shares: 1 },
    ],
  });
});

test("Đọc số tiền Việt, giữ số trong tên và mặc định người nhập trả", () => {
  for (const [token, amount] of [
    ["50.000đ", 50_000], ["50,000 VND", 50_000], ["50000", 50_000],
    ["50 nghìn", 50_000], ["50 ngàn", 50_000], ["25,5K", 25_500],
    ["1.250.000 ₫", 1_250_000], ["1,25 triệu", 1_250_000],
    ["1.25tr", 1_250_000], ["1tr5", 1_500_000], ["2m", 2_000_000],
  ] as const) {
    const { expense } = parseQuickExpense(`Bún bò 24 - ${token}`, members, "chi");
    assert.equal(expense?.amount, amount, token);
    assert.equal(expense.title, "Bún bò 24");
    assert.equal(expense.paidById, "chi");
  }
});

test("Không tạo hóa đơn khi thiếu tiền, sai định dạng hoặc có nhiều số tiền", () => {
  for (const raw of [
    "", "Cafe", "0k", "-50k", "1.2.3tr", "50.00", "10k 20k", "1tr 500k",
    "1,5tr5", "999999999999999999", "50kg", "1tr5000", "20k + 30000đ",
  ]) {
    const result = parseQuickExpense(raw, members, "chi");
    assert.equal(result.expense, null, raw);
    assert.ok(result.error);
  }
});

test("Nhận tên đầy đủ hoặc tên gọi trước 'trả', có dấu hoặc không dấu, ở đầu và cuối câu", () => {
  for (const [raw, id, title] of [
    ["Nguyễn Giang Chi đã trả 120k Trà sữa", "chi", "Trà sữa"],
    ["Trà sữa 120k, nguyen giang chi da tra", "chi", "Trà sữa"],
    ["Cafe Hưng trả 120k", "hung", "Cafe"],
    ["CAFE 120k @Minh Hung TRA", "hung", "CAFE"],
    ["mình trả 120k Cafe", "lan", "Cafe"],
    ["Trà sữa 120k", "lan", "Trà sữa"],
  ]) {
    const { expense } = parseQuickExpense(raw, members, "lan");
    assert.equal(expense?.paidById, id, raw);
    assert.equal(expense.title, title, raw);
  }
});

test("Không tự chọn người trùng tên, không thuộc nhóm hoặc nhiều người trả", () => {
  const group = [
    ...members,
    { userId: "h2", displayName: "Việt Hưng" },
    { userId: "h3", displayName: "Minh Hùng" },
  ];
  for (const raw of [
    "Hưng trả 100k", "minh hung tra 100k", "100k Tuấn trả",
    "Chi trả 100k Anh trả", "100k trả", "100k @Tuấn",
  ]) {
    const result = parseQuickExpense(raw, group, "chi");
    assert.equal(result.expense, null, raw);
    assert.ok(result.error);
  }
  assert.equal(parseQuickExpense("Minh Hưng trả 100k", group, "chi").expense?.paidById, "hung");
  assert.equal(parseQuickExpense("Hùng trả 100k", group, "chi").expense?.paidById, "h3");
  assert.equal(parseQuickExpense("100k", [], "chi").expense, null);
});

test("Chia đều theo danh sách sau 'chia cho', kể cả khi người trả không tham gia", () => {
  const { expense } = parseQuickExpense(
    "Ăn trưa 125.001đ Hưng trả, chia cho mình, Lan Anh và Chi", members, "chi"
  );
  assert.equal(expense?.title, "Ăn trưa");
  assert.equal(expense.paidById, "hung");
  assert.deepEqual(expense.splits, [
    { userId: "chi", amount: 62_500, shares: 1 },
    { userId: "lan", amount: 62_501, shares: 1 },
  ]);
  for (const raw of ["50k chia cho", "50k chia Nam, Chi", "50k chia 2 người", "50k chia Tuấn Hưng"]) {
    assert.equal(parseQuickExpense(raw, members, "chi").expense, null, raw);
  }
});

test("Chia cả nhóm hoặc loại người được nêu sau 'trừ', chặn danh sách rỗng", () => {
  for (const raw of ["Xe 60k chia đều", "Xe 60k chia đều cả nhóm", "Xe 60k chia deu cho ca nhom"]) {
    const { expense } = parseQuickExpense(raw, members, "chi");
    assert.equal(expense?.title, "Xe");
    assert.equal(expense.splits.length, 3);
  }
  for (const raw of ["Xe 60k trừ Anh", "Xe 60k chia đều cả nhóm, trừ Lan Anh"]) {
    const { expense } = parseQuickExpense(raw, members, "chi");
    assert.equal(expense?.title, "Xe");
    assert.deepEqual(expense.splits.map((s) => s.userId), ["chi", "hung"]);
  }
  for (const raw of ["60k trừ Chi, Hưng, Anh", "60k trừ Tuấn", "60k trừ"]) {
    assert.equal(parseQuickExpense(raw, members, "chi").expense, null);
  }
});

test("Khi chia số lẻ, các phần không âm và chênh tối đa một đồng", () => {
  const group = [...members, { userId: "huy", displayName: "Quốc Huy" }];
  const { expense } = parseQuickExpense("10.002đ", group, "chi");
  assert.deepEqual(expense?.splits.map((s) => s.amount).sort(), [2500, 2500, 2501, 2501]);
  const small = parseQuickExpense("2đ", group, "chi");
  assert.deepEqual(small.expense?.splits.map((s) => s.amount).sort(), [0, 0, 1, 1]);
});

test("Dùng tên mặc định khi câu chỉ có số tiền và người trả", () => {
  const { expense } = parseQuickExpense("50k Hưng trả", members, "chi");
  assert.equal(expense?.title, "Hóa đơn");
  assert.equal(expense.paidById, "hung");
});

test("Dấu câu và cách viết tiền thông dụng không thay đổi người trả hay tên món", () => {
  for (const [raw, amount] of [
    ["Trà đá 10.000 đồng, Hưng trả.", 10_000],
    ["Tra da 1tr50k, Hung tra!", 1_050_000],
    ["Trà đá 1tr500k, Hưng trả", 1_500_000],
    ["Trà đá 50kđ, Hưng trả", 50_000],
    ["Trà đá 50k VND, Hưng trả", 50_000],
  ] as const) {
    const { expense } = parseQuickExpense(raw, members, "chi");
    assert.equal(expense?.paidById, "hung", raw);
    assert.equal(expense.amount, amount, raw);
    assert.equal(expense.title, raw.startsWith("Tra da") ? "Tra da" : "Trà đá", raw);
  }
});
