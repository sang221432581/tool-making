// frontend/src/components/SubmissionViewer.js
import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { a11yDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

function SubmissionViewer({ files }) {
    const getLanguage = (filename) => {
        const extension = filename.split('.').pop();
        switch (extension) {
            case 'py': return 'python';
            case 'js': return 'javascript';
            case 'md': return 'markdown';
            case 'ipynb': return 'python';
            default: return 'text';
        }
    };

    return (
        <div className="viewer-container">
            {files.map((file, index) => (
                <div key={index} className="file-view">
                    <h5><code>{file.filename}</code></h5>
                    {getLanguage(file.filename) === 'markdown' ? (
                        <div className="markdown-content">
                             <ReactMarkdown children={file.content} />
                        </div>
                    ) : (
                        <SyntaxHighlighter language={getLanguage(file.filename)} style={a11yDark}>
                            {file.content}
                        </SyntaxHighlighter>
                    )}
                </div>
            ))}
        </div>
    );
}

export default SubmissionViewer;