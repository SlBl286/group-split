"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AddExpenseForm } from "@/components/expenses/add-expense-form";
import { Plus } from "lucide-react";

interface Member {
  userId: string;
  displayName: string;
  avatar?: string | null;
}

interface AddExpenseDialogProps {
  groupId: string;
  members: Member[];
  currentUserId: string;
  variant?: "button" | "fab";
}

export function AddExpenseDialog({ groupId, members, currentUserId, variant = "button" }: AddExpenseDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      {variant === "fab" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          data-mobile-action=""
          aria-label="Thêm hóa đơn"
          className="fixed bottom-[calc(0.5rem+env(safe-area-inset-bottom))] right-2 lg:bottom-6 lg:right-6 z-45 lg:z-30 flex items-center justify-center size-12 lg:w-auto lg:h-11 lg:px-4.5 rounded-full bg-primary text-primary-foreground shadow-[0_6px_20px_rgba(40,50,35,0.28)] hover:bg-primary/92 hover:shadow-[0_8px_24px_rgba(40,50,35,0.36)] active:scale-95 transition-all duration-150 focus:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 gap-2 group/fab"
        >
          <Plus className="h-5 w-5 md:h-4 md:w-4 stroke-[2.5] transition-transform group-hover/fab:rotate-90 duration-200" />
          <span className="hidden lg:inline text-sm font-semibold tracking-tight">
            Thêm hóa đơn
          </span>
        </button>
      ) : (
        <Button
          size="lg"
          className="gap-1.5 px-2 sm:px-4 font-semibold"
          onClick={() => setOpen(true)}
        >
          <Plus className="h-4 w-4" />
          Tạo hóa đơn
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Thêm hoá đơn</DialogTitle>
          </DialogHeader>
          <AddExpenseForm
            groupId={groupId}
            members={members}
            currentUserId={currentUserId}
            onSuccess={() => {
              setOpen(false);
              router.refresh();
            }}
            onCancel={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
