export interface QuickMember {
  userId: string;
  displayName: string;
}

function equalSplits(amount: number, members: QuickMember[], payerId: string) {
  // Bù từng đồng từ người trả, tránh dồn chênh lệch vào một người.
  const count = members.length;
  const remainder = amount % count;
  const roundUp = remainder * 2 >= count;
  const share = Math.floor(amount / count) + Number(roundUp);
  const corrections = roundUp ? count - remainder : remainder;
  const start = Math.max(0, members.findIndex((member) => member.userId === payerId));
  return members.map(({ userId }, index) => {
    const offset = (index - start + count) % count;
    const delta = offset < corrections ? (roundUp ? -1 : 1) : 0;
    return { userId, amount: share + delta, shares: 1 };
  });
}

// Một số đứng riêng trong tên (ví dụ "Bún bò 24") không phải giá tiền.
const moneyPattern = /(?<![\p{L}\d.,])(-?\d+(?:[.,]\d+)*)(?:\s*(tr\d{1,3}k?|triệu|trieu|tr|m|nghìn|nghin|ngàn|ngan|k))?(?:\s*(đồng|dong|[đd₫]|vnd))?(?![\p{L}\d]|[.,]\d)/giu;

function readAmount(match: RegExpMatchArray) {
  const [, number, unit = ""] = match;
  if (/^tr\d/i.test(unit)) {
    if (!/^\d+$/.test(number)) return NaN;
    // "1tr5" là 1,5 triệu, còn "1tr5k" là 1 triệu 5 nghìn.
    const thousands = /k$/i.test(unit) ? unit.slice(2, -1) : unit.slice(2).padEnd(3, "0");
    return Number(number) * 1_000_000 + Number(thousands) * 1000;
  }
  if (unit) {
    const scale = /^(k|ng)/i.test(unit) ? 1000 : 1_000_000;
    return Math.round(Number(number.replace(",", ".")) * scale);
  }
  if (!/^(\d+|\d{1,3}([.,])\d{3}(?:\2\d{3})*)$/.test(number)) return NaN;
  return Number(number.replace(/[.,]/g, ""));
}

function clean(text: string) {
  return text.replace(/^[\s,;:–—-]+|[\s,;:–—-]+$/g, "").replace(/\s+/g, " ");
}

function fold(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
}

function findMember(text: string, members: QuickMember[], currentUserId: string) {
  const words = text.split(" ");
  const last = words[words.length - 1].replace(/^@/, "").toLowerCase();
  if (["mình", "tôi", "toi", "tớ"].includes(last)) {
    const member = members.find((m) => m.userId === currentUserId);
    if (member) return { member, length: 1 };
  }

  const matches = members.flatMap((member) => {
    const full = clean(member.displayName.normalize("NFC")).toLowerCase();
    const parts = full.split(" ");
    const suffix = words.slice(-parts.length).join(" ").replace(/^@/, "").toLowerCase();
    if (fold(full) === fold(suffix)) {
      return [{ member, length: parts.length, exact: full === suffix }];
    }
    const short = parts[parts.length - 1];
    if (fold(short) === fold(last)) return [{ member, length: 1, exact: short === last }];
    return [];
  });
  const [best, next] = matches.sort(
    (a, b) => b.length - a.length || Number(b.exact) - Number(a.exact)
  );
  if (!best) return { error: "Không tìm thấy thành viên. Kiểm tra lại tên đã nhập." };
  if (next && next.length === best.length && next.exact === best.exact) {
    return { error: "Có nhiều thành viên trùng tên. Hãy nhập họ tên đầy đủ có dấu." };
  }
  return best;
}

function readParticipants(text: string, members: QuickMember[], currentUserId: string) {
  const split = text.match(/(?:^|[\s,;])(chia(?: (?:đều|deu))?(?: (cho))?|trừ|tru)(?=$|[\s:,])/iu);
  if (!split) return { title: text, participants: members };
  const title = clean(text.slice(0, split.index));
  let list = clean(text.slice(split.index! + split[0].length));
  let exclude = fold(split[1]) === "tru";
  if (!exclude && ((!list && !split[2]) || fold(list) === "ca nhom")) {
    return { title, participants: members };
  }
  const except = list.match(/^(?:(?:cả nhóm|ca nhom)[,\s]+)?(?:trừ|tru)(?=\s|$)/iu);
  if (except) {
    exclude = true;
    list = clean(list.slice(except[0].length));
  }
  const listError = "Nhập tên những người cần " + (exclude ? "loại trừ" : "chia tiền") + ", cách nhau bằng dấu phẩy.";
  if (!list) return { error: listError };
  const ids = new Set<string>();
  for (const entry of list.split(/\s*[,;+&]\s*|\s+(?:và|va)\s+/iu)) {
    const found = findMember(entry, members, currentUserId);
    if (!found.member) return { error: found.error };
    if (found.length !== entry.split(" ").length) return { error: listError };
    ids.add(found.member.userId);
  }
  const participants = members.filter((member) => ids.has(member.userId) !== exclude);
  if (!participants.length) return { error: "Cần ít nhất một người chia tiền." };
  return { title, participants };
}

export function parseQuickExpense(
  raw: string,
  members: QuickMember[],
  currentUserId: string
) {
  const text = raw.trim().normalize("NFC").replace(/\s+/g, " ").replace(/[.!?]+$/, "");
  const [money, extra] = Array.from(text.matchAll(moneyPattern)).filter(
    (match) => match[1].length >= 4 || match[2] || match[3]
  );
  if (!money) return { expense: null, error: "Nhập số tiền, ví dụ 50k." };
  if (extra) return { expense: null, error: "Chỉ nhập một số tiền cho mỗi hóa đơn." };
  const amount = readAmount(money);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return { expense: null, error: "Số tiền không hợp lệ. Ví dụ 50k hoặc 1,5tr." };
  }
  let title = clean(text.slice(0, money.index) + " " + text.slice(money.index + money[0].length));
  // \b của JavaScript không nhận ranh giới sau chữ "ả".
  const [payment, second] = title.matchAll(/(?:^|\s)(?:(?:đã|da) )?(?:trả|(?<=\s)tra)(?=$|[\s,:;-])/giu);
  if (second) return { expense: null, error: "Chỉ nhập một người trả cho mỗi hóa đơn." };
  let payer = members.find((member) => member.userId === currentUserId);
  if (payment) {
    const before = clean(title.slice(0, payment.index));
    const found = findMember(before, members, currentUserId);
    if (!found.member) return { expense: null, error: found.error };
    payer = found.member;
    const prefix = before.split(" ").slice(0, -found.length).join(" ");
    title = clean(prefix + " " + title.slice(payment.index + payment[0].length));
  }
  if (!payer) return { expense: null, error: "Không tìm thấy người trả trong nhóm." };
  const split = readParticipants(title, members, currentUserId);
  if (!split.participants) return { expense: null, error: split.error };
  if (split.title.includes("@")) {
    return { expense: null, error: "Kiểm tra phần nhập thêm. Ví dụ “50k Minh Hưng trả”." };
  }

  return {
    payerName: payer.displayName,
    expense: {
      title: split.title || "Hóa đơn",
      amount,
      paidById: payer.userId,
      splitType: "EQUAL",
      category: "Khác",
      categoryId: null,
      description: "",
      fundingSource: "MEMBER",
      splits: equalSplits(amount, split.participants, payer.userId),
    },
  };
}
