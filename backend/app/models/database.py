from sqlalchemy import create_engine, Column, Integer, String, Text, ForeignKey, Table, UniqueConstraint, Boolean, DateTime
from sqlalchemy.orm import sessionmaker, relationship
from sqlalchemy.ext.declarative import declarative_base
import datetime

DATABASE_URL = "sqlite:///./grading.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Bảng này tạo ra table `student_subject_association`
student_subject_association = Table('student_subject_association', Base.metadata,
    Column('student_id', Integer, ForeignKey('students.id'), primary_key=True),
    Column('subject_id', Integer, ForeignKey('subjects.id'), primary_key=True)
)

# Class này tạo ra table `subjects`
class Subject(Base):
    __tablename__ = "subjects"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, unique=True)
    subject_code = Column(String, unique=True, nullable=True)
    description = Column(Text, nullable=True)
    
    assignments = relationship("Assignment", back_populates="subject", cascade="all, delete-orphan")
    students = relationship("Student", secondary=student_subject_association, back_populates="subjects")

# Class này tạo ra table `students`
class Student(Base):
    __tablename__ = "students"
    id = Column(Integer, primary_key=True, index=True)
    account = Column(String, unique=True, nullable=False, index=True)
    full_name = Column(String, nullable=True)
    class_name = Column(String, nullable=True)
    
    subjects = relationship("Subject", secondary=student_subject_association, back_populates="students")

# --- Các model khác ---
class Assignment(Base):
    __tablename__ = "assignments"
    id = Column(Integer, primary_key=True, index=True)
    assignment_id_str = Column(String, nullable=False, index=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False)
    prompt_content = Column(Text, nullable=True)
    subject = relationship("Subject", back_populates="assignments")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

class ApiKey(Base):
    __tablename__ = "api_keys"
    id = Column(Integer, primary_key=True, index=True)
    key_value = Column(String, unique=True, nullable=False)
    is_active = Column(Boolean, default=True)
    last_used = Column(DateTime, default=datetime.datetime.utcnow)
    usage_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class GradingResult(Base):
    __tablename__ = "grading_results"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(String, nullable=False, index=True)
    assignment_db_id = Column(Integer, ForeignKey("assignments.id"), nullable=False)
    score = Column(String(50))
    feedback = Column(Text)
    submission_files = Column(Text)
    graded_at = Column(DateTime, default=datetime.datetime.utcnow)
    __table_args__ = (UniqueConstraint('student_id', 'assignment_db_id', name='_student_assignment_uc'),)

def create_db_and_tables():
    Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()