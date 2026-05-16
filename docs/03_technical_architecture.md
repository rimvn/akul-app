# Technical Architecture

## 1. Nền tảng Ứng dụng (Application Framework)
- **Lựa chọn chính:** **React Native (Expo Bare Workflow)**
- **Lý do:** Cân bằng hoàn hảo giữa tốc độ phát triển Cross-platform (iOS/Android) của một Indie Dev và khả năng can thiệp sâu vào Native C++ để chạy AI cục bộ hiệu năng cao.

## 2. "Trái tim" On-Device AI (Zero Server Costs)
- **Nghe và chép chính tả (Voice-to-Text / ASR):**
  - **Công nghệ lõi:** `Whisper.cpp`
  - **Thư viện kết nối:** `react-native-whisper`
  - **Model:** `whisper-tiny` hoặc `whisper-base` (~70MB - 140MB). Chạy cực mượt và offline hoàn toàn.
- **Bộ não cấu trúc dữ liệu (LLM):**
  - **Công nghệ lõi:** `llama.cpp`
  - **Thư viện kết nối:** `llama.rn` (llama.cpp cho React Native)
  - **Model:** Sử dụng các Small Language Models (SLM) tối ưu cho text formatting: `Qwen2.5-0.5B` hoặc `Phi-3-mini` (Lượng RAM chiếm dụng dưới 2GB, độ phản hồi cực nhanh 1-2s).

## 3. Cơ sở dữ liệu cục bộ (Local Database)
- **Công nghệ:** **WatermelonDB** (hoặc SQLite kết hợp OPFS)
- **Lý do:** Tối ưu hóa cho React Native/Web. Hỗ trợ cơ chế "Observable" (Reactive). Khi AI ngầm xử lý xong 1 ý tưởng và lưu vào DB, giao diện luồng thẻ (Feed) sẽ tự động cập nhật mượt mà không cần load lại màn hình. Thiết kế mặc định là "Offline-first".

## 4. UI & Animation Engine
- **Công nghệ:** **React Native Reanimated** & **React Native Gesture Handler**
- **Lý do:** Đây là chìa khóa để tạo ra "Strategic Joy". Cho phép xây dựng các hiệu ứng vuốt chạm phức tạp, mượt mà ở khung hình 60-120fps mà không bị nghẽn (block) thread của JavaScript.
