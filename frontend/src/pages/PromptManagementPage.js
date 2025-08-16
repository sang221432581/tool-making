import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { getSubjects, getAssignmentsDB, createAssignment, updateAssignment, deleteAssignment } from '../api';
import './PromptManagementPage.css';
import { toast } from 'react-toastify';

function PromptManagementPage() {
    const [subjects, setSubjects] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [selectedAssignment, setSelectedAssignment] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({ id: null, name: '', assignment_id_str: '', description: '', prompt_content: '', subject_id: '' });
    const [isAddingNew, setIsAddingNew] = useState(false);

    // NEW: State để quản lý trạng thái expand/collapse của cây
    const [expandedSubjects, setExpandedSubjects] = useState({});

    const fetchData = useCallback(() => {
        setIsLoading(true);
        Promise.all([getAssignmentsDB(), getSubjects()])
            .then(([assignmentsRes, subjectsRes]) => {
                setAssignments(assignmentsRes.data);
                setSubjects(subjectsRes.data);
            })
            .catch(() => toast.error('Không thể tải dữ liệu.'))
            .finally(() => setIsLoading(false));
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleSelectAssignment = (assignment) => {
        setSelectedAssignment(assignment);
        setIsAddingNew(false);
        setFormData({ id: assignment.id, name: assignment.name, assignment_id_str: assignment.assignment_id_str, description: assignment.description || '', prompt_content: assignment.prompt_content || '', subject_id: assignment.subject.id });
    };
    
    const handleAddNewClick = () => {
        if (subjects.length === 0) { toast.warn("Vui lòng tạo ít nhất một môn học trước!"); return; }
        setSelectedAssignment(null);
        setIsAddingNew(true);
        setFormData({ id: null, name: '', assignment_id_str: '', description: '', prompt_content: '', subject_id: '' });
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.subject_id) { toast.warn("Vui lòng chọn một môn học."); return; }
        setIsLoading(true);
        const fullAssignmentData = { name: formData.name, assignment_id_str: formData.assignment_id_str, description: formData.description, subject_id: parseInt(formData.subject_id), prompt_content: formData.prompt_content };
        try {
            if (isAddingNew) {
                await createAssignment(fullAssignmentData);
                toast.success("Tạo assignment mới thành công!");
            } else {
                await updateAssignment(selectedAssignment.id, fullAssignmentData);
                toast.success("Cập nhật assignment thành công!");
            }
            fetchData();
            // Đóng form sau khi thêm mới thành công
            if(isAddingNew) setIsAddingNew(false);
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Có lỗi xảy ra.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleDelete = async (assignmentId) => {
        if (window.confirm('Bạn có chắc muốn xóa assignment này?')) {
            try {
                await deleteAssignment(assignmentId);
                toast.success("Xóa assignment thành công.");
                fetchData();
                setSelectedAssignment(null);
            } catch (err) {
                toast.error('Lỗi khi xóa.');
            }
        }
    }

    // NEW: Hàm để bật/tắt hiển thị assignment của một môn học
    const toggleSubject = (subjectName) => {
        setExpandedSubjects(prev => ({
            ...prev,
            [subjectName]: !prev[subjectName]
        }));
    };

    // MODIFIED: Dùng useMemo để nhóm các assignment, tối ưu hiệu năng
    const groupedAssignments = useMemo(() => {
        return assignments.reduce((acc, curr) => {
            const subjectName = curr.subject.name;
            if (!acc[subjectName]) acc[subjectName] = [];
            acc[subjectName].push(curr);
            return acc;
        }, {});
    }, [assignments]);

    return (
        <div className="page-container">
            <div className="list-panel">
                <h2>Assignments</h2>
                <button onClick={handleAddNewClick} className="add-new-btn">Thêm Assignment Mới</button>
                
                {/* MODIFIED: Render danh sách theo dạng cây */}
                <div className="tree-view-list">
                    {Object.keys(groupedAssignments).sort().map(subjectName => (
                        <div key={subjectName} className="tree-node">
                            <div className="subject-node" onClick={() => toggleSubject(subjectName)}>
                                <span className="tree-caret">{expandedSubjects[subjectName] ? '▼' : '►'}</span>
                                {subjectName}
                            </div>
                            {expandedSubjects[subjectName] && (
                                <ul className="assignment-list student-list">
                                    {groupedAssignments[subjectName].map(a => (
                                        <li 
                                            key={a.id} 
                                            onClick={() => handleSelectAssignment(a)} 
                                            className={selectedAssignment?.id === a.id ? 'active' : ''}
                                        >
                                           {a.name}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    ))}
                </div>
            </div>
            <div className="editor-panel">
                {isAddingNew ? <h2>Tạo Assignment Mới</h2> : selectedAssignment ? <h2>Chỉnh Sửa: {selectedAssignment.name}</h2> : <p>Chọn một assignment từ danh sách hoặc tạo mới.</p>}
                
                {(selectedAssignment || isAddingNew) && (
                    <form onSubmit={handleSubmit}>
                        <h4>Thông tin Assignment</h4>
                        <div className="form-group"><label>Thuộc Môn Học</label><select value={formData.subject_id} onChange={e => setFormData({...formData, subject_id: e.target.value})} required><option value="">-- Chọn Môn Học --</option>{subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
                        <div className="form-group"><label>Tên Assignment</label><input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required/></div>
                        <div className="form-group"><label>Assignment ID (cho thư mục)</label><input type="text" value={formData.assignment_id_str} onChange={e => setFormData({...formData, assignment_id_str: e.target.value})} required/></div>
                        <div className="form-group"><label>Mô tả</label><textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} /></div>
                        <hr/>
                        <h4>Nội dung Prompt Chấm Bài</h4>
                        <div className="form-group"><textarea value={formData.prompt_content} onChange={e => setFormData({...formData, prompt_content: e.target.value})} placeholder="Nhập hướng dẫn chấm bài chi tiết..." style={{minHeight: '200px'}} /></div>
                        <div className="form-actions">
                             <button type="submit" disabled={isLoading}>{isLoading ? 'Đang lưu...' : 'Lưu'}</button>
                            {selectedAssignment && <button type="button" className="delete" onClick={() => handleDelete(selectedAssignment.id)} disabled={isLoading}>Xóa</button>}
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
export default PromptManagementPage;