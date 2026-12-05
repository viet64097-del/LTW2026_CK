import React, { useEffect, useState } from 'react';
import { adminApi } from '../../api/adminApi';

export default function ManageCategoriesTab() {
  const [categories, setCategories] = useState([]);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [changeError, setChangeError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    adminApi.getCategories(controller.signal)
      .then(({ data }) => {
        if (!controller.signal.aborted) setCategories(data);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setLoadError(error.response?.data?.message || 'Không tải được danh sách loại món.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const runChange = async (change, fallbackMessage) => {
    setChangeError('');
    setSaving(true);
    try {
      await change();
    } catch (error) {
      setChangeError(error.response?.data?.message || fallbackMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = (e) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    return runChange(async () => {
      const { data } = await adminApi.createCategory(trimmed);
      setCategories((previous) => [...previous, data]);
      setNewName('');
    }, 'Không thêm được loại món.');
  };

  const handleStartEdit = (cat) => {
    setEditingId(cat._id);
    setEditingName(cat.name);
  };

  const handleSaveEdit = (id) => {
    const trimmed = editingName.trim();
    if (!trimmed) return;

    return runChange(async () => {
      const { data } = await adminApi.updateCategory(id, trimmed);
      setCategories((previous) => previous.map((category) => category._id === id ? data : category));
      setEditingId(null);
      setEditingName('');
    }, 'Không sửa được loại món.');
  };

  const handleDelete = (cat) => {
    if (!window.confirm(`Bạn có chắc muốn xóa loại món "${cat.name}"?`)) return;

    return runChange(async () => {
      await adminApi.deleteCategory(cat._id);
      setCategories((previous) => previous.filter((category) => category._id !== cat._id));
    }, 'Không xóa được loại món.');
  };

  if (loading) return <p role="status">Đang tải loại món…</p>;
  if (loadError) return <p role="alert">{loadError}</p>;

  return (
    <div>
      {changeError && <p role="alert">{changeError}</p>}
      {saving && <p role="status">Đang lưu thay đổi…</p>}
      <form onSubmit={handleAdd} style={styles.addForm}>
        <input
          type="text"
          aria-label="Tên loại món mới"
          placeholder="Nhập tên loại món mới (vd: Đồ uống, Món chay...)"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          style={styles.input}
          disabled={saving}
          required
        />
        <button type="submit" disabled={saving} style={styles.addBtn}>
          + Thêm loại món
        </button>
      </form>

      <div style={styles.tableWrap}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={{ ...styles.th, width: '70px' }}>STT</th>
              <th style={styles.th}>Tên loại món</th>
              <th style={{ ...styles.th, width: '200px', textAlign: 'right' }}>Hành động</th>
            </tr>
          </thead>
          <tbody>
            {categories.length === 0 && (
              <tr><td colSpan={3} style={styles.td}>Chưa có loại món nào.</td></tr>
            )}
            {categories.map((cat, idx) => (
              <tr key={cat._id}>
                <td style={styles.td}>{idx + 1}</td>
                <td style={styles.td}>
                  {editingId === cat._id ? (
                    <input
                      type="text"
                      aria-label="Tên loại món đang sửa"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      style={styles.editInput}
                      disabled={saving}
                      autoFocus
                    />
                  ) : (
                    <strong>{cat.name}</strong>
                  )}
                </td>
                <td style={{ ...styles.td, textAlign: 'right' }}>
                  {editingId === cat._id ? (
                    <div style={styles.btnGroup}>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSaveEdit(cat._id)}
                        style={styles.saveBtn}
                      >
                        Lưu
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => setEditingId(null)}
                        style={styles.cancelBtn}
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <div style={styles.btnGroup}>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleStartEdit(cat)}
                        style={styles.editBtn}
                      >
                        ✎ Sửa
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleDelete(cat)}
                        style={styles.deleteBtn}
                      >
                        🗑 Xóa
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const styles = {
  addForm: { display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' },
  input: { flex: 1, minWidth: '220px', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '14px' },
  addBtn: { padding: '10px 18px', backgroundColor: '#ea580c', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '14px' },
  tableWrap: { backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', overflow: 'hidden' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { padding: '12px 16px', backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb', textAlign: 'left', fontSize: '13px', color: '#4b5563' },
  td: { padding: '12px 16px', borderBottom: '1px solid #f3f4f6', fontSize: '14px', color: '#111827' },
  editInput: { padding: '6px 10px', borderRadius: '6px', border: '1px solid #ea580c', fontSize: '14px', width: '100%', maxWidth: '300px' },
  btnGroup: { display: 'inline-flex', gap: '8px' },
  editBtn: { padding: '6px 12px', backgroundColor: '#fff7ed', color: '#ea580c', border: '1px solid #fdba74', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '13px' },
  deleteBtn: { padding: '6px 12px', backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '13px' },
  saveBtn: { padding: '6px 12px', backgroundColor: '#16a34a', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '13px' },
  cancelBtn: { padding: '6px 12px', backgroundColor: '#f3f4f6', color: '#374151', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '13px' }
};
