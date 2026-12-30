export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { formatVND, getInitials, generateInviteUrl } from "@/lib/utils/format";
import { GroupAvatar } from "@/components/groups/group-avatar";
import { calculateDebts } from "@/lib/debt-calculator";
import { GroupRealtimeListener } from "@/components/groups/group-realtime-listener";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import {
  Plus,
  Crown,
  Receipt,
  Users,
  CheckCircle2,
  Clock,
  Settings,
  Coins,
  Wallet,
  BarChart3,
} from "lucide-react";
import { InviteSection } from "@/components/groups/invite-section";
import { AddMemberForm } from "@/components/groups/add-member-form";
import { ExpenseApproveButton } from "@/components/groups/expense-approve-button";
import { SettlementSection } from "@/components/groups/settlement-section";
import { ExpensesList } from "@/components/groups/expenses-list";
import { GroupBalanceSummary } from "@/components/groups/group-balance-summary";
import { FundManagerSettings } from "@/components/groups/fund-manager-settings";
import { FundAllocationTrigger } from "@/components/groups/fund-allocation-trigger";
import { AddExpenseDialog } from "@/components/expenses/add-expense-dialog";
import { FundAllocationsSection } from "@/components/groups/fund-allocations-section";
import { GroupFundSection } from "@/components/groups/group-fund-section";
import { GroupReportSection } from "@/components/groups/group-report-section";
import { MemberQRAction } from "@/components/groups/member-qr-action";
import { GroupSettingsForm } from "@/components/groups/group-settings-form";
import { LeaveGroupCard } from "@/components/groups/leave-group-card";
import { RemoveMemberButton } from "@/components/groups/remove-member-button";
import { DeleteGroupCard } from "@/components/groups/delete-group-card";

const groupTabClass = "h-auto min-h-12 flex-[1_0_23%] flex-col gap-1 rounded-[10px] px-0.5 py-1.5 text-[11px] leading-tight whitespace-normal sm:text-xs md:flex-1 lg:min-h-10 lg:flex-row lg:gap-1.5 lg:text-sm";

async function getGroupDetail(id: string) {
  try {
    return await prisma.group.findUnique({
      where: { id },
      include: {
        owner: true,
        fundManager: true,
        members: {
          include: { user: true },
          orderBy: { joinedAt: "asc" },
        },
        expenses: {
          include: {
            paidBy: true,
            createdBy: true,
            splits: { include: { user: true } },
            categoryRel: true,
          },
          orderBy: { createdAt: "desc" },
        },
        settlements: {
          include: { fromUser: true, toUser: true },
          orderBy: { createdAt: "desc" },
        },
        fundAllocations: {
          include: { fromUser: true, toUser: true },
          orderBy: { date: "desc" },
        },
        fundContributions: {
          include: { user: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });
  } catch (err) {
    console.error("[GroupDetailPage] Fallback query without categoryRel:", err);
    return await prisma.group.findUnique({
      where: { id },
      include: {
        owner: true,
        fundManager: true,
        members: {
          include: { user: true },
          orderBy: { joinedAt: "asc" },
        },
        expenses: {
          include: {
            paidBy: true,
            createdBy: true,
            splits: { include: { user: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        settlements: {
          include: { fromUser: true, toUser: true },
          orderBy: { createdAt: "desc" },
        },
        fundAllocations: {
          include: { fromUser: true, toUser: true },
          orderBy: { date: "desc" },
        },
        fundContributions: {
          include: { user: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const group = await prisma.group.findUnique({ where: { id }, select: { name: true } });
    return { title: group ? `${group.name} - GroupSplit` : "Nhóm - GroupSplit" };
  } catch {
    return { title: "Nhóm - GroupSplit" };
  }
}

export default async function GroupDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  const userId = session!.user.id!;

  const group = await getGroupDetail(id);

  if (!group) notFound();

  const activeMember = group.members.find((m) => m.userId === userId && !m.isLeft);
  if (!activeMember) redirect("/groups");

  const isOwner = group.ownerId === userId;
  const isFundManager =
    group.fundManagerId === userId ||
    (group.fundManagerId === null && group.ownerId === userId);
  const approvedExpenses = group.expenses.filter((e) => e.status === "APPROVED");
  const pendingExpenses = group.expenses.filter((e) => e.status === "PENDING");

  const { debts, balances } = calculateDebts(
    approvedExpenses as any,
    group.members as any,
    group.settlements as any,
    group.ownerId,
    group.fundAllocations as any
  );

  const myBalance = balances.find((b) => b.userId === userId);

  const inviteUrl = generateInviteUrl(group.inviteCode);

  const activeMembersCount = group.members.filter((m) => !m.isLeft).length;

  return (
    <div className="mx-auto min-w-0 max-w-5xl space-y-4 sm:space-y-6">
      <GroupRealtimeListener groupId={id} />
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <GroupAvatar src={group.avatar} editableGroupId={isOwner ? id : undefined} />
          <h1 className="min-w-0 text-xl font-bold leading-tight tracking-tight sm:text-2xl">
            {group.name}
          </h1>
        </div>
        <div className="flex items-center gap-2 max-md:[&>button]:flex-1 max-md:[&>button]:px-2 md:shrink-0">
          <FundAllocationTrigger
            groupId={id}
            isFundManager={isFundManager}
            currentUserId={userId}
            members={group.members.filter((m) => !m.isLeft).map((m) => ({
              userId: m.userId,
              excludeFromFund: m.excludeFromFund,
              user: {
                id: m.user.id,
                displayName: m.user.displayName,
                avatar: m.user.avatar,
              },
            }))}
          />
          <AddExpenseDialog
            groupId={id}
            currentUserId={userId}
            members={group.members.filter((m) => !m.isLeft).map((m) => ({
              userId: m.userId,
              displayName: m.user.displayName,
              avatar: m.user.avatar,
            }))}
          />
        </div>
      </div>

      {/* FAB "Thêm hóa đơn" — mở popup form (thay cho điều hướng sang trang riêng) */}
      <AddExpenseDialog
        variant="fab"
        groupId={id}
        currentUserId={userId}
        members={group.members.filter((m) => !m.isLeft).map((m) => ({
          userId: m.userId,
          displayName: m.user.displayName,
          avatar: m.user.avatar,
        }))}
      />

      {/* Group Balance Summary (Lũy kế & Quỹ nhóm) */}
      <GroupBalanceSummary
        groupId={id}
        ownerId={group.ownerId}
        currentUserId={userId}
        myBalance={myBalance || { userId, balance: 0 }}
        myDebts={debts.filter((d) => d.fromUserId === userId)}
        myClaims={debts.filter((d) => d.toUserId === userId)}
        members={group.members.filter((m) => !m.isLeft) as any}
        settlements={group.settlements as any}
        expenses={approvedExpenses as any}
        fundAllocations={group.fundAllocations as any}
      />

      {/* Main Content Tabs */}
      <Tabs defaultValue="expenses" className="gap-4 sm:gap-5">
        <div>
          <TabsList className="flex w-full flex-wrap gap-1 p-1 group-data-horizontal/tabs:h-auto md:flex-nowrap">
            <TabsTrigger value="expenses" className={groupTabClass}>
              <Receipt className="h-4 w-4" />
              <span className="inline-flex items-center gap-0.5">
                Hóa đơn
                {pendingExpenses.length > 0 && (
                  <Badge variant="destructive" className="absolute top-0 right-0 lg:static lg:ml-0.5 px-1 py-0 text-[10px] tnum">
                    {pendingExpenses.length}
                  </Badge>
                )}
              </span>
            </TabsTrigger>
            <TabsTrigger value="settle" className={groupTabClass}>
              <CheckCircle2 className="h-4 w-4" />
              Trả nợ
            </TabsTrigger>
            <TabsTrigger value="group-fund" className={groupTabClass}>
              <Wallet className="h-4 w-4" />
              Quỹ nhóm
            </TabsTrigger>
            <TabsTrigger value="funds" className={groupTabClass}>
              <Coins className="h-4 w-4" />
              Cấp quỹ
            </TabsTrigger>
            <TabsTrigger value="report" className={groupTabClass}>
              <BarChart3 className="h-4 w-4" />
              Báo cáo
            </TabsTrigger>
            <TabsTrigger value="members" className={groupTabClass}>
              <Users className="h-4 w-4" />
              Thành viên
            </TabsTrigger>
            <TabsTrigger value="settings" className={groupTabClass}>
              <Settings className="h-4 w-4" />
              Cài đặt
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Tab 1: Expenses List */}
        <TabsContent value="expenses" className="space-y-4">
          <ExpensesList
            groupId={id}
            expenses={group.expenses as any}
            settlements={group.settlements as any}
            currentUserId={userId}
            currentUserName={session!.user.name || ""}
            isOwner={isOwner}
            members={group.members
              .filter((m) => !m.isLeft)
              .map((m) => ({ userId: m.userId, displayName: m.user.displayName }))}
          />
        </TabsContent>

        {/* Tab 2: Settlement Section */}
        <TabsContent value="settle" className="space-y-4">
          <SettlementSection
            groupId={id}
            debts={debts}
            currentUserId={userId}
            owner={{
              id: group.owner.id,
              displayName: group.owner.displayName,
              bankName: group.owner.bankName,
              accountNumber: group.owner.accountNumber,
              accountName: group.owner.accountName,
            }}
            members={group.members.filter((m) => !m.isLeft) as any}
            settlements={group.settlements as any}
            expenses={approvedExpenses as any}
            fundManagerId={group.fundManagerId}
            fundAllocations={group.fundAllocations as any}
          />
        </TabsContent>

        {/* Tab 3: Group Fund Section */}
        <TabsContent value="group-fund" className="space-y-4">
          <GroupFundSection
            groupId={id}
            groupName={group.name}
            currentUserId={userId}
            isOwner={isOwner}
            owner={{
              id: group.owner.id,
              displayName: group.owner.displayName,
              bankName: group.owner.bankName,
              accountNumber: group.owner.accountNumber,
              accountName: group.owner.accountName,
            }}
            fundContributions={group.fundContributions as any}
            expenses={approvedExpenses as any}
            members={group.members.filter((m) => !m.isLeft) as any}
          />
        </TabsContent>

        {/* Tab 4: Fund Allocations Section */}
        <TabsContent value="funds" className="space-y-4">
          <FundAllocationsSection
            groupId={id}
            fundAllocations={group.fundAllocations as any}
            members={group.members.filter((m) => !m.isLeft) as any}
            currentUserId={userId}
            isFundManager={isFundManager}
          />
        </TabsContent>

        {/* Tab 5: Report & Statistics Section */}
        <TabsContent value="report" className="space-y-4">
          <GroupReportSection
            groupId={id}
            groupName={group.name}
            members={group.members.filter((m) => !m.isLeft) as any}
            expenses={group.expenses as any}
            isStandalone={false}
          />
        </TabsContent>

        {/* Tab 6: Members Section */}
        <TabsContent value="members" className="space-y-4">
          <Card className="p-0 overflow-hidden">
            <CardHeader className="px-5 pt-5 pb-3 flex flex-row items-center justify-between border-b border-border/60">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                Danh sách thành viên ({activeMembersCount})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 divide-y divide-border/60">
              {group.members.filter((m) => m && !m.isLeft && m.user).map((member) => {
                const memberBalance = balances.find((b) => b.userId === member.userId)?.balance ?? 0;
                const isMemberOwner = member.userId === group.ownerId;
                const isMemberFundManager = group.fundManagerId === member.userId;
                const isPos = memberBalance > 0.01;
                const isNeg = memberBalance < -0.01;

                return (
                  <div
                    key={member.id}
                    className="flex flex-col gap-2 px-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-5 py-3.5 hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="h-10 w-10 border border-border/70 shrink-0">
                        <AvatarImage src={member.user.avatar || undefined} alt={member.user.displayName} className="object-cover" />
                        <AvatarFallback className="bg-muted text-foreground text-xs font-semibold">
                          {getInitials(member.user.displayName)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-semibold text-sm wrap-anywhere">{member.user.displayName}</p>
                          {isMemberOwner && (
                            <Badge variant="secondary" className="gap-1 text-[10px] font-medium shrink-0">
                              <Crown className="h-3 w-3 text-pending" /> Trưởng nhóm
                            </Badge>
                          )}
                          {isMemberFundManager && !isMemberOwner && (
                            <Badge variant="secondary" className="gap-1 text-[10px] bg-primary/10 text-primary border-none shrink-0">
                              Quản lý quỹ
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          @{member.user.username}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pl-13 sm:pl-0 sm:shrink-0">
                      <div className="mr-auto sm:mr-1 sm:text-right">
                        <p
                          className={`text-sm font-semibold tnum ${
                            isPos
                              ? "text-positive"
                              : isNeg
                              ? "text-negative"
                              : "text-muted-foreground"
                          }`}
                        >
                          {isPos
                            ? `+${formatVND(memberBalance)}`
                            : isNeg
                            ? `-${formatVND(Math.abs(memberBalance))}`
                            : "0 đ"}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {isPos ? "Được nhận" : isNeg ? "Cần trả" : "Đã xong"}
                        </p>
                      </div>

                      <MemberQRAction member={member as any} />

                      {isOwner && !isMemberOwner && (
                        <RemoveMemberButton
                          groupId={id}
                          memberUserId={member.userId}
                          memberDisplayName={member.user.displayName}
                          memberBalance={memberBalance}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Mời & Thêm thành viên */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InviteSection inviteUrl={inviteUrl} inviteCode={group.inviteCode} />
            <AddMemberForm groupId={id} />
          </div>
        </TabsContent>

        {/* Tab 4: Settings Section */}
        <TabsContent value="settings" className="space-y-4">
          {/* Cấu hình Quản lý quỹ */}
          {isOwner && (
            <FundManagerSettings
              groupId={id}
              currentFundManagerId={group.fundManagerId}
              members={group.members.filter((m) => !m.isLeft) as any}
            />
          )}

          {/* Cài đặt Nhóm */}
          {isOwner && (
            <GroupSettingsForm
              group={{ id, name: group.name, description: group.description, avatar: group.avatar }}
            />
          )}

          {/* Thẻ Giải tán / Xoá nhóm (cho Trưởng nhóm) hoặc Rời nhóm (cho thành viên) */}
          {isOwner ? (
            <DeleteGroupCard groupId={id} groupName={group.name} />
          ) : (
            <LeaveGroupCard groupId={id} groupName={group.name} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
