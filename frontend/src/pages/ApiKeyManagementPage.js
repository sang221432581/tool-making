import React, { useState, useEffect, useCallback } from 'react';
import { getApiKeys, addApiKey, updateApiKey, deleteApiKey } from '../api';
import { toast } from 'react-toastify';

function ApiKeyManagementPage() {
    const [keys, setKeys] = useState([]);
    const [newKey, setNewKey] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const fetchKeys = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await getApiKeys();
            setKeys(response.data);
        } catch (err) {
            toast.error('Không thể tải danh sách API keys.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchKeys();
    }, [fetchKeys]);

    const handleAddKey = async (e) => {
        e.preventDefault();
        if (!newKey) {
            toast.warn("Vui lòng nhập một API key.");
            return;
        };
        try {
            await addApiKey(newKey);
            toast.success("Thêm key mới thành công!");
            setNewKey('');
            fetchKeys();
        } catch (err) {
            toast.error('Lỗi khi thêm key mới.');
        }
    };

    const handleToggleActive = async (keyId, currentStatus) => {
        try {
            await updateApiKey(keyId, !currentStatus);
            toast.success("Cập nhật trạng thái key thành công.");
            fetchKeys();
        } catch (err) {
            toast.error('Lỗi khi cập nhật trạng thái key.');
        }
    };
    
    const handleDeleteKey = async (keyId) => {
        if (window.confirm('Bạn có chắc muốn xóa key này?')) {
            try {
                await deleteApiKey(keyId);
                toast.success("Xóa key thành công.");
                fetchKeys();
            } catch (err) {
                toast.error('Lỗi khi xóa key.');
            }
        }
    };

    return (
        <div className="page-container" style={{display: 'block'}}>
            <h2>Quản Lý API Key</h2>
            <form onSubmit={handleAddKey} className="add-key-form">
                <input type="text" value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="Dán API Key mới của Gemini vào đây"/>
                <button type="submit">Thêm Key</button>
            </form>
            <h3>Danh sách Key hiện có</h3>
            {isLoading ? <div className="spinner"></div> : (
                <table className="keys-table">
                    <thead><tr><th>Key (ẩn)</th><th>Trạng thái</th><th>Lần cuối dùng</th><th>Số lần dùng</th><th>Hành động</th></tr></thead>
                    <tbody>
                        {keys.map(key => (
                            <tr key={key.id}>
                                <td><code>{key.key_value}</code></td>
                                <td>{key.is_active ? '✅ Hoạt động' : '❌ Tạm ngưng'}</td>
                                <td>{new Date(key.last_used).toLocaleString()}</td>
                                <td>{key.usage_count}</td>
                                <td className="action-buttons">
                                    <button onClick={() => handleToggleActive(key.id, key.is_active)}>{key.is_active ? 'Tạm ngưng' : 'Kích hoạt'}</button>
                                    <button className="delete" onClick={() => handleDeleteKey(key.id)}>Xóa</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

export default ApiKeyManagementPage;