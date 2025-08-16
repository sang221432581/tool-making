import React, { useState, useEffect, useCallback } from 'react';
import { getSubjects, getSubjectDetails, enrollStudents, unenrollStudents, getAvailableStudents } from '../api';
import { toast } from 'react-toastify';

function EnrollmentManagementPage() {
    const [subjects, setSubjects] = useState([]);
    const [selectedSubject, setSelectedSubject] = useState(null);
    const [enrolledStudents, setEnrolledStudents] = useState([]);
    const [availableStudents, setAvailableStudents] = useState([]);

    // Tải danh sách các môn học khi component được mount
    const fetchInitialData = useCallback(() => {
        getSubjects().then(res => setSubjects(res.data)).catch(() => toast.error("Lỗi tải môn học."));
    }, []);

    // Tải danh sách sinh viên cho môn học được chọn và danh sách SV có sẵn
    const fetchDetailsForSelectedSubject = useCallback((subject) => {
        if (!subject) {
            setEnrolledStudents([]);
            setAvailableStudents([]);
            return;
        }
        // Gọi 2 API riêng biệt để lấy dữ liệu chính xác
        Promise.all([
            getSubjectDetails(subject.id),      // Lấy SV đã ghi danh vào môn này
            getAvailableStudents()              // Lấy SV chưa ghi danh vào BẤT KỲ môn nào
        ]).then(([subjectDetailsRes, availableStudentsRes]) => {
            setEnrolledStudents(subjectDetailsRes.data.students);
            setAvailableStudents(availableStudentsRes.data);
        }).catch(() => toast.error("Lỗi tải chi tiết ghi danh."));
    }, []);

    useEffect(() => {
        fetchInitialData();
    }, [fetchInitialData]);

    useEffect(() => {
        fetchDetailsForSelectedSubject(selectedSubject);
    }, [selectedSubject]);

    const handleEnroll = (studentId) => {
        if (!selectedSubject) return;
        enrollStudents(selectedSubject.id, [studentId]).then(() => {
            toast.success("Ghi danh thành công");
            // Tải lại dữ liệu cho môn học hiện tại
            fetchDetailsForSelectedSubject(selectedSubject);
        }).catch(() => toast.error("Lỗi khi ghi danh"));
    };
    
    const handleUnenroll = (studentId) => {
        if (!selectedSubject) return;
        unenrollStudents(selectedSubject.id, [studentId]).then(() => {
            toast.success("Hủy ghi danh thành công");
            // Tải lại dữ liệu cho môn học hiện tại
            fetchDetailsForSelectedSubject(selectedSubject);
        }).catch(() => toast.error("Lỗi khi hủy ghi danh"));
    };

    return (
        <div className="page-container">
            <div className="list-panel">
                <h2>Chọn Môn Học</h2>
                <ul className="student-list">
                    {subjects.map(s => <li key={s.id} onClick={() => setSelectedSubject(s)} className={selectedSubject?.id === s.id ? 'active' : ''}>{s.name}</li>)}
                </ul>
            </div>
            <div className="editor-panel">
                <h2>{selectedSubject ? `Ghi danh thủ công cho môn: ${selectedSubject.name}` : "Chọn môn học"}</h2>
                {selectedSubject && (
                    <div>
                        <p>Danh sách bên trái chỉ hiển thị các sinh viên chưa được ghi danh vào bất kỳ môn học nào.</p>
                        <hr/>
                        <div style={{ display: 'flex', gap: '20px' }}>
                            <div style={{ flex: 1 }}>
                                <h3>SV có sẵn ({availableStudents.length})</h3>
                                <ul className="student-list">
                                    {availableStudents.map(s => <li key={s.id}>{s.account} - {s.class_name} <button onClick={() => handleEnroll(s.id)} style={{float:'right'}}>+</button></li>)}
                                </ul>
                            </div>
                            <div style={{ flex: 1 }}>
                                <h3>SV đã ghi danh ({enrolledStudents.length})</h3>
                                <ul className="student-list">
                                     {enrolledStudents.map(s => <li key={s.id}>{s.account} - {s.class_name} <button onClick={() => handleUnenroll(s.id)} className="delete" style={{float:'right'}}>-</button></li>)}
                                </ul>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
export default EnrollmentManagementPage;