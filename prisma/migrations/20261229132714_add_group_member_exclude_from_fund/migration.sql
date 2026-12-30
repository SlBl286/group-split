-- Thêm cờ loại thành viên khỏi danh sách nhận khi cấp quỹ (mặc định false = vẫn nhận)
ALTER TABLE "GroupMember" ADD COLUMN "excludeFromFund" BOOLEAN NOT NULL DEFAULT false;
