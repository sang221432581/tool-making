// frontend/src/components/StudentList.js
import React from 'react';

function StudentList({ students, selectedStudent, onSelectStudent }) {
    return (
        <ul className="student-list">
            {students.map((student) => (
                <li
                    key={student}
                    className={student === selectedStudent ? 'active' : ''}
                    onClick={() => onSelectStudent(student)}
                >
                    {student}
                </li>
            ))}
        </ul>
    );
}

export default StudentList;