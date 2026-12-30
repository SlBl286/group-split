import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth-helper";
import { prisma } from "@/lib/prisma";
import { eventEmitter } from "@/lib/events";

// Cập nhật cờ "mặc định loại khỏi cấp quỹ" cho một thành viên trong nhóm.
// Quyền: Trưởng nhóm hoặc Người quản lý quỹ.
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id: groupId } = await params;
    const userId = user.id;

    const group = await prisma.group.findUnique({ where: { id: groupId } });
    if (!group) return NextResponse.json({ error: "Nhóm không tồn tại" }, { status: 404 });

    const isManager = group.ownerId === userId || group.fundManagerId === userId;
    if (!isManager) {
      return NextResponse.json(
        { error: "Chỉ Trưởng nhóm hoặc Người quản lý quỹ mới được cấu hình" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const targetUserId: string = body.userId;
    const exclude: boolean = !!body.exclude;

    if (!targetUserId) {
      return NextResponse.json({ error: "Thiếu thông tin thành viên" }, { status: 400 });
    }

    const member = await prisma.groupMember.findUnique({
      where: { userId_groupId: { userId: targetUserId, groupId } },
    });
    if (!member) {
      return NextResponse.json(
        { error: "Thành viên không thuộc nhóm này" },
        { status: 400 }
      );
    }

    await prisma.groupMember.update({
      where: { userId_groupId: { userId: targetUserId, groupId } },
      data: { excludeFromFund: exclude },
    });

    eventEmitter.emit(`group:${groupId}`, { type: "REFRESH" });

    return NextResponse.json({ userId: targetUserId, excludeFromFund: exclude }, { status: 200 });
  } catch (err: any) {
    console.error("Lỗi cập nhật loại trừ cấp quỹ:", err);
    return NextResponse.json({ error: err.message || "Lỗi máy chủ" }, { status: 500 });
  }
}
