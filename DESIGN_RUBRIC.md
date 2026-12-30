# Chuẩn Thiết Kế Giao Diện Thực Chiến — VuLuu Education Design Rubric

> Tài liệu quà tặng đính kèm từ **FlowLens — UI Audit & Vibecode Studio**.
> Áp dụng cho website giáo dục, landing page khóa học, portfolio cá nhân và các trang chuyển đổi từ Google Sites lên Cloudflare Pages.

---

## 1. Quy tắc 3 giây đầu tiên (Above-the-Fold)

Người truy cập quyết định **ở lại hay rời đi trong 3 giây đầu tiên**. Màn hình đầu tiên (không cần cuộn) phải trả lời rõ 3 câu hỏi:

1. **Đây là ai / sản phẩm gì?** — Headline `H1` súc tích (6–12 từ), tập trung vào kết quả học viên/khách hàng nhận được, tránh khẩu hiệu chung chung.
2. **Giá trị khác biệt là gì?** — Subheadline (1–2 câu) giải thích rõ đối tượng mục tiêu và lợi ích cụ thể.
3. **Bước tiếp theo là gì?** — Một **CTA chính** nổi bật (màu tương phản cao như Deep Emerald `#047857`) và tối đa một CTA phụ dạng link/outline.

**Lỗi phổ biến cần tránh:**
- Banner ảnh quá cao đẩy toàn bộ nội dung xuống dưới nếp gấp màn hình.
- Đặt 3–4 nút bấm ngang hàng nhau khiến người dùng phân vân (Paradox of Choice).
- Dùng slider tự chạy ở Hero làm giảm tỷ lệ đọc và chậm LCP (Largest Contentful Paint).

---

## 2. Nguyên tắc tinh gọn cây điều hướng (Navigation)

Menu điều hướng tốt là menu **không bắt người dùng phải suy nghĩ**:

- **Tối đa 4–5 mục gốc** trên thanh Header (ví dụ: *Trang chủ · Khóa học · Tài nguyên · Giới thiệu · Liên hệ*).
- **Không lồng quá 2 cấp menu** (tránh mega-menu phức tạp hoặc dropdown 3 tầng trên mobile).
- **Gom nhóm trang phụ vào Footer:** Chính sách bảo mật, Điều khoản, FAQ chi tiết, Liên kết mạng xã hội nên nằm ở chân trang.
- **Nhấn mạnh 1 nút hành động trên Header:** Ví dụ nút *"Đăng ký tư vấn"* hoặc *"Học ngay"* tách biệt bên phải để tạo điểm neo thị giác.
- **Trên Mobile:** Dùng drawer/menu gọn nhẹ, kích thước vùng chạm (tap target) tối thiểu `44×44px`.

---

## 3. Hệ thống khoảng cách, Nhịp điệu thị giác & Typography tiếng Việt

### Hệ thống khoảng cách (Spacing System — Bội số 8px)
- Khoảng cách giữa các Section lớn: `64px – 96px` (`py-16` đến `py-24`) để trang "thở" được.
- Khoảng cách giữa tiêu đề Section và nội dung bên dưới: `24px – 32px` (`mb-6` đến `mb-8`).
- Khoảng cách bên trong Card (padding): `24px – 32px` (`p-6` đến `p-8`), khoảng cách giữa các card (`gap-6`).
- Độ rộng dòng văn bản tối ưu để đọc: `60ch – 72ch` (`max-w-2xl` hoặc `max-w-3xl`).

### Nhịp điệu thị giác (Visual Rhythm)
- Xen kẽ nền sáng (`#FAF9F6` / trắng) với các khối nền trung tính nhẹ (`stone-100` / `emerald-50/40`) để phân tách ý mà không cần nhiều đường viền dày.
- Giới hạn tối đa **3 màu chủ đạo**: 1 màu nền sáng, 1 màu nhấn chính (Emerald / Indigo / Navy), 1 màu điểm nhấn phụ (Amber / Coral) cho badge hoặc highlight.
- Tuân thủ tỷ lệ kích thước chữ rõ ràng: `H1` (`36–48px`) > `H2` (`28–32px`) > `H3` (`20–24px`) > `Body` (`16–18px`, `line-height: 1.65`).

### Cặp Font hỗ trợ dấu tiếng Việt chuẩn
Tránh các font nước ngoài bị lệch dấu thanh (`ă, â, ê, ô, ơ, ư`, dấu hỏi/ngã bị dính nét). Gợi ý 3 cặp font Google Fonts an toàn nhất:
1. **Hiện đại & Giáo dục:** `Be Vietnam Pro` (Heading + Body) + `JetBrains Mono` (Code/Prompt).
2. **Tinh tế & Biên tập:** `Plus Jakarta Sans` (Heading) + `Inter` (Body).
3. **Trang trọng & Học thuật:** `Lora` hoặc `Merriweather` (Heading) + `Be Vietnam Pro` (Body).

---

## 4. Checklist 7 điểm Tối ưu Tốc độ & SEO trước khi deploy Cloudflare Pages

1. **[ ] Thẻ Meta & Open Graph đầy đủ:** Có `<title>` (50–60 ký tự), `<meta name="description">` (140–160 ký tự) và ảnh `og:image` (`1200×630px`) để chia sẻ Facebook/Zalo đẹp.
2. **[ ] Cấu trúc Heading chuẩn duy nhất 1 `<h1>`:** Không nhảy cóc từ `<h1>` xuống `<h4>`; giữ đúng thứ tự `H1 -> H2 -> H3`.
3. **[ ] Tối ưu ảnh & Lazy Loading:** Chuyển ảnh sang `.webp` (dung lượng `< 150KB`), khai báo `width`/`height` tránh nhảy layout (CLS), dùng `loading="lazy"` cho ảnh dưới màn hình đầu.
4. **[ ] Độ tương phản màu đạt chuẩn WCAG AA:** Chữ thường đạt tỷ lệ tương phản tối thiểu `4.5:1` so với nền; tránh chữ xám nhạt trên nền trắng.
5. **[ ] Không chặn render (Render-blocking):** Hạn chế script bên thứ 3 nặng nề; ưu tiên CSS gọn nhẹ và HTML tĩnh phục vụ qua CDN biên (Edge) của Cloudflare.
6. **[ ] Liên kết & Accessibility cơ bản:** Mọi ảnh nội dung đều có `alt` mô tả; nút/link có tên rõ ràng (tránh *"Xem thêm"* chung chung), hỗ trợ điều hướng bàn phím (`focus-visible`).
7. **[ ] Kiểm tra Responsive 3 điểm gãy:** Test kỹ trên màn hình Mobile (`375px`), Tablet (`768px`) và Desktop (`1280px+`) để đảm bảo không tràn ngang (`overflow-x`).

---

*Chúc bạn xây dựng được những sản phẩm web tinh gọn, tốc độ cao và chuyển đổi vượt trội!*
