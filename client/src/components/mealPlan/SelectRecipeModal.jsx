import React, { useEffect, useState } from 'react';
import { recipeApi } from '../../api/recipeApi';
import { useDebounce } from '../../hooks/useDebounce';
import { toRecipe } from '../../utils/recipeData';

export default function SelectRecipeModal({ dayLabel, mealLabel, selectedIds, isSaving, saveError, onSelect, onClose }) {
  const [keyword, setKeyword] = useState('');
  const [recipes, setRecipes] = useState([]);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const search = useDebounce(keyword.trim(), 300);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError('');
    recipeApi.getAll({ search, page }, controller.signal)
      .then(({ data, pagination }) => {
        if (controller.signal.aborted) return;
        setRecipes(data.map(toRecipe));
        setPageCount(pagination.totalPages);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.response?.data?.message || 'Chưa thể tải danh sách công thức.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [search, page]);

  return (
    <div className="no-print" style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} role="dialog" aria-modal="true" aria-labelledby="meal-picker-title" onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <div>
            <span style={styles.subTitle}>Chọn món ăn cho thực đơn</span>
            <h3 id="meal-picker-title" style={styles.title}>
              {dayLabel} — {mealLabel}
            </h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng danh sách món" disabled={isSaving} style={styles.closeBtn}>
            ✕
          </button>
        </div>

        <input
          type="text"
          aria-label="Tìm tên món ăn"
          placeholder="🔍 Tìm nhanh tên món ăn..."
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          style={styles.searchInput}
          autoFocus
        />

        {saveError && <p role="alert">{saveError}</p>}
        {error && <p role="alert">{error}</p>}
        {isLoading && <p role="status">Đang tải công thức…</p>}
        {!isLoading && !error && recipes.length === 0 && <p>Không tìm thấy món ăn phù hợp.</p>}
        {!isLoading && !error && <div style={styles.list}>
          {recipes.map((recipe) => {
            const alreadySelected = selectedIds.includes(recipe._id);
            return (
              <button
                key={recipe._id}
                type="button"
                onClick={() => onSelect(recipe)}
                disabled={isSaving || alreadySelected}
                style={styles.item}
              >
                <img src={recipe.thumbnail} alt={recipe.title} style={styles.thumb} />
                <div style={{ flex: 1 }}>
                  <div style={styles.itemTitle}>{recipe.title}</div>
                  <div style={styles.itemMeta}>
                    {recipe.category?.name} • ⏱ {recipe.cookTime} phút • 👥 {recipe.servings} người
                  </div>
                </div>
                <span style={styles.pickTag}>{alreadySelected ? 'Đã thêm' : '+ Chọn'}</span>
              </button>
            );
          })}
        </div>}
        {pageCount > 1 && (
          <div style={styles.pages}>
            <button type="button" disabled={page === 1 || isLoading} onClick={() => setPage(page - 1)}>Trang trước</button>
            <span>{page} / {pageCount}</span>
            <button type="button" disabled={page >= pageCount || isLoading} onClick={() => setPage(page + 1)}>Trang sau</button>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(17, 24, 39, 0.65)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '16px'
  },
  modal: {
    width: '100%',
    maxWidth: '560px',
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    padding: '20px',
    maxHeight: '85vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
  },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' },
  subTitle: { fontSize: '12px', fontWeight: 700, color: '#ea580c', textTransform: 'uppercase' },
  title: { margin: '4px 0 0 0', fontSize: '18px', color: '#111827' },
  closeBtn: { border: 'none', background: '#f3f4f6', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', fontWeight: 'bold' },
  searchInput: { width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '14px', marginBottom: '14px', boxSizing: 'border-box' },
  list: { overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', paddingRight: '4px' },
  item: { display: 'flex', alignItems: 'center', gap: '12px', padding: '10px', borderRadius: '10px', border: '1px solid #e5e7eb', cursor: 'pointer', backgroundColor: '#f9fafb', textAlign: 'left' },
  pages: { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginTop: '12px' },
  thumb: { width: '56px', height: '56px', borderRadius: '8px', objectFit: 'cover' },
  itemTitle: { fontWeight: 700, fontSize: '15px', color: '#111827', marginBottom: '4px' },
  itemMeta: { fontSize: '12px', color: '#6b7280' },
  pickTag: { padding: '6px 12px', backgroundColor: '#fff7ed', color: '#ea580c', borderRadius: '8px', fontWeight: 600, fontSize: '13px', border: '1px solid #fdba74' }
};
