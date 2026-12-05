import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import { resolveMediaURL } from '../../utils/recipeData';

export default function ApproveRecipesTab() {
  const [recipes, setRecipes] = useState([]);
  const [filterStatus, setFilterStatus] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [updateError, setUpdateError] = useState('');
  const [updateNotice, setUpdateNotice] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    adminApi.getRecipes(controller.signal)
      .then(({ data }) => {
        if (!controller.signal.aborted) setRecipes(data);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setLoadError(error.response?.data?.message || 'Không tải được danh sách công thức.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const handleUpdateStatus = async (id, newStatus) => {
    setSaving(true);
    setUpdateError('');
    setUpdateNotice('');
    try {
      const { data } = await adminApi.updateRecipeStatus(id, newStatus);
      setRecipes((previous) => previous.map((recipe) => (
        recipe._id === id ? { ...recipe, status: data.status } : recipe
      )));
      setUpdateNotice(
        data.status === 'approved'
          ? 'Đã duyệt công thức và hiển thị trên trang chủ.'
          : 'Đã từ chối công thức.'
      );
    } catch (error) {
      setUpdateError(error.response?.data?.message || 'Không cập nhật được trạng thái công thức.');
    } finally {
      setSaving(false);
    }
  };

  const filteredList = recipes.filter((r) => r.status === filterStatus);
  const pendingCount = recipes.filter((r) => r.status === 'pending').length;
  const approvedCount = recipes.filter((r) => r.status === 'approved').length;
  const hiddenCount = recipes.filter((r) => r.status === 'hidden').length;

  if (loading) return <p role="status">Đang tải công thức…</p>;
  if (loadError) return <p role="alert">{loadError}</p>;

  return (
    <div>
      {updateError && <p role="alert">{updateError}</p>}
      {updateNotice && <p role="status" style={styles.noticeBox}>{updateNotice}</p>}
      {saving && <p role="status">Đang lưu trạng thái công thức…</p>}
      <div style={styles.filterRow}>
        <button
          type="button"
          aria-pressed={filterStatus === 'pending'}
          onClick={() => setFilterStatus('pending')}
          style={{
            ...styles.filterBtn,
            backgroundColor: filterStatus === 'pending' ? '#ea580c' : '#f3f4f6',
            color: filterStatus === 'pending' ? '#fff' : '#374151'
          }}
        >
          ⏳ Chờ duyệt ({pendingCount})
        </button>
        <button
          type="button"
          aria-pressed={filterStatus === 'approved'}
          onClick={() => setFilterStatus('approved')}
          style={{
            ...styles.filterBtn,
            backgroundColor: filterStatus === 'approved' ? '#16a34a' : '#f3f4f6',
            color: filterStatus === 'approved' ? '#fff' : '#374151'
          }}
        >
          ✓ Đã duyệt ({approvedCount})
        </button>
        <button
          type="button"
          aria-pressed={filterStatus === 'hidden'}
          onClick={() => setFilterStatus('hidden')}
          style={{
            ...styles.filterBtn,
            backgroundColor: filterStatus === 'hidden' ? '#dc2626' : '#f3f4f6',
            color: filterStatus === 'hidden' ? '#fff' : '#374151'
          }}
        >
          ✕ Đã từ chối ({hiddenCount})
        </button>
      </div>

      {filteredList.length === 0 ? (
        <div style={styles.emptyBox}>Không có công thức nào ở trạng thái này.</div>
      ) : (
        <div style={styles.list}>
          {filteredList.map((recipe) => (
            <div key={recipe._id} style={styles.card}>
              {recipe.imageUrl && <img src={resolveMediaURL(recipe.imageUrl)} alt="" style={styles.thumb} />}
              <div style={{ flex: 1 }}>
                <h3 style={styles.title}>
                  <Link to={`/recipes/${recipe._id}`} style={styles.link}>{recipe.title}</Link>
                </h3>
                <div style={styles.meta}>
                  <span>📂 {recipe.categoryId?.name || 'Chưa phân loại'}</span>
                  <span>👤 {recipe.authorId?.name || 'Thành viên'}</span>
                  <span>⏱ {recipe.cookingTime} phút</span>
                  <span>📊 {recipe.difficulty}</span>
                </div>
              </div>

              <div style={styles.actions}>
                {recipe.status !== 'approved' && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleUpdateStatus(recipe._id, 'approved')}
                    style={styles.approveBtn}
                  >
                    ✓ Duyệt bài
                  </button>
                )}
                {recipe.status !== 'hidden' && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleUpdateStatus(recipe._id, 'hidden')}
                    style={styles.rejectBtn}
                  >
                    ✕ Từ chối
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  noticeBox: { padding: '10px 14px', backgroundColor: '#ecfdf5', color: '#047857', borderRadius: '8px', marginBottom: '14px', fontSize: '14px', fontWeight: 500 },
  filterRow: { display: 'flex', gap: '10px', marginBottom: '18px', flexWrap: 'wrap' },
  filterBtn: { padding: '8px 14px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '13px' },
  emptyBox: { textAlign: 'center', padding: '40px', backgroundColor: '#f9fafb', borderRadius: '12px', border: '1px dashed #d1d5db', color: '#6b7280' },
  list: { display: 'flex', flexDirection: 'column', gap: '12px' },
  card: { display: 'flex', alignItems: 'center', gap: '14px', padding: '14px', backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb', flexWrap: 'wrap' },
  thumb: { width: '80px', height: '64px', borderRadius: '8px', objectFit: 'cover' },
  title: { margin: '0 0 6px 0', fontSize: '16px' },
  link: { color: '#111827', textDecoration: 'none' },
  meta: { display: 'flex', gap: '14px', fontSize: '13px', color: '#6b7280', flexWrap: 'wrap' },
  actions: { display: 'flex', gap: '8px' },
  approveBtn: { padding: '8px 14px', backgroundColor: '#16a34a', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '13px' },
  rejectBtn: { padding: '8px 14px', backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '13px' }
};
