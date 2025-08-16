import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { getAssignmentsDB, triggerBatchGrade, getGradingResults, getSubjectDetails, exportResultsToExcel } from '../api';
import { toast } from 'react-toastify';

function BatchGradingPage() {
    const [assignments, setAssignments] = useState([]);
    const [selectedAssignment, setSelectedAssignment] = useState(null);
    const [results, setResults] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [expandedSubjects, setExpandedSubjects] = useState({});
    const [logs, setLogs] = useState([]);
    const ws = useRef(null);
    const logConsoleRef = useRef(null);
    const intervalRef = useRef(null);

    const fetchData = useCallback(() => {
        getAssignmentsDB()
            .then(res => setAssignments(res.data))
            .catch(() => toast.error('Lỗi tải dữ liệu assignments.'));
    }, []);

    useEffect(() => {
        fetchData();
        // Thiết lập WebSocket
        const wsUrl = `ws://localhost:8000/api/ws/batch-status`;
        ws.current = new WebSocket(wsUrl);
        ws.current.onopen = () => setLogs(prev => [...prev, {type: 'info', message: 'Đã kết nối tới server log...'}]);
        ws.current.onmessage = (event) => setLogs(prev => [...prev, JSON.parse(event.data)]);
        ws.current.onclose = () => setLogs(prev => [...prev, {type: 'error', message: 'Mất kết nối tới server log.'}]);
        
        return () => {
            if (ws.current) ws.current.close();
            clearInterval(intervalRef.current);
        };
    }, [fetchData]);

     useEffect(() => {
        if (logConsoleRef.current) {
            logConsoleRef.current.scrollTop = logConsoleRef.current.scrollHeight;
        }
    }, [logs]);

    // useEffect(() => {
    //     fetchData();
    //     // Dọn dẹp interval khi component unmount
    //     return () => clearInterval(intervalRef.current);
    // }, [fetchData]);

    const fetchResults = useCallback(async (assignment) => {
        if (!assignment) return;
        setIsLoading(true);
        try {
            const subjectDetailsRes = await getSubjectDetails(assignment.subject.id);
            const enrolledStudents = subjectDetailsRes.data.students;
            if (enrolledStudents.length === 0) {
                setResults([]);
                return;
            }
            const resultsRes = await getGradingResults(assignment.id);
            const resultsMap = new Map(resultsRes.data.map(r => [r.student_id, r]));
            const fullResults = enrolledStudents.map(s => resultsMap.get(s.account) || { student_id: s.account, score: 'Chưa chấm', feedback: '' });
            setResults(fullResults);
        } catch (err) {
            toast.error('Lỗi khi tải kết quả chấm.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleSelectAssignment = useCallback((assignment) => {
        setSelectedAssignment(assignment);
        clearInterval(intervalRef.current); // Dừng auto-refresh cũ khi chọn assignment mới
        fetchResults(assignment);
    }, [fetchResults]);

    const handleBatchGrade = async () => {
    if (!selectedAssignment) return;
    clearInterval(intervalRef.current); // Đã sửa lại đúng tên biến
    try {
        const res = await triggerBatchGrade(selectedAssignment.id);
        toast.success(res.data.message + " Bảng điểm sẽ tự động làm mới sau mỗi 15 giây.");
        // Bắt đầu tự động làm mới bảng kết quả
        intervalRef.current = setInterval(() => {
            fetchResults(selectedAssignment);
        }, 15000);
    } catch (err) {
        toast.error(err.response?.data?.detail || 'Lỗi khi gửi yêu cầu.');
    }
};
    
    const handleExport = () => {
        if (!selectedAssignment) {
            toast.warn("Vui lòng chọn một assignment trước khi xuất báo cáo.");
            return;
        }
        toast.info("Đang chuẩn bị file excel để tải về...");
        exportResultsToExcel(selectedAssignment.id);
    };

    const toggleSubject = (subjectName) => setExpandedSubjects(prev => ({...prev, [subjectName]: !prev[subjectName]}));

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
                <h2>Chọn Assignment</h2>
                <div className="tree-view-list">
                    {Object.keys(groupedAssignments).sort().map(subjectName => (
                        <div key={subjectName} className="tree-node">
                            <div className="subject-node" onClick={() => toggleSubject(subjectName)}>
                                <span className="tree-caret">{expandedSubjects[subjectName] ? '▼' : '►'}</span>
                                {subjectName}
                            </div>
                            {expandedSubjects[subjectName] && (
                                <ul className="assignment-list student-list">
                                    {groupedAssignments[subjectName].map(a => (<li key={a.id} onClick={() => handleSelectAssignment(a)} className={selectedAssignment?.id === a.id ? 'active' : ''}>{a.name}</li>))}
                                </ul>
                            )}
                        </div>
                    ))}
                </div>
            </div>
            <div className="editor-panel">
                {selectedAssignment ? (
                    <>
                        {/* --- Phần trên: Bảng kết quả --- */}
                        <div className="results-container">
                            <h2>Kết Quả Chấm Bài</h2>
                            <h3>{selectedAssignment.name}</h3>
                            <div className="form-actions" style={{ marginBottom: '20px' }}>
                                <button onClick={handleBatchGrade} className="add-new-btn">Chấm Hàng Loạt</button>
                                <button onClick={handleExport} style={{ backgroundColor: '#17a2b8' }}>Export ra Excel</button>
                                <button onClick={() => fetchResults(selectedAssignment)} style={{marginLeft: 'auto'}}>Làm mới</button>
                            </div>
                            
                            {isLoading && !results.length ? <div className="spinner"></div> : (
                                <table className="keys-table">
                                    <thead><tr><th>Account</th><th>Điểm số</th><th>Nhận xét Vắn tắt</th></tr></thead>
                                    <tbody>
                                        {results.map(r => (
                                            <tr key={r.student_id}>
                                                <td>{r.student_id}</td>
                                                <td>{r.score}</td>
                                                <td title={r.feedback}>{r.feedback?.substring(0, 100)}{r.feedback && r.feedback.length > 100 ? '...' : ''}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>

                        {/* --- Phần dưới: Console Log cố định --- */}
                        <div className="log-console-container">
                            <h4 style={{marginTop: '0', marginBottom: '10px'}}>Tiến Trình Chấm Bài (Real-time)</h4>
                            <div ref={logConsoleRef} className="log-console">
                                {logs.map((log, index) => (
                                    <div key={index} className={`log-line log-${log.type || 'info'}`}>
                                        {`[${new Date().toLocaleTimeString()}] ${log.message}`}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </>
                ) : (
                    <div style={{textAlign: 'center', paddingTop: '50px'}}>
                        <h2>Chấm Bài Hàng Loạt</h2>
                        <p>Vui lòng chọn một assignment từ danh sách bên trái để bắt đầu.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default BatchGradingPage;