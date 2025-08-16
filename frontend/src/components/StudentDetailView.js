// frontend/src/components/StudentDetailView.js
import React, { useState, useEffect, useCallback } from 'react';
import { getStudentAssignments, getSubmission, gradeSubmission } from '../api';
import SubmissionViewer from './SubmissionViewer';
import GradingResult from './GradingResult';

function StudentDetailView({ studentId }) {
    const [assignments, setAssignments] = useState([]);
    const [selectedAssignment, setSelectedAssignment] = useState(null);
    const [submission, setSubmission] = useState(null);
    const [gradingResult, setGradingResult] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchAssignments = async () => {
            if (!studentId) return;
            try {
                setIsLoading(true);
                setError('');
                const response = await getStudentAssignments(studentId);
                setAssignments(response.data);
                // Reset state khi đổi sinh viên
                setSelectedAssignment(null);
                setSubmission(null);
                setGradingResult(null);
            } catch (err) {
                setError(`Không thể tải bài làm cho ${studentId}.`);
            } finally {
                setIsLoading(false);
            }
        };
        fetchAssignments();
    }, [studentId]);

    const handleSelectAssignment = useCallback(async (assignmentId) => {
        setSelectedAssignment(assignmentId);
        setGradingResult(null); // Xóa kết quả cũ
        try {
            setIsLoading(true);
            setError('');
            const response = await getSubmission(studentId, assignmentId);
            setSubmission(response.data);
        } catch (err) {
            setError(`Không thể tải nội dung bài làm ${assignmentId}.`);
            setSubmission(null);
        } finally {
            setIsLoading(false);
        }
    }, [studentId]);

    const handleGrade = async () => {
        if (!selectedAssignment) return;
        try {
            setIsLoading(true);
            setError('');
            const response = await gradeSubmission(studentId, selectedAssignment);
            setGradingResult(response.data);
        } catch (err) {
            const errorMsg = err.response?.data?.detail || `Lỗi khi chấm bài. Hãy chắc chắn đã có prompt cho assignment này.`;
            setError(errorMsg);
            setGradingResult(null);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="detail-view">
            <h3>Bài làm của: {studentId}</h3>
            <div className="assignment-tabs">
                {assignments.map(id => (
                    <button
                        key={id}
                        onClick={() => handleSelectAssignment(id)}
                        className={selectedAssignment === id ? 'active' : ''}
                    >
                        Assignment {id}
                    </button>
                ))}
            </div>

            {error && <p className="error-message">{error}</p>}

            {selectedAssignment && (
                 <div className="submission-area">
                    <button onClick={handleGrade} disabled={isLoading || !submission}>
                        {isLoading ? 'Đang chấm...' : 'Chấm bằng AI'}
                    </button>
                    
                    <div className="content-columns">
                        <div className="submission-content">
                            <h4>Nội dung bài làm</h4>
                            {submission ? <SubmissionViewer files={submission} /> : <p>Đang tải...</p>}
                        </div>
                        <div className="grading-result-content">
                             <h4>Kết quả chấm</h4>
                            {isLoading && <div className="spinner"></div>}
                            {gradingResult ? <GradingResult result={gradingResult} /> : <p>Chưa có kết quả.</p>}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default StudentDetailView;