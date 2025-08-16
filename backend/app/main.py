from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .api import endpoints
from .models.database import create_db_and_tables
import logging
from logging.handlers import RotatingFileHandler
import sys

def setup_logging():
    """Thiết lập logging để ghi ra file và console."""
    log_formatter = logging.Formatter('%(asctime)s - %(levelname)s - %(name)s - %(message)s')
    
    # 1. Handler để ghi log ra file, giữ lại 5 file gần nhất, mỗi file 5MB
    file_handler = RotatingFileHandler('app.log', maxBytes=5*1024*1024, backupCount=5, encoding='utf-8')
    file_handler.setFormatter(log_formatter)
    
    # 2. Handler để hiển thị log ra console (terminal)
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setFormatter(log_formatter)
    
    # Lấy root logger và thêm cả hai handler vào
    root_logger = logging.getLogger()
    root_logger.setLevel(logging.INFO) # Chỉ ghi log từ mức INFO trở lên
    
    # Xóa các handler cũ nếu có để tránh log bị lặp lại
    if root_logger.hasHandlers():
        root_logger.handlers.clear()
        
    root_logger.addHandler(file_handler)
    root_logger.addHandler(console_handler)

app = FastAPI(title="AI Grading System API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    setup_logging()
    create_db_and_tables()
    logging.info("Hoàn tất khởi tạo ứng dụng.")

app.include_router(endpoints.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to the AI Grading System API"}