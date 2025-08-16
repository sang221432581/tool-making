from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class ApiKeyBase(BaseModel):
    key_value: str

class SubjectBase(BaseModel):
    name: str
    subject_code: Optional[str] = None
    description: Optional[str] = None

class StudentBase(BaseModel):
    account: str
    full_name: Optional[str] = None
    class_name: Optional[str] = None

class AssignmentBase(BaseModel):
    name: str
    assignment_id_str: str
    description: Optional[str] = None
    subject_id: int
    prompt_content: Optional[str] = None

class GradingResultUpdate(BaseModel):
    score: str
    feedback: str

class ApiKeyCreate(ApiKeyBase): pass
class ApiKeyUpdate(BaseModel): is_active: bool
class SubjectCreate(SubjectBase): pass
class SubjectUpdate(SubjectBase): pass
class AssignmentCreate(AssignmentBase): pass
class AssignmentUpdate(AssignmentBase): pass
class StudentCreate(StudentBase): pass
class StudentUpdate(StudentBase): pass
class EnrollmentRequest(BaseModel): student_ids: List[int]

class ApiKey(ApiKeyBase):
    id: int; is_active: bool; last_used: datetime; usage_count: int
    class Config: from_attributes = True

class Subject(SubjectBase):
    id: int
    class Config: from_attributes = True

class StudentSimple(StudentBase):
    id: int
    class Config: from_attributes = True

class StudentWithSubjects(StudentBase):
    id: int
    subjects: List[Subject] = []
    class Config: from_attributes = True

class SubjectWithStudents(Subject):
    students: List[StudentSimple] = []
    class Config: from_attributes = True

class Assignment(AssignmentBase):
    id: int
    subject: Subject
    class Config: from_attributes = True

class GradingResult(BaseModel):
    id: int; student_id: str; assignment_db_id: int
    score: Optional[str] = None
    feedback: Optional[str] = None
    submission_files: Optional[str] = None
    class Config: from_attributes = True