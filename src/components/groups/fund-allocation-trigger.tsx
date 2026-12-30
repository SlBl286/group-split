"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Coins } from "lucide-react";
import { FundAllocationForm } from "./fund-allocation-form";

interface Member {
  userId: string;
  excludeFromFund?: boolean;
  user: {
    id: string;
    displayName: string;
    avatar: string | null;
  };
}

interface FundAllocationTriggerProps {
  groupId: string;
  members: Member[];
  isFundManager: boolean;
  currentUserId?: string;
}

export function FundAllocationTrigger({
  groupId,
  members,
  isFundManager,
  currentUserId,
}: FundAllocationTriggerProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (!isFundManager) return null;

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        size="lg"
        variant="outline"
        className="gap-1.5 shrink-0 font-semibold rounded-xl border-primary/40 bg-transparent text-primary hover:bg-primary/10 hover:text-primary dark:bg-transparent dark:hover:bg-primary/10 cursor-pointer"
      >
        <Coins className="h-4 w-4" />
        <span>Cấp tiền quỹ</span>
      </Button>

      <FundAllocationForm
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        groupId={groupId}
        members={members}
        currentUserId={currentUserId}
      />
    </>
  );
}
