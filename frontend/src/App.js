import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import BatchGradingPage from './pages/BatchGradingPage';
import EnrollmentManagementPage from './pages/EnrollmentManagementPage';
import SubjectManagementPage from './pages/SubjectManagementPage';
import PromptManagementPage from './pages/PromptManagementPage';
import ApiKeyManagementPage from './pages/ApiKeyManagementPage';
import StudentManagementPage from './pages/StudentManagementPage';
import './App.css';

function NavLink({ to, children }) {
    const { pathname } = useLocation();
    return <Link to={to} className={pathname === to ? 'nav-link active' : 'nav-link'}>{children}</Link>;
}

function App() {
    return (
        <Router>
            <div className="App">
                <nav className="app-nav">
                    <h1>Hệ Thống Chấm Bài AI</h1>
                    <div>
                        <NavLink to="/">Chấm Hàng Loạt</NavLink>
                        <NavLink to="/students">Quản Lý Học Viên</NavLink>
                        <NavLink to="/enrollments">Quản Lý Ghi Danh</NavLink>
                        <NavLink to="/subjects">Quản Lý Môn Học</NavLink>
                        <NavLink to="/assignments">Quản Lý Assignment</NavLink>
                        <NavLink to="/keys">Quản Lý API Key</NavLink>
                    </div>
                </nav>
                <ToastContainer position="top-right" autoClose={4000} theme="colored" />
                <main className="app-main">
                    <Routes>
                        <Route path="/" element={<BatchGradingPage />} />
                        <Route path="/students" element={<StudentManagementPage />} />
                        <Route path="/enrollments" element={<EnrollmentManagementPage />} />
                        <Route path="/subjects" element={<SubjectManagementPage />} />
                        <Route path="/assignments" element={<PromptManagementPage />} />
                        <Route path="/keys" element={<ApiKeyManagementPage />} />
                    </Routes>
                </main>
            </div>
        </Router>
    );
}

export default App;