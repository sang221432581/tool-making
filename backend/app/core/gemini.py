# backend/app/core/gemini.py (Cập nhật)
import google.generativeai as genai
import json

# MODIFIED: Hàm giờ nhận key làm tham số
def grade_submission_with_gemini(api_key: str, prompt_content: str, submission_content: str):
    try:
        # Cấu hình Gemini với key được cung cấp
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel('gemini-2.5-flash')
    except Exception as e:
        print(f"Lỗi khi cấu hình Gemini với key: {e}")
        # Ném lỗi ra ngoài để logic retry có thể bắt được
        raise e

    final_prompt = f"""
    Bạn là một trợ giảng AI chuyên chấm bài tập lập trình. Dựa vào hướng dẫn chấm bài và nội dung bài làm của học viên dưới đây, hãy đưa ra điểm và nhận xét chi tiết.

    --- HƯỚNG DẪN CHẤM BÀI ---
    {prompt_content}

    --- BÀI LÀM CỦA HỌC VIÊN ---
    {submission_content}
    --- HẾT BÀI LÀM ---

    Vui lòng trả về kết quả dưới dạng một chuỗi JSON hợp lệ (valid JSON string) chỉ với hai key là "score" (string) và "feedback" (string). Không thêm bất kỳ văn bản nào khác ngoài chuỗi JSON.
    """

    try:
        response = model.generate_content(final_prompt)
        cleaned_response = response.text.strip().replace("```json", "").replace("```", "").strip()
        result = json.loads(cleaned_response)
        return result
    except Exception as e:
        print(f"Lỗi khi gọi Gemini API hoặc xử lý JSON: {e}")
        # Ném lỗi ra ngoài để logic retry có thể bắt được
        raise e