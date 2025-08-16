import React, { useState, useEffect, useCallback } from 'react';
import { importEnrollmentsFromFile, getStudentsDB } from '../api';
import { toast } from 'react-toastify';

function StudentManagementPage() {
    const [students, setStudents] = useState([]);
    const [selectedFile, setSelectedFile] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isExclusive, setIsExclusive] = useState(false);

    const fetchStudents = useCallback(() => {
        getStudentsDB().then(res => setStudents(res.data)).catch(() => toast.error('Lỗi tải danh sách học viên.'));
    }, []);

    useEffect(() => { fetchStudents(); }, [fetchStudents]);

    const handleUpload = async () => {
        if (!selectedFile) { toast.warn('Vui lòng chọn một file Excel.'); return; }
        setIsLoading(true);
        try {
            const res = await importEnrollmentsFromFile(selectedFile, isExclusive);
            toast.success(res.data.message);
            fetchStudents();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Lỗi khi import file.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="page-container" style={{display: 'block'}}>
            <div>
                <h2>Quản Lý Học Viên & Ghi Danh</h2>
                <h4>Import Danh sách và Ghi danh từ Excel</h4>
                <p>Upload file excel có các cột: <strong>account</strong>, <strong>subject_codes</strong> (bắt buộc, các mã cách nhau bởi dấu phẩy), <strong>full_name</strong>, <strong>class_name</strong>.</p>
                <div className="add-key-form">
                    <input type="file" onChange={e => setSelectedFile(e.target.files[0])} accept=".xlsx, .xls"/>
                    <button onClick={handleUpload} disabled={isLoading}>{isLoading ? 'Đang xử lý...' : 'Upload và Import'}</button>
                </div>
                <div className="form-group" style={{marginTop: '10px', display: 'flex', alignItems: 'center'}}>
                    <input type="checkbox" id="exclusive-enroll" checked={isExclusive} onChange={e => setIsExclusive(e.target.checked)} style={{width: 'auto', marginRight: '10px'}}/>
                    <label htmlFor="exclusive-enroll" style={{marginBottom: '0', fontWeight:'normal'}}>
                        Ghi đè: Xóa toàn bộ lịch sử ghi danh cũ của sinh viên trong file và chỉ áp dụng các môn học mới từ file.
                    </label>
                </div>
                <hr />
                <h3>Danh Sách Toàn Bộ Học Viên ({students.length})</h3>
                 <table className="keys-table">
                    <thead><tr><th>Account</th><th>Họ và Tên</th><th>Lớp</th></tr></thead>
                    <tbody>
                        {students.map(s => (<tr key={s.id}><td>{s.account}</td><td>{s.full_name}</td><td>{s.class_name}</td></tr>))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
export default StudentManagementPage;