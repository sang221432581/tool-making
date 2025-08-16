// frontend/src/components/GradingResult.js
import React from 'react';

function GradingResult({ result }) {
    return (
        <div className="result-container">
            <div className="score-badge">
                <strong>Điểm số:</strong> {result.score}
            </div>
            <div className="feedback-box">
                <strong>Nhận xét từ AI:</strong>
                <p>{result.feedback}</p>
            </div>
        </div>
    );
}

export default GradingResult;