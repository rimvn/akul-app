# UX Flow & Design Strategy (Strategic Joy)

## 1. Đầu vào Zero-Friction (The Capture Phase)
- **Hành động tức thì:** Mở app lên là một màn hình đen OLED tối giản với một vòng tròn chờ ở giữa.
- **Single Tap Toggle:** Người dùng chạm 1 lần để thu âm, chạm 1 lần nữa để kết thúc. Không dùng "Nhấn giữ" (Long press) để rảnh tay khi lái xe hoặc đi bộ.
- **Micro-animations:** Nút bấm từ Hình Tròn (Chờ) sẽ biến đổi mượt mà thành Hình Vuông bo góc màu Đỏ (Đang thu âm), tuân theo quy chuẩn thị giác quốc tế.

## 2. Quy tắc an toàn (Edge Cases & Limits)
- **Hard Limit (3 phút):** Để tránh tràn bộ nhớ AI và kiệt pin, app tự động ngắt thu âm sau 3 phút. Ở 30 giây cuối, nút bấm sẽ nhấp nháy đỏ để cảnh báo.
- **Smart Silence Auto-Stop:** Tự động ngắt và xử lý nếu phát hiện người dùng im lặng liên tục trong 10 giây (dành cho trường hợp bỏ điện thoại vào túi nhưng quên bấm Stop).
- **Discard rác:** Nếu AI phát hiện đoạn thu âm chỉ có tiếng ồn hoặc không có nghĩa, nó tự động Hủy (Discard) mà không lưu vào màn hình chính.

## 3. Xử lý âm thầm (The AI Phase)
- **Background Magic:** Trong khi người dùng cất điện thoại đi, AI trên thiết bị (Whisper) ngay lập tức dịch giọng nói thành Text.
- **Phân loại thông minh:** Local LLM phân tích văn bản thô để xem đây là danh sách việc cần làm hay là một ý tưởng. Sau đó tự động cấu trúc lại văn bản (JSON).

## 4. Đầu ra hoàn hảo (The Feed)
- **Minimalist Feed:** Màn hình chính là một luồng (Feed) các thẻ (Cards) được sắp xếp theo thời gian.
- **Các loại thẻ (Card Types):**
  - *Thẻ Task (Công việc):* Danh sách checklist sạch sẽ. Khi tick hoàn thành một việc, sẽ có phản hồi rung (Haptic) và hiệu ứng tick mượt mà.
  - *Thẻ Note (Ý tưởng):* Đoạn văn bản định dạng Typography chuẩn mực.
- **Tương tác vuốt:** Vuốt sang trái để Xóa (với hiệu ứng tan vỡ đẹp mắt giúp xả stress).

## 5. Ngôn ngữ thiết kế (Aesthetic Guidelines)
- **Typography:** Font chữ to, hiện đại, dễ đọc.
- **Colors:** OLED Black (#050505).
- **Haptics & Audio:** Tận dụng triệt để bộ rung (Haptic Engine) để báo hiệu. Âm thanh phản hồi dạng ASMR thư giãn.
