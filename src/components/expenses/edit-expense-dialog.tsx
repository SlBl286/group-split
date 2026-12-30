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
import { AddExpenseForm, type InitialExpense } from "@/components/expenses/add-expense-form";
import { Pencil } from "lucide-react";

interface Member {
  userId: string;
  displayName: string;
  avatar?: string | null;
}

interface EditExpenseDialogProps {
  groupId: string;
  currentUserId: string;
  members: Member[];
  initialExpense: InitialExpense;
}

export function EditExpenseDialog({
  groupId,
  currentUserId,
  members,
  initialExpense,
}: EditExpenseDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="xs"
        onClick={() => setOpen(true)}
        className="gap-1 font-medium text-muted-foreground hover:text-foreground hover:bg-accent cursor-pointer"
      >
        <Pencil className="h-3 w-3" />
        Sửa
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Sửa hoá đơn</DialogTitle>
          </DialogHeader>
          {open && (
            <AddExpenseForm
              groupId={groupId}
              members={members}
              currentUserId={currentUserId}
              initialExpense={initialExpense}
              onSuccess={() => {
                setOpen(false);
                router.refresh();
              }}
              onCancel={() => setOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
