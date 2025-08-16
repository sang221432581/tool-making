
🤖 Hệ Thống Chấm Bài Tự Động Bằng AI (AI Grading System)
Một ứng dụng web full-stack được xây dựng để tự động hóa quy trình chấm các bài tập lập trình bằng cách sử dụng sức mạnh của Google Gemini API. Hệ thống cung cấp một môi trường quản lý học thuật hoàn chỉnh, từ việc quản lý môn học, sinh viên, bài tập cho đến việc chấm bài hàng loạt và xuất báo cáo.

✨ Các Tính Năng Chính
👨‍🏫 Quản lý Dữ liệu Học thuật:

Tạo và quản lý Môn học (Subjects).

Tạo và quản lý Bài tập (Assignments) với các Prompt chấm bài chi tiết.

Quản lý danh sách Sinh viên và Lớp học.

✍️ Quản lý Ghi danh Linh hoạt:

Ghi danh sinh viên vào nhiều môn học (quan hệ Nhiều-Nhiều).

Import hàng loạt từ file Excel để tạo và cập nhật danh sách sinh viên cũng như ghi danh họ vào các môn học tương ứng.

Tùy chọn "Ghi đè" (Exclusive) khi import, cho phép thay thế toàn bộ lịch sử ghi danh của sinh viên.

🚀 Chấm Bài Hàng Loạt (Batch Grading):

Chấm điểm cho tất cả sinh viên đã ghi danh trong một môn học chỉ với một cú nhấp chuột.

Quy trình chạy dưới dạng tác vụ nền (background task) để không làm treo giao diện.

Tự động chấm lại các bài bị lỗi hoặc chưa nộp trước đó.

📡 Theo dõi Tiến trình Real-time:

Hiển thị log chi tiết về tiến trình chấm bài theo thời gian thực ngay trên giao diện người dùng thông qua WebSocket.

🔑 Quản lý API Key:

Sử dụng một "bể" nhiều API key của Gemini.

Hệ thống tự động xoay vòng (round-robin) qua các key để phân tán tải và tránh bị giới hạn.

📂 Hỗ trợ Cấu trúc Thư mục Phức tạp:

Tự động đọc đệ quy tất cả các file trong các thư mục con của một bài nộp.

📊 Xuất Báo cáo:

Xuất kết quả điểm và nhận xét của một bài tập ra file Excel để dễ dàng lưu trữ và báo cáo.

🛠️ Công Nghệ Sử Dụng
Backend:

Python 3.10+

FastAPI: Framework web hiệu năng cao.

SQLAlchemy: ORM để làm việc với cơ sở dữ liệu.

Pydantic: Xác thực dữ liệu.

Uvicorn: ASGI server.

Pandas: Xử lý file Excel.

Frontend:

Node.js v16+

React 18+

React Router: Điều hướng trang.

Axios: Gọi API.

React Toastify: Hiển thị thông báo.

Database: SQLite

AI: Google Gemini API

📁 Cấu Trúc Thư Mục
ai-grading-system/
├── backend/   
    ├──student_submissions/ Mã môn hoc trong quan ly mon hoc     # Nơi lưu trữ bài nộp của sinh viên               # Mã nguồn FastAPI
│   ├── app/
│   │   ├── api/
│   │   │   └── endpoints.py
│   │   ├── core/
│   │   │   └── gemini.py
│   │   ├── models/
│   │   │   ├── database.py
│   │   │   └── schemas.py
│   │   └── main.py
│   ├── .env
│   └── requirements.txt
├── frontend/                 # Mã nguồn React
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   │   └── index.js
│   │   ├── pages/
│   │   └── App.js
│   ├── .env
│   └── package.json
🚀 Hướng Dẫn Cài Đặt và Khởi Chạy
1. Chuẩn Bị
Cài đặt Python 3.10+ và Node.js 16+.

Clone repository này về máy.

2. Thiết Lập Backend
Bash

# Di chuyển vào thư mục backend
cd backend

# Tạo và kích hoạt môi trường ảo
python -m venv venv
# Trên Windows: venv\Scripts\activate
# Trên macOS/Linux: source venv/bin/activate

# Cài đặt các thư viện cần thiết
pip install -r requirements.txt

# Tạo file .env và cấu hình (nếu cần)
# SUBMISSIONS_BASE_DIR="../student_submissions"
3. Thiết Lập Frontend
Bash

# Mở một terminal mới, di chuyển vào thư mục frontend
cd frontend

# Cài đặt các thư viện cần thiết
npm install

# Tạo file .env và cấu hình
# REACT_APP_API_URL=http://localhost:8000
4. Thiết Lập Dữ Liệu Ban Đầu
QUAN TRỌNG: Nếu file backend/grading.db đã tồn tại, hãy xóa nó đi để hệ thống tạo lại database mới với cấu trúc chuẩn.

Tạo thư mục student_submissions ở thư mục gốc của dự án.

Tạo các thư mục bài nộp bên trong theo cấu trúc: student_submissions/<Mã Môn Học>/<Account Học Viên>/<Assignment ID>/.

5. Khởi Chạy
Chạy Backend: Trong terminal của backend, chạy lệnh:

Bash

uvicorn app.main:app --reload
Server sẽ chạy tại http://localhost:8000.

Chạy Frontend: Trong terminal của frontend, chạy lệnh:

Bash

npm start
Ứng dụng sẽ tự động mở trong trình duyệt tại http://localhost:3000 (hoặc một cổng khác nếu cổng 3000 đã bận).

📖 Luồng Sử Dụng
Quản lý API Key: Thêm các API key của Google Gemini vào hệ thống.

Quản lý Môn học: Tạo các môn học và điền đầy đủ Mã Môn học.

Quản lý Học viên:

Vào trang "Quản lý Học viên".

Import file Excel chứa danh sách sinh viên và các môn học họ đăng ký (subject_codes).

Quản lý Ghi danh: (Tùy chọn) Vào trang "Quản lý Ghi danh" để thêm/bớt từng sinh viên một cách thủ công.

Quản lý Assignment: Tạo các bài tập tương ứng với từng môn học và soạn thảo Prompt chấm bài chi tiết.

Chấm Hàng Loạt:

Vào trang "Chấm Hàng Loạt".

Chọn một assignment từ cây thư mục.

Nhấn nút "Chấm Hàng Loạt" và theo dõi tiến trình real-time trong console log.

Sau khi hoàn tất, nhấn "Export ra Excel" để lấy báo cáo.