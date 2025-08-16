import axios from 'axios';

const apiClient = axios.create({ baseURL: process.env.REACT_APP_API_URL });

// --- Key APIs ---
export const getApiKeys = () => apiClient.get('/api/keys');
export const addApiKey = (key_value) => apiClient.post('/api/keys', { key_value });
export const updateApiKey = (keyId, isActive) => apiClient.put(`/api/keys/${keyId}`, { is_active: isActive });
export const deleteApiKey = (keyId) => apiClient.delete(`/api/keys/${keyId}`);

// --- Subject APIs ---
export const getSubjects = () => apiClient.get('/api/subjects');
export const getSubjectDetails = (subjectId) => apiClient.get(`/api/subjects/${subjectId}`);
export const createSubject = (data) => apiClient.post('/api/subjects', data);
export const updateSubject = (id, data) => apiClient.put(`/api/subjects/${id}`, data);
export const deleteSubject = (id) => apiClient.delete(`/api/subjects/${id}`);

// --- Assignment APIs ---
export const getAssignmentsDB = () => apiClient.get('/api/assignments');
export const createAssignment = (data) => apiClient.post('/api/assignments', data);
export const updateAssignment = (id, data) => apiClient.put(`/api/assignments/${id}`, data);
export const deleteAssignment = (id) => apiClient.delete(`/api/assignments/${id}`);

// --- Student, Enrollment, and Batch Grading APIs ---
export const getStudentsDB = () => apiClient.get('/api/students');
export const getAvailableStudents = () => apiClient.get('/api/students/available');
export const enrollStudents = (subjectId, studentIds) => apiClient.post(`/api/subjects/${subjectId}/enroll-students`, { student_ids: studentIds });
export const unenrollStudents = (subjectId, studentIds) => apiClient.post(`/api/subjects/${subjectId}/unenroll-students`, { student_ids: studentIds });

export const importEnrollmentsFromFile = (file, exclusive) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post(`/api/students/import-enrollments?exclusive=${exclusive}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
};

export const triggerBatchGrade = (assignmentId) => apiClient.post(`/api/assignments/${assignmentId}/batch-grade`);
export const getGradingResults = (assignmentId) => apiClient.get(`/api/assignments/${assignmentId}/grading-results`);
export const exportResultsToExcel = (assignmentId) => {
    const url = `${process.env.REACT_APP_API_URL}/api/assignments/${assignmentId}/export-excel`;
    window.open(url, '_blank');
};