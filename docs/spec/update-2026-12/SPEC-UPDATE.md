# aaba — Gói yêu cầu nâng cấp & tổng hợp góp ý lớp trưởng

> **Lưu ý quan trọng:** Các ảnh trong thư mục `mockups/` chỉ mang tính **minh họa định hướng UX/UI** để dễ hình dung ý tưởng. Tuyệt đối **không xóa, không làm mất, và không làm suy giảm bất kỳ tính năng hiện có nào** của `aaba` (kể cả những tính năng không xuất hiện trong ảnh minh họa như: ghi điểm cho nhiều học sinh cùng lúc, điểm cộng/trừ, mục Thường dùng, điểm cấp tổ, phân quyền `can()` / `firestore.rules`, Trình chiếu, Xuất dữ liệu cũ, chế độ Sáng/Tối/Accent/Liquid Glass, hay bố cục responsive phone/rail/sidebar).

---

## 1. Bối cảnh & mục tiêu

Gói này tổng hợp góp ý thực tế từ lớp trưởng (thư mục `feedback-goc/`) đã được phân tích và dung hòa với kiến trúc hiện tại của `aaba` (thư mục `mockups/`):

- **Giữ nguyên sức mạnh sẵn có** của app (nhanh, thông minh, phù hợp thao tác điện thoại trong lớp, tôn trọng `CLAUDE.md` và dữ liệu thật đang chạy trên Firestore).
- **Giải quyết 3 nhu cầu lớn của lớp trưởng** ở các màn hình: **Tổng kết**, **Tra cứu học sinh**, và **Ghi điểm**.
- **Sửa kèm một số lỗi UX/UI thực tế** phát hiện khi kiểm thử trực tiếp bản live.

---

## 2. Các hạng mục tính năng cần bổ sung / cải thiện

### A. Trang Tổng kết (`#/tongket`) — Chế độ xem toàn lớp theo Tổ + Xuất Excel
- **Nhu cầu gốc:** Lớp trưởng muốn xem nhanh toàn bộ danh sách thành viên trong lớp chia theo từng Tổ (kéo dọc xuống xem liền mạch), nhìn rõ `Tên | Nội dung (Vi phạm / Cộng điểm, không có thì ghi "Không") | Lí do cụ thể | Điểm`, và xuất được file Excel cho bảng tổng kết tuần.
- **Định hướng thông minh (xem `mockups/02-tong-ket-tuan.png`):**
  - Giữ tổng quan xếp hạng 4 tổ ở phần trên (có thể bấm vào tổ để nhảy/lọc nhanh tới tổ đó) và giữ nguyên nút **Trình chiếu** cũng như các tab `Tuần | Tháng | 3 tháng`.
  - Thêm chế độ / khối xem bảng toàn lớp chia theo tổ, kèm bộ lọc nhanh (ví dụ: xem `Cả lớp` vs. `Chỉ có điểm`, ô tìm tên).
  - Xử lý gọn trường hợp 1 học sinh có nhiều mục trong tuần (cả điểm cộng lẫn điểm trừ) và hiển thị rõ ràng trạng thái `Không` cho bạn không có ghi nhận nào.
  - Bổ sung xuất Excel (`.csv` UTF-8 BOM hoặc `.xlsx` tùy cách phù hợp nhất với kiến trúc zero-deps của repo) cho bảng tổng kết tuần theo từng học sinh/tổ, không làm mất nút xuất hiện có ở `Tháng` / `3 tháng`.

### B. Mục Tra cứu học sinh — Tổng hợp số lần & Lịch sử từ trước → nay
- **Nhu cầu gốc:** Lớp trưởng muốn tra cứu 1 học sinh cụ thể để xem ngay bảng tổng hợp (`Tên | Các vi phạm | Số lần | Chi tiết`) và xem toàn bộ lịch sử vi phạm từ trước đến nay.
- **Định hướng thông minh (xem `mockups/03-tra-cuu-hoc-sinh.png`):**
  - Đặt gọn trong `Tổng kết` (ví dụ tab `Tra cứu`) hoặc vị trí tự nhiên nhất theo cấu trúc điều hướng hiện tại.
  - Hỗ trợ tìm nhanh theo **tên trực tiếp** kết hợp lọc theo **Tổ** và mốc thời gian (`Từ trước → nay`, `Tháng này`, `Tuần này`).
  - Tận dụng hàm truy vấn lịch sử theo học sinh sẵn có trong tầng store (`studentEntries`, truy vấn 1 trường không cần thêm composite index).
  - Hiển thị tóm tắt ngắn (số lần vi phạm, tổng trừ, tổng cộng), bảng gom nhóm theo loại tiêu chí + số lần, và danh sách lịch sử chi tiết theo dòng thời gian (hỗ trợ đảo chiều `Cũ → Mới` / `Mới → Cũ`, hiển thị công bằng cả điểm cộng lẫn điểm trừ).
  - Cân nhắc thêm nút xuất báo cáo/Excel cho riêng học sinh đang tra cứu.

### C. Màn hình Ghi điểm (`#/ghi`) — Bố cục tuần tự dễ hiểu, giữ trọn thao tác nhanh
- **Nhu cầu gốc:** Lớp trưởng thấy luồng ghi điểm hiện tại hơi rối, muốn gom thành biểu mẫu thẳng tắp từ trên xuống dưới: `Tổ → Tên → Vi phạm → Lí do → Ngày`.
- **Định hướng thông minh (xem `mockups/01-ghi-diem-desktop.png` & `mockups/04-ghi-diem-mobile.png`):**
  - Sắp xếp lại luồng nhập liệu theo trình tự trực quan từ trên xuống dưới để người mới dùng nhìn vào hiểu ngay.
  - **Bắt buộc giữ lại các tính năng thông minh hiện có:** chọn **nhiều học sinh cùng lúc** (kèm chọn nhanh cả tổ nếu có), chuyển đổi **Trừ điểm / Cộng điểm**, nhóm **Thường dùng**, chọn số lượng/đơn vị nếu tiêu chí có `perUnit`, và phạm vi cấp tổ (`scope: 'group'`).
  - Ô **Ngày** giữ gọn mặc định `Hôm nay` và chỉ cho đổi ngày khi user có quyền `backdate` (đúng `firestore.rules`).
  - Trên điện thoại ưu tiên vùng chạm to, chọn nhanh bằng 1 tay (chip/grid chạm) thay vì ép dùng dropdown khó bấm.

---

## 3. Các lỗi thực tế phát hiện khi test bản live (nên kiểm tra & xử lý kèm)

1. **Tương phản sidebar khi bật Accent ở chế độ Sáng (`css/appearance.css`):** Rule `html[data-accent] .nav-item:hover` có độ ưu tiên cao hơn `.nav-item[aria-current=page]` nên khi rê chuột vào mục đang chọn ở Light mode, nền đổi sang sáng trong khi chữ vẫn giữ trắng.
2. **Câu tóm tắt trang chủ sai khi 3+ tổ đồng dẫn đầu (`js/views/home.js`):** Hiện chỉ so sánh `ranked[0]` và `ranked[1]`, nên khi 3 tổ đồng 100 điểm vẫn ghi *"Tổ X và Tổ Y đang bằng điểm."*
3. **Banner offline che phần đầu trang & logo (`css/layout.css`):** `.banner` dùng `position: fixed; top: 0` nhưng không đẩy `.nav` và `.main` xuống khi hiện.
4. **Mâu thuẫn hiển thị ở Điểm danh khi chưa điểm danh (`js/attend/day.js`):** Khi chưa có doc điểm danh (`Chưa điểm danh`), vẫn hiển thị to `42/42 có mặt` dễ gây hiểu nhầm.
5. **Một số lỗi nhỏ ở Tổng kết / Trình chiếu:**
   - Bảng tab `Tháng` có cột `Tổng` ngoài cùng bên phải dễ bị cắt nhẹ trên desktop.
   - Dải màu `.ch-side` ở Trình chiếu hở 1 dải trắng 28px dưới đáy do `.ch-box` chừa `--lane`.
   - Kiểm tra lại phím `ArrowRight` trên slide mở đầu Trình chiếu và căn hàng số điểm khi tên lỗi dài.

---

## 4. Cấu trúc gói đính kèm

- `SPEC-UPDATE.md`: Tài liệu tổng hợp này.
- `CLAUDE-PROMPT.xml`: Prompt mẫu dạng XML để gửi trực tiếp vào đoạn chat dự án với Claude.
- `mockups/`: 4 ảnh mô phỏng định hướng giao diện theo phong cách `aaba` Design v2.
- `feedback-goc/`: 4 ảnh góp ý gốc (chat & giấy vẽ tay của lớp trưởng) để đối chiếu ngữ cảnh.
