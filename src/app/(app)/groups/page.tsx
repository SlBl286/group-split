import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { formatVND, formatDate, getInitials } from "@/lib/utils/format";
import { calculateDebts } from "@/lib/debt-calculator";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Plus, Users, ChevronRight, Crown, ArrowDownLeft, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export const metadata = {
  title: "Nhóm của tôi - GroupSplit",
};

export default async function GroupsPage() {
  const session = await auth();
  const userId = session!.user.id!;

  let memberships: any[] = [];
  try {
    memberships = await prisma.groupMember.findMany({
      where: { userId, NOT: { isLeft: true } },
      include: {
        group: {
          include: {
            owner: true,
            members: { include: { user: true } },
            expenses: {
              where: { status: "APPROVED" },
              include: { splits: true },
            },
            settlements: { where: { isConfirmed: true } },
            fundAllocations: true,
          },
        },
      },
      orderBy: { joinedAt: "desc" },
    });
  } catch (err) {
    console.error("[GroupsPage] Fallback query without isLeft:", err);
    try {
      memberships = await prisma.groupMember.findMany({
        where: { userId },
        include: {
          group: {
            include: {
              owner: true,
              members: { include: { user: true } },
              expenses: {
                where: { status: "APPROVED" },
                include: { splits: true },
              },
              settlements: { where: { isConfirmed: true } },
              fundAllocations: true,
            },
          },
        },
        orderBy: { joinedAt: "desc" },
      });
    } catch (e) {
      memberships = [];
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Nhóm chi tiêu</h1>
          <p className="text-muted-foreground text-sm">
            {memberships.length} nhóm đang tham gia
          </p>
        </div>
        <Button asChild className="gap-1.5 font-semibold shrink-0">
          <Link href="/groups/new">
            <Plus className="h-4 w-4" />
            <span>Tạo nhóm</span>
          </Link>
        </Button>
      </div>

      {memberships.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center py-16 text-center">
            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <Users className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-base mb-1.5">Chưa có nhóm nào</h3>
            <p className="text-sm text-muted-foreground mb-6 max-w-xs">
              Tạo nhóm mới hoặc dùng link mời từ bạn bè để bắt đầu theo dõi chi tiêu chung.
            </p>
            <Button asChild>
              <Link href="/groups/new">Tạo nhóm đầu tiên</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {memberships.map(({ group, role }: any) => {
            const approvedExpenses = group.expenses || [];
            const totalSpend = approvedExpenses.reduce(
              (sum: number, e: any) => sum + e.amount,
              0
            );
            const isOwner = role === "OWNER";
            const activeMembers = (group.members || []).filter(
              (m: any) => m.isLeft !== true
            );
            const activeMembersCount = activeMembers.length;

            // Tính số dư hiện tại của người dùng trong nhóm
            let myBalance = 0;
            try {
              const { balances } = calculateDebts(
                approvedExpenses,
                group.members || [],
                group.settlements || [],
                group.ownerId,
                group.fundAllocations || []
              );
              myBalance = balances.find((b) => b.userId === userId)?.balance ?? 0;
            } catch {
              myBalance = 0;
            }

            const isPositive = myBalance > 0.01;
            const isNegative = myBalance < -0.01;

            return (
              <Link key={group.id} href={`/groups/${group.id}`} className="group block animate-enter">
                <Card className="h-full card-interactive hover:border-primary/40">
                  <CardContent className="p-5 flex flex-col justify-between h-full gap-4">
                    {/* Group identity */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="h-11 w-11 border border-border/70 rounded-2xl shrink-0">
                          {group.avatar && (
                            <AvatarImage
                              src={group.avatar}
                              alt={group.name}
                              className="object-cover rounded-2xl"
                            />
                          )}
                          <AvatarFallback className="bg-primary/10 text-primary text-sm font-bold rounded-2xl">
                            {getInitials(group.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <h2 className="font-semibold text-base text-foreground truncate group-hover:text-primary transition-colors">
                            {group.name}
                          </h2>
                          {group.description ? (
                            <p className="text-xs text-muted-foreground truncate mt-0.5">
                              {group.description}
                            </p>
                          ) : (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {activeMembersCount} thành viên · Tạo {formatDate(group.createdAt)}
                            </p>
                          )}
                        </div>
                      </div>
                      {isOwner && (
                        <Badge
                          variant="secondary"
                          className="shrink-0 gap-1 text-[11px] font-medium"
                        >
                          <Crown className="h-3 w-3 text-pending" />
                          Trưởng nhóm
                        </Badge>
                      )}
                    </div>

                    {/* User's live balance in group */}
                    <div className="rounded-2xl bg-muted/50 px-4 py-3 flex items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <p className="text-[11px] font-medium text-muted-foreground">
                          {isPositive
                            ? "Bạn được nhận lại"
                            : isNegative
                            ? "Bạn cần thanh toán"
                            : "Số dư của bạn"}
                        </p>
                        <p
                          className={`text-base font-bold tnum ${
                            isPositive
                              ? "text-positive"
                              : isNegative
                              ? "text-negative"
                              : "text-foreground"
                          }`}
                        >
                          {isPositive
                            ? `+${formatVND(myBalance)}`
                            : isNegative
                            ? `-${formatVND(Math.abs(myBalance))}`
                            : "Đã hạch toán sạch"}
                        </p>
                      </div>
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          isPositive
                            ? "bg-positive/12 text-positive"
                            : isNegative
                            ? "bg-negative/12 text-negative"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {isPositive ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : isNegative ? (
                          <ArrowUpRight className="h-4 w-4" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                      </div>
                    </div>

                    {/* Footer stats */}
                    <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border/50">
                      <div className="flex items-center gap-3 tnum">
                        <span>{activeMembersCount} thành viên</span>
                        <span>·</span>
                        <span>Tổng chi {formatVND(totalSpend)}</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
