"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { groupAvatarExtension, groupAvatarTypes } from "@/lib/group-avatar";
import { cn } from "@/lib/utils";

interface GroupAvatarProps {
  src: string | null;
  className?: string;
  editableGroupId?: string;
}

export function GroupAvatar({ src, className, editableGroupId }: GroupAvatarProps) {
  const avatar = (
    <Avatar aria-hidden className={cn("size-11 overflow-hidden rounded-xl after:hidden", className)}>
      {src && <AvatarImage src={src} alt="" className="rounded-none" />}
      <AvatarFallback className="rounded-none bg-primary/10 text-primary">
        <UsersRound className="size-1/2" />
      </AvatarFallback>
    </Avatar>
  );

  if (!editableGroupId) return avatar;
  return <AvatarEditor groupId={editableGroupId}>{avatar}</AvatarEditor>;
}

function AvatarEditor({ groupId, children }: { groupId: string; children: React.ReactNode }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview.url);
  }, [preview]);

  async function selectImage(file?: File) {
    if (!file) return;
    if (!(await groupAvatarExtension(file))) {
      toast.error("Chọn ảnh JPG, PNG, WebP hoặc GIF không quá 5 MB.");
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
      setPreview({ file, url });
    } catch {
      URL.revokeObjectURL(url);
      toast.error("Không đọc được ảnh. Vui lòng chọn ảnh khác.");
    }
  }

  async function save() {
    if (!preview || saving) return;
    setSaving(true);
    const body = new FormData();
    body.append("avatar", preview.file);
    try {
      const response = await fetch(`/api/groups/${groupId}`, { method: "PATCH", body });
      const data = await response.json();
      if (!response.ok || !data.avatar) {
        toast.error(data.error || "Không thể lưu ảnh nhóm.");
        return;
      }
      setPreview(null);
      router.refresh();
      toast.success("Đã đổi ảnh nhóm.");
    } catch {
      toast.error("Không thể lưu ảnh nhóm. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="relative shrink-0 cursor-pointer rounded-xl focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Đổi ảnh đại diện nhóm"
        title="Đổi ảnh đại diện nhóm"
        onClick={() => input.current?.click()}
      >
        {children}
        <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-background">
          <Camera className="size-3" />
        </span>
      </button>
      <input
        ref={input}
        hidden
        type="file"
        accept={groupAvatarTypes}
        onChange={(event) => {
          void selectImage(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <Dialog open={!!preview} onOpenChange={(open) => { if (!open && !saving) setPreview(null); }}>
        <DialogContent className="sm:max-w-sm" showCloseButton={!saving}>
          <DialogHeader>
            <DialogTitle>Đổi ảnh nhóm</DialogTitle>
            <DialogDescription>Ảnh này sẽ hiển thị cho các thành viên trong nhóm.</DialogDescription>
          </DialogHeader>
          {preview && <GroupAvatar src={preview.url} className="mx-auto size-36 rounded-3xl" />}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={() => setPreview(null)}>Hủy</Button>
            <Button type="button" disabled={saving} onClick={save}>{saving ? "Đang lưu…" : "Lưu ảnh"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
