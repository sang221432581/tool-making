import asyncio
from contextlib import contextmanager
import os
import json

import logging
import nbformat
from pathlib import Path
from typing import List
from fastapi import APIRouter, Depends, HTTPException, WebSocket, status, UploadFile, File, BackgroundTasks
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload, selectinload
from sqlalchemy.exc import IntegrityError
from datetime import datetime
import pandas as pd
from io import BytesIO

from ..models import schemas
from ..models.database import SessionLocal, Subject, Assignment, ApiKey, GradingResult, Student, get_db, student_subject_association
from ..core.gemini import grade_submission_with_gemini
from ..core.websocket_manager import manager

class Config:
    PROJECT_ROOT = Path(__file__).parent.parent.parent
    SUBMISSIONS_BASE_DIR = str(PROJECT_ROOT / 'student_submissions')
    API_KEY_MASK_LENGTH = 4

router = APIRouter(prefix="/api")
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@contextmanager
def background_db_session():
    """Context manager for database sessions in background tasks."""
    db = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

# --- Helper Functions ---
def mask_key_value(key_obj: ApiKey) -> schemas.ApiKey:
    key_value = key_obj.key_value
    mask_length = 4
    if not key_value or len(key_value) <= mask_length * 2:
        masked = "******"
    else:
        masked = f"{key_value[:mask_length]}...{key_value[-mask_length:]}"
    
    return schemas.ApiKey(
        id=key_obj.id,
        key_value=masked,
        is_active=key_obj.is_active,
        last_used=key_obj.last_used,
        usage_count=key_obj.usage_count
    )

def safe_join(base_dir: str, *paths: str) -> Path:
    base_path = Path(base_dir).resolve()
    full_path = base_path.joinpath(*paths).resolve()
    if not str(full_path).startswith(str(base_path)):
        raise ValueError("Attempted path traversal")
    return full_path

def read_notebook_content(file_path: str) -> str:
    with open(file_path, 'r', encoding='utf-8') as f:
        notebook = nbformat.read(f, as_version=4)
        return "\n".join(
            f"#--- {cell.cell_type.upper()} CELL ---\n{cell.source}\n"
            for cell in notebook.cells
        )
    
def get_submission_content(student_id: str, assignment_id_str: str, db: Session):
    assignment = db.query(Assignment).options(joinedload(Assignment.subject)).filter(Assignment.assignment_id_str == assignment_id_str).first()
    if not assignment or not assignment.subject or not assignment.subject.subject_code:
        return []
    
    subject_code = assignment.subject.subject_code
    submission_dir = os.path.join(Config.SUBMISSIONS_BASE_DIR, subject_code, student_id, assignment_id_str)
    if not os.path.isdir(submission_dir): return []
    
    files = []
    for filename in sorted(os.listdir(submission_dir)):
        content = ""
        try:
            with open(os.path.join(submission_dir, filename), 'r', encoding='utf-8') as f:
                if filename.endswith('.ipynb'):
                    notebook = nbformat.read(f, as_version=4)
                    for cell in notebook.cells: content += f"#--- {cell.cell_type.upper()} CELL ---\n{cell.source}\n\n"
                else: content = f.read()
            files.append({"filename": filename, "content": content})
        except Exception as e:
            files.append({"filename": filename, "content": f"Error reading file: {e}"})
    return files

# --- API Keys ---
@router.post("/keys", response_model=schemas.ApiKey, status_code=status.HTTP_201_CREATED)
def create_api_key(key: schemas.ApiKeyCreate, db: Session = Depends(get_db)):
    db_key = ApiKey(key_value=key.key_value)
    db.add(db_key); db.commit(); db.refresh(db_key)
    return mask_key_value(db_key)

@router.get("/keys", response_model=List[schemas.ApiKey])
def get_api_keys(db: Session = Depends(get_db)):
    keys = db.query(ApiKey).all()
    return [mask_key_value(k) for k in keys]

@router.put("/keys/{key_id}", response_model=schemas.ApiKey)
def update_api_key(key_id: int, key_update: schemas.ApiKeyUpdate, db: Session = Depends(get_db)):
    db_key = db.query(ApiKey).filter(ApiKey.id == key_id).first()
    if not db_key: raise HTTPException(status_code=404, detail="API Key not found")
    db_key.is_active = key_update.is_active
    db.commit(); db.refresh(db_key)
    return mask_key_value(db_key)

@router.delete("/keys/{key_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_api_key(key_id: int, db: Session = Depends(get_db)):
    db_key = db.query(ApiKey).filter(ApiKey.id == key_id).first()
    if not db_key: raise HTTPException(status_code=404, detail="API Key not found")
    db.delete(db_key); db.commit()

# --- API Subjects ---
@router.post("/subjects", response_model=schemas.Subject, status_code=status.HTTP_201_CREATED)
def create_subject(subject: schemas.SubjectCreate, db: Session = Depends(get_db)):
    db_subject = Subject(**subject.dict())
    db.add(db_subject)
    try:
        db.commit(); db.refresh(db_subject)
    except IntegrityError:
        db.rollback(); raise HTTPException(status_code=400, detail="Tên môn học hoặc Mã môn học đã tồn tại.")
    return db_subject

@router.get("/subjects", response_model=List[schemas.Subject])
def get_all_subjects(db: Session = Depends(get_db)):
    return db.query(Subject).order_by(Subject.name).all()

@router.get("/subjects/{subject_id}", response_model=schemas.SubjectWithStudents)
def get_subject_details(subject_id: int, db: Session = Depends(get_db)):
    subject = db.query(Subject).options(selectinload(Subject.students)).filter(Subject.id == subject_id).first()
    if not subject: raise HTTPException(status_code=404, detail="Môn học không tồn tại")
    return subject

@router.put("/subjects/{subject_id}", response_model=schemas.Subject)
def update_subject(subject_id: int, subject_update: schemas.SubjectUpdate, db: Session = Depends(get_db)):
    db_subject = db.query(Subject).filter(Subject.id == subject_id).first()
    if not db_subject: raise HTTPException(status_code=404, detail="Môn học không tồn tại")
    for key, value in subject_update.dict().items(): setattr(db_subject, key, value)
    try:
        db.commit(); db.refresh(db_subject)
    except IntegrityError:
        db.rollback(); raise HTTPException(status_code=400, detail="Tên môn học hoặc Mã môn học đã tồn tại.")
    return db_subject

@router.delete("/subjects/{subject_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_subject(subject_id: int, db: Session = Depends(get_db)):
    db_subject = db.query(Subject).filter(Subject.id == subject_id).first()
    if not db_subject: raise HTTPException(status_code=404, detail="Môn học không tồn tại")
    db.delete(db_subject); db.commit()

# --- API Assignments ---
@router.post("/assignments", response_model=schemas.Assignment, status_code=status.HTTP_201_CREATED)
def create_assignment(assignment: schemas.AssignmentCreate, db: Session = Depends(get_db)):
    db_assignment = Assignment(**assignment.dict())
    db.add(db_assignment); db.commit(); db.refresh(db_assignment)
    return db_assignment

@router.get("/assignments", response_model=List[schemas.Assignment])
def get_all_assignments(db: Session = Depends(get_db)):
    assignments = db.query(Assignment).options(joinedload(Assignment.subject)).order_by(Assignment.assignment_id_str).all()
    return assignments

@router.put("/assignments/{assignment_db_id}", response_model=schemas.Assignment)
def update_assignment(assignment_db_id: int, assignment_update: schemas.AssignmentUpdate, db: Session = Depends(get_db)):
    db_assignment = db.query(Assignment).filter(Assignment.id == assignment_db_id).first()
    if not db_assignment: raise HTTPException(status_code=404, detail="Assignment not found")
    for key, value in assignment_update.dict().items(): setattr(db_assignment, key, value)
    db.commit(); db.refresh(db_assignment)
    return db_assignment

@router.delete("/assignments/{assignment_db_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_assignment(assignment_db_id: int, db: Session = Depends(get_db)):
    db_assignment = db.query(Assignment).filter(Assignment.id == assignment_db_id).first()
    if not db_assignment: raise HTTPException(status_code=404, detail="Assignment not found")
    db.delete(db_assignment); db.commit()

# --- API Students & Enrollment ---
@router.get("/students", response_model=List[schemas.StudentWithSubjects])
def get_all_students(db: Session = Depends(get_db)):
    return db.query(Student).options(selectinload(Student.subjects)).order_by(Student.account).all()

@router.get("/students/available", response_model=List[schemas.StudentSimple])
def get_available_students(db: Session = Depends(get_db)):
    enrolled_student_ids_subquery = db.query(student_subject_association.c.student_id).distinct()
    return db.query(Student).filter(Student.id.notin_(enrolled_student_ids_subquery)).all()

@router.post("/students/import-enrollments", status_code=status.HTTP_201_CREATED)
def import_enrollments_from_excel(exclusive: bool = False, file: UploadFile = File(...), db: Session = Depends(get_db)):
    try:
        df = pd.read_excel(BytesIO(file.file.read()), dtype=str).fillna('')
        if 'account' not in df.columns or 'subject_codes' not in df.columns: raise HTTPException(status_code=400, detail="File Excel phải có cột 'account' và 'subject_codes'.")
        
        all_subject_codes_in_file = set(code.strip() for codes in df['subject_codes'].str.split(',') for code in codes if code.strip())
        subjects_in_db = db.query(Subject).filter(Subject.subject_code.in_(all_subject_codes_in_file)).all()
        subject_map = {s.subject_code: s for s in subjects_in_db}

        for _, row in df.iterrows():
            student_account = str(row['account']).strip()
            if not student_account: continue
            db_student = db.query(Student).filter(Student.account == student_account).first()
            if not db_student:
                db_student = Student(account=student_account, full_name=str(row.get('full_name', '')).strip(), class_name=str(row.get('class_name', '')).strip())
                db.add(db_student); db.flush()
            
            if exclusive: db_student.subjects.clear()
            
            subject_codes_for_student = [code.strip() for code in str(row['subject_codes']).split(',') if code.strip()]
            for code in subject_codes_for_student:
                subject_obj = subject_map.get(code)
                if subject_obj and subject_obj not in db_student.subjects:
                    db_student.subjects.append(subject_obj)
        
        db.commit()
        return {"message": f"Import và xử lý ghi danh cho {len(df)} dòng thành công."}
    except Exception as e:
        db.rollback(); raise HTTPException(status_code=500, detail=f"Lỗi xử lý file: {str(e)}")

@router.post("/subjects/{subject_id}/enroll-students")
def enroll_students_in_subject(subject_id: int, req: schemas.EnrollmentRequest, db: Session = Depends(get_db)):
    subject = db.query(Subject).filter(Subject.id == subject_id).first()
    if not subject: raise HTTPException(status_code=404, detail="Môn học không tồn tại")
    for student_id in req.student_ids:
        student = db.query(Student).filter(Student.id == student_id).first()
        if student and student not in subject.students:
            subject.students.append(student)
    db.commit()
    return {"message": "Ghi danh thành công"}

@router.post("/subjects/{subject_id}/unenroll-students")
def unenroll_students_from_subject(subject_id: int, req: schemas.EnrollmentRequest, db: Session = Depends(get_db)):
    subject = db.query(Subject).filter(Subject.id == subject_id).first()
    if not subject: raise HTTPException(status_code=404, detail="Môn học không tồn tại")
    for student_id in req.student_ids:
        student = db.query(Student).filter(Student.id == student_id).first()
        if student and student in subject.students:
            subject.students.remove(student)
    db.commit()
    return {"message": "Hủy ghi danh thành công"}

# --- WebSocket Endpoint ---
@router.websocket("/ws/batch-status")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except Exception:
        await manager.disconnect(websocket)

# --- Batch Grading & Results ---
# --- Core Batch Grading Logic (background task) ---
async def batch_grade_background_task(assignment_db_id: int):
    logger.info(f"Bắt đầu thực thi tác vụ nền cho assignment ID: {assignment_db_id}")
    REGRADE_STATUSES = ["Chưa nộp bài", "Lỗi chấm", None, ""]
    
    with background_db_session() as db:
        try:
            await manager.broadcast_json({"type": "status", "message": f"Bắt đầu chấm bài cho assignment ID: {assignment_db_id}"})
            
            assignment = db.query(Assignment).options(selectinload(Assignment.subject).selectinload(Subject.students)).filter(Assignment.id == assignment_db_id).first()
            if not (assignment and assignment.subject and assignment.subject.subject_code and assignment.prompt_content):
                logger.error(f"Lỗi: Thiếu thông tin assignment hoặc môn học cho ID {assignment_db_id}.")
                await manager.broadcast_json({"type": "error", "message": "Lỗi: Thiếu thông tin assignment hoặc môn học."})
                return

            logger.info(f"Đã tìm thấy assignment: '{assignment.name}'")
            students_to_grade = assignment.subject.students
            if not students_to_grade:
                logger.warning(f"Không có sinh viên nào được ghi danh vào môn '{assignment.subject.name}'.")
                await manager.broadcast_json({"type": "warning", "message": "Không có sinh viên nào được ghi danh."})
                return

            logger.info(f"Tìm thấy {len(students_to_grade)} sinh viên cần chấm.")
            active_keys = db.query(ApiKey).filter(ApiKey.is_active == True).order_by(ApiKey.last_used).all()
            if not active_keys:
                logger.error("Không có API key nào hoạt động.")
                await manager.broadcast_json({"type": "error", "message": "Lỗi: Không có API key nào hoạt động."})
                return

            logger.info(f"Tìm thấy {len(active_keys)} API key đang hoạt động.")
            key_iterator = iter(active_keys)
            
            total = len(students_to_grade)
            for idx, student in enumerate(students_to_grade, 1):
                student_account = student.account
                
                # --- Cập nhật: Kiểm tra và log rõ ràng hơn ---
                await manager.broadcast_json({"type": "progress", "current": idx, "total": total, "message": f"({idx}/{total}) Đang xử lý: {student_account}"})
                logger.info(f"({idx}/{total}) Đang xử lý sinh viên: {student_account}")
                
                result = db.query(GradingResult).filter_by(student_id=student_account, assignment_db_id=assignment_db_id).first()
                if not result:
                    result = GradingResult(student_id=student_account, assignment_db_id=assignment_db_id)
                    db.add(result)
                
                if result.score not in REGRADE_STATUSES:
                    logger.info(f"-> Bỏ qua {student_account} vì đã có điểm hợp lệ: {result.score}")
                    await manager.broadcast_json({"type": "skip", "message": f"Bỏ qua {student_account} (điểm: {result.score})"})
                    continue

                # --- Cập nhật: Xử lý lỗi PermissionError và logic kiểm tra thư mục ---
                try:
                    submission_dir = safe_join(Config.SUBMISSIONS_BASE_DIR, assignment.subject.subject_code, student_account, assignment.assignment_id_str)
                    if not submission_dir.is_dir():
                        result.score, result.feedback = "Chưa nộp bài", "Không tìm thấy thư mục bài làm"; db.commit()
                        logger.warning(f"-> {student_account}: Chưa nộp bài. Không tìm thấy thư mục '{submission_dir}'.")
                        await manager.broadcast_json({"type": "skip", "message": f"-> {student_account}: Chưa nộp bài."})
                        continue
                        
                except PermissionError as e:
                    # Bắt lỗi quyền truy cập cụ thể
                    logger.error(f"LỖI QUYỀN TRUY CẬP cho {student_account}: {e}. Vui lòng kiểm tra quyền thư mục '{Config.SUBMISSIONS_BASE_DIR}'", exc_info=True)
                    result.score, result.feedback = "Lỗi chấm", f"Lỗi quyền truy cập thư mục: {e}"; db.commit()
                    await manager.broadcast_json({"type": "error", "message": f"Lỗi khi chấm {student_account}: Lỗi quyền truy cập."})
                    continue
                except Exception as e:
                    # Bắt các lỗi khác khi kiểm tra thư mục
                    logger.error(f"Lỗi kiểm tra thư mục cho {student_account}: {e}", exc_info=True)
                    continue

                # --- Cập nhật: Logic chấm bài và xử lý lỗi ---
                try:
                    current_key = next(key_iterator, active_keys[0])
                    logger.info(f"Sử dụng Key ID: {current_key.id} cho sinh viên {student_account}")
                    
                    files_content, filenames = [], []
                    # --- LOGIC ĐỌC ĐỆ QUY ĐƯỢC CẬP NHẬT Ở ĐÂY ---
                    # Dùng rglob('*') để quét tất cả các file trong mọi thư mục con
                    for file_path in sorted(submission_dir.rglob('*')):
                        if file_path.is_file():
                            # Lấy đường dẫn tương đối để giữ lại cấu trúc thư mục
                            relative_path = file_path.relative_to(submission_dir)
                            filenames.append(str(relative_path))
                                
                            try:
                                content = ""
                                if file_path.suffix == '.ipynb':
                                    content = read_notebook_content(str(file_path))
                                else:
                                    # Thêm try-except để bỏ qua các file không thể đọc (vd: file binary)
                                    try:
                                        content = file_path.read_text(encoding='utf-8')
                                    except UnicodeDecodeError:
                                        content = "[File không thể đọc dưới dạng text]"
                                    
                                # Thêm file vào prompt với đường dẫn tương đối
                                files_content.append(f"--- File: {relative_path} ---\n{content}")
                            except Exception as e:
                                files_content.append(f"--- File: {relative_path} ---\nError reading file: {e}")
                    
                    if not files_content:
                        result.score, result.feedback = "Chưa nộp bài", "Không tìm thấy file hợp lệ."; db.commit()
                        logger.warning(f"-> {student_account}: Không có file hợp lệ trong thư mục.")
                        await manager.broadcast_json({"type": "skip", "message": f"-> {student_account}: Chưa nộp bài (Không có file)."})
                        continue
                    
                    full_content = "\n".join(files_content)
                    
                    logger.info(f"Đang gửi yêu cầu chấm tới Gemini API cho {student_account}...")
                    api_response = grade_submission_with_gemini(api_key=current_key.key_value, prompt_content=assignment.prompt_content, submission_content=full_content)
                    
                    result.score = api_response.get("score", "Lỗi chấm")
                    result.feedback = api_response.get("feedback", "Không có nhận xét")
                    result.submission_files = ", ".join(filenames)
                    current_key.last_used = datetime.utcnow()
                    db.commit()
                    logger.info(f"-> Đã chấm và lưu kết quả cho {student_account}. Điểm: {result.score}")
                    await manager.broadcast_json({"type": "graded", "student": student_account, "score": result.score})

                except Exception as e:
                    logger.error(f"Lỗi khi chấm bài cho {student_account}: {e}", exc_info=True)
                    result.score, result.feedback = "Lỗi chấm", f"Lỗi hệ thống: {e}"; db.commit()
                    await manager.broadcast_json({"type": "error", "message": f"Lỗi khi chấm {student_account}"})
                
                await asyncio.sleep(1)
            
            logger.info(f"Hoàn thành tác vụ chấm bài cho assignment ID: {assignment_db_id}")
            await manager.broadcast_json({"type": "complete", "message": "Hoàn thành chấm bài hàng loạt."})

        except Exception as e:
            logger.error(f"Lỗi nghiêm trọng trong tác vụ nền: {e}", exc_info=True)
            await manager.broadcast_json({"type": "error", "message": f"Tác vụ nền thất bại: {str(e)}"})

# --- API Endpoints ---
@router.post("/assignments/{assignment_db_id}/batch-grade", status_code=status.HTTP_202_ACCEPTED)
async def trigger_batch_grade(assignment_db_id: int, background_tasks: BackgroundTasks):
    background_tasks.add_task(batch_grade_background_task, assignment_db_id)
    return {"message": "Đã nhận yêu cầu. Theo dõi tiến trình từ WebSocket."}

@router.get("/assignments/{assignment_db_id}/grading-results", response_model=List[schemas.GradingResult])
def get_grading_results_for_assignment(assignment_db_id: int, db: Session = Depends(get_db)):
    return db.query(GradingResult).filter(GradingResult.assignment_db_id == assignment_db_id).all()

@router.get("/assignments/{assignment_db_id}/export-excel", response_class=StreamingResponse)
def export_grading_results_to_excel(assignment_db_id: int, db: Session = Depends(get_db)):
    assignment = db.query(Assignment).options(selectinload(Assignment.subject).selectinload(Subject.students)).filter(Assignment.id == assignment_db_id).first()
    if not assignment: raise HTTPException(status_code=404, detail="Assignment not found")
    enrolled_students = assignment.subject.students
    results_map = {r.student_id: r for r in db.query(GradingResult).filter(GradingResult.assignment_db_id == assignment.id).all()}
    report_data = [{'Account': s.account, 'Họ và Tên': s.full_name, 'Lớp': s.class_name,
                    'Điểm': results_map.get(s.account).score if results_map.get(s.account) else 'Chưa chấm',
                    'Nhận xét': results_map.get(s.account).feedback if results_map.get(s.account) else ''}
                   for s in enrolled_students]
    df = pd.DataFrame(report_data)
    output = BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Điểm Assignment')
    output.seek(0)
    safe_name = "".join([c if c.isalnum() else "_" for c in assignment.name])
    file_name = f"Bao_cao_diem_{safe_name}.xlsx"
    headers = {'Content-Disposition': f'attachment; filename="{file_name}"'}
    return StreamingResponse(output, headers=headers, media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')