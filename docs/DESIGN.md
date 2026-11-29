# aaba — Design & Terms (authoritative)
Moved here from PROGRESS.md (now docs/history.md). UI copy must follow Terms.

## Terms (authoritative for all future UI copy)
- WEEK MODEL (v3, supersedes the Cycle line below): Tuần = Thứ Bảy 00:00 → hết Thứ Sáu (giờ VN, UTC+7); label "T7 17/10 → T6 23/10"; điểm tính lại từ Điểm khởi đầu mỗi tuần; tuần thuộc tháng của ngày thứ Sáu. Tổng kết = trang #/tongket (Tuần | Tháng | 3 tháng), Tổng kết tuần trước (home). Trình chiếu = reserved name for a future present/slideshow mode of Tổng kết (not built). Nhật ký keeps its name.
- DEPRECATED: Đợt/đợt, Tổng kết đợt (no UI copy; data fields stay dormant).
- Nav/screens: Nhật ký (was Lịch sử) · Ghi điểm (nav, was Ghi) · Thể lệ (was Luật) · Hoạt động gần đây (was Mới nhất)
- Cycle: Đợt/đợt (was Vòng) · Tổng kết đợt (was Chốt vòng; confirm: kết thúc đợt này, lưu bảng xếp hạng, bắt đầu đợt mới, tính lại điểm)
- Access: Mã đăng nhập (was Thẻ mời) · Mã chung của lớp (was QR chung)
- Approval: Chờ xác nhận (was Chờ duyệt) · Xác nhận (was Duyệt) · page "Cần xác nhận"
- Add flow: Thường dùng · Nhóm (was Mảng) · Nội dung (was Mục, item picker). Admin rules: Thể lệ, "Thêm tiêu chí"
- Void: Thu hồi điểm (was Huỷ) · Lý do thu hồi · voided = "Đã thu hồi"
- Score: Điểm khởi đầu (was Điểm nền/gốc) · Điểm cá nhân. Roles: Ban cán sự, Tổ trưởng, Giáo viên, Học sinh, Quản trị.
- QR removed; invites = typed code only (shown 5-5-5-5, copy raw 20 chars; #/join/:code still works but is never advertised).
- Xoá hẳn = xoá vĩnh viễn một dòng ĐÃ THU HỒI (không khôi phục; điểm không đổi). Bổ sung = dòng admin ghi cho ngày đã qua (có addedAt, tag "Bổ sung", "Ghi lúc … bởi …"). Bản sửa = dòng thay thế khi Sửa (có replaces; dòng cũ thu hồi với lý do "Sửa lại"). Ngày xảy ra = ngày của điểm khi ghi bù.
- Keep: Tổ, Chức vụ, Hoàn tác, Ghi tiếp, Quản lý, Công cụ dev, Nội quy/Học tập/Phong trào, seed rule names, "Dán luật bảo mật" (Firestore rules).
## Design v2 (authoritative; supersedes SPEC §4 palette and §5 home)
- Light default (pref stored in localStorage `aaba.theme` = light|dark|auto; auto follows OS; Me has Sáng/Tối/Tự động segmented control; header icon toggles light/dark).
- Neutrals: bg #FBF8F2 · surface #FFFFFF · surface-2 #F3EFE6 · border #EAE4D8 · text #1F2430 · text-2 #6A6F7B. Primary = ink #1F2430 (white text). Accent pencil #FFD23F (ink text): Ghi điểm CTA, logo tile, join button only.
- pos #16A06A / tint #DDF4E8 / text #0D7549 · neg #E5484D / #FDE4E4 / text #C42F35 · warn text #8A5B00 / tint #FFF1CC (text darkened from spec for AA on tint).
- Tổ strong / tint / on: blue #2F5FE3/#E6EDFF/white · green #17835A/#DFF3E8/white · orange #B8500E (was #C75A12, 4.29 failed → 5.01)/#FFEBDD/white · purple #7A47DB/#EEE6FF/white · teal #0E7C8B/#DDF2F5/white · pink #C4326B/#FFE3EE/white · amber #FFC53D/#FFF3CF/ink (9.8) · slate #55637A/#E8ECF2/white. White-on-strong contrast: 5.43, 4.74, 5.01, 5.60, 4.91, 5.23, 6.08 (all ≥4.5).
- Radius 12/16/24, card padding 20, page padding 20/32, body 16, h1 30/700 -0.01em, hero score 60. Cards white+1px border, no tinted fills; shadow only on sheet/toast. Dark = neutral surfaces, tổ tint = surface-2.
## Decisions (Design v2)
- SPEC.md was not in the upload; worked from the task text. "Trừ|Cộng" toggle in Ghi điểm defaults to Trừ and filters rules by sign.
- Per-group "tile" shows the digits in the tổ name (first letter fallback). Greeting uses the last word of the member name.
- entrySheet and admin screens still use chip/pointsChip (inherit tokens; not redesigned). `.btn-accent` and `.seg` are new components.

## Product principle (user, 30/11/2026)
Everything must be easy to see, clear, useful and smart. Prefer one obvious number/action over decoration; show what helps a decision (who, how many, compared to what); remove repeats and noise. Test only common devices (see P06 list).
