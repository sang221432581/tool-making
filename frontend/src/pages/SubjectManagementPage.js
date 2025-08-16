import React, { useState, useEffect, useCallback } from 'react';
import { getSubjects, createSubject, updateSubject, deleteSubject } from '../api';
import { toast } from 'react-toastify';

function SubjectManagementPage() {
    const [subjects, setSubjects] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isFormVisible, setIsFormVisible] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({ id: null, name: '', subject_code: '', description: '' });

    const fetchSubjects = useCallback(() => {
        setIsLoading(true);
        getSubjects().then(res => setSubjects(res.data)).catch(() => toast.error('Lỗi tải danh sách môn học')).finally(() => setIsLoading(false));
    }, []);

    useEffect(() => {
        fetchSubjects();
    }, [fetchSubjects]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const showAddForm = () => {
        setIsEditing(false);
        setFormData({ id: null, name: '', subject_code: '', description: '' });
        setIsFormVisible(true);
    };

    const showEditForm = (subject) => {
        setIsEditing(true);
        setFormData({ id: subject.id, name: subject.name, subject_code: subject.subject_code || '', description: subject.description || '' });
        setIsFormVisible(true);
    };

    const hideForm = () => setIsFormVisible(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        const subjectData = { name: formData.name, subject_code: formData.subject_code, description: formData.description };
        try {
            if (isEditing) {
                await updateSubject(formData.id, subjectData);
                toast.success(`Đã cập nhật môn học "${subjectData.name}"`);
            } else {
                await createSubject(subjectData);
                toast.success(`Đã tạo môn học "${subjectData.name}"`);
            }
            hideForm();
            fetchSubjects();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Lỗi khi lưu.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Xóa môn học này sẽ xóa tất cả assignment liên quan. Bạn có chắc?')) {
            try {
                await deleteSubject(id);
                toast.success('Đã xóa môn học.');
                fetchSubjects();
            } catch (err) {
                toast.error('Lỗi khi xóa.');
            }
        }
    };

    return (
        <div className="page-container" style={{display: 'block'}}>
            <div>
                <h2>Quản Lý Môn Học</h2>
                {!isFormVisible && <button onClick={showAddForm} className="add-new-btn">Thêm Môn Học Mới</button>}
                {isFormVisible && (
                    <div className="form-container">
                        <h3>{isEditing ? 'Chỉnh Sửa Môn Học' : 'Thêm Môn Học Mới'}</h3>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group"><label>Tên Môn Học</label><input type="text" name="name" value={formData.name} onChange={handleInputChange} required /></div>
                            <div className="form-group"><label>Mã Môn Học (Tùy chọn)</label><input type="text" name="subject_code" value={formData.subject_code} onChange={handleInputChange} /></div>
                            <div className="form-group"><label>Mô Tả (Tùy chọn)</label><textarea name="description" value={formData.description} onChange={handleInputChange} /></div>
                            <div className="form-actions"><button type="submit" disabled={isLoading}>{isLoading ? 'Đang lưu...' : 'Lưu'}</button><button type="button" onClick={hideForm}>Hủy</button></div>
                        </form>
                    </div>
                )}
                <hr />
                <h3>Danh Sách Môn Học</h3>
                <table className="keys-table">
                    <thead><tr><th>Tên Môn Học</th><th>Mã Môn Học</th><th>Mô Tả</th><th>Hành Động</th></tr></thead>
                    <tbody>
                        {subjects.map(s => (
                            <tr key={s.id}>
                                <td>{s.name}</td><td>{s.subject_code}</td><td>{s.description}</td>
                                <td className="action-buttons"><button onClick={() => showEditForm(s)}>Sửa</button><button className="delete" onClick={() => handleDelete(s.id)}>Xóa</button></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
export default SubjectManagementPage;