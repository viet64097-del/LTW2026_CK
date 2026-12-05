import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { mealPlanApi } from '../../api/mealPlanApi';
import SelectRecipeModal from '../../components/mealPlan/SelectRecipeModal';
import GroceryListPanel from '../../components/mealPlan/GroceryListPanel';
import { getGroceryList, getWeekDays, MEAL_TYPES } from '../../utils/mealPlan';
import { toRecipe } from '../../utils/recipeData';

export default function MealPlannerPage() {
  const [days] = useState(getWeekDays);
  const [entries, setEntries] = useState([]);
  const [activeSlot, setActiveSlot] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const weekStart = days[0].date;
  const totalScheduled = new Set(entries.map(({ date, mealType }) => `${date.slice(0, 10)}-${mealType}`)).size;

  useEffect(() => {
    const controller = new AbortController();
    mealPlanApi.list(weekStart, controller.signal)
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setEntries(data.map(({ recipeId, ...entry }) => ({
          ...entry,
          recipe: recipeId ? toRecipe(recipeId) : null
        })));
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.response?.data?.message || 'Chưa thể tải thực đơn tuần.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [weekStart]);

  const applyChange = async (save) => {
    if (isLoading || isSaving) return;
    setError('');
    setIsSaving(true);
    try {
      await save();
    } catch (err) {
      setError(err.response?.data?.message || 'Chưa thể lưu thay đổi thực đơn.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectRecipe = (recipe) => applyChange(async () => {
    const { data } = await mealPlanApi.add({
      date: activeSlot.date,
      mealType: activeSlot.mealType,
      recipeId: recipe._id
    });
    setEntries((previous) => [...previous, { ...data, recipe }]);
    setActiveSlot(null);
  });

  const handleRemove = (id) => applyChange(async () => {
    await mealPlanApi.remove(id);
    setEntries((previous) => previous.filter((entry) => entry._id !== id));
  });

  const handleClearAll = () => {
    if (!window.confirm('Bạn có chắc muốn xóa toàn bộ thực đơn tuần này?')) return;
    applyChange(async () => {
      await mealPlanApi.clearWeek(weekStart);
      setEntries([]);
    });
  };
  const handleExportPDF = () => {
    window.print();
  };

  return (
    <div style={styles.container}>
      <div className="print-only">
        <h1 style={{ margin: '0 0 4px 0', color: '#ea580c', fontSize: '22px' }}>
          SỔ TAY NẤU ĂN — THỰC ĐƠN TUẦN & DANH SÁCH ĐI CHỢ
        </h1>
        <p style={{ margin: 0, fontSize: '12px', color: '#4b5563' }}>
          Ngày xuất: {new Date().toLocaleDateString('vi-VN')} • Tổng số bữa: {totalScheduled} / 21
        </p>
      </div>
      <div className="no-print" style={styles.headerRow}>
        <div>
          <h1 style={styles.title}>📅 Thực Đơn Tuần (7 ngày × 3 bữa)</h1>
          <p style={styles.subtitle}>
            {days[0].dayOfMonth} – {days[6].dayOfMonth} · Đã lên lịch <strong>{totalScheduled} / 21</strong> bữa ăn.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleExportPDF}
            disabled={totalScheduled === 0}
            style={{
              padding: '9px 16px',
              backgroundColor: '#ea580c',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              cursor: totalScheduled === 0 ? 'not-allowed' : 'pointer',
              fontWeight: 600,
              fontSize: '14px',
              opacity: totalScheduled === 0 ? 0.5 : 1
            }}
          >
            🖨️ Xuất PDF / In thực đơn
          </button>

          <button
            type="button"
            onClick={handleClearAll}
            disabled={totalScheduled === 0 || isSaving}
            style={{
              ...styles.clearBtn,
              opacity: totalScheduled === 0 ? 0.5 : 1
            }}
          >
            🗑 Xóa toàn bộ tuần
          </button>
        </div>
      </div>

      {isLoading && <p role="status">Đang tải thực đơn…</p>}
      {error && !activeSlot && <p role="alert">{error}</p>}

      <div style={styles.tableWrapper}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={{ ...styles.th, width: '110px' }}>Ngày</th>
              {MEAL_TYPES.map((meal) => (
                <th key={meal.key} style={styles.th}>
                  {meal.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.date}>
                <td style={styles.dayCell}>{day.label}<br />{day.dayOfMonth}</td>
                {MEAL_TYPES.map((meal) => {
                  const scheduled = entries.filter(({ date, mealType }) =>
                    date.slice(0, 10) === day.date && mealType === meal.key
                  );
                  return (
                    <td key={meal.key} style={styles.mealCell}>
                      {scheduled.map(({ _id, recipe }) => (
                        <div key={_id} style={styles.recipeBox}>
                          {recipe && <img src={recipe.thumbnail} alt={recipe.title} style={styles.recipeImg} />}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            {recipe?.status === 'approved' ? (
                              <Link to={`/recipes/${recipe._id}`} style={styles.recipeTitle}>{recipe.title}</Link>
                            ) : (
                              <span style={styles.recipeTitle}>{recipe?.title || 'Công thức đã bị xóa'}</span>
                            )}
                            {recipe && <div style={styles.recipeMeta}>
                              ⏱ {recipe.cookTime}p • 👥 {recipe.servings}
                            </div>}
                          </div>
                          <button
                            type="button"
                            className="no-print"
                            onClick={() => handleRemove(_id)}
                            disabled={isSaving}
                            style={styles.removeBtn}
                            title="Bỏ món này"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        className="no-print"
                        onClick={() => {
                          setError('');
                          setActiveSlot({ date: day.date, dayLabel: day.label, mealType: meal.key, mealLabel: meal.label });
                        }}
                        disabled={isLoading || isSaving}
                        style={styles.addBtn}
                      >
                        + Chọn món
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <GroceryListPanel groceryList={getGroceryList(entries)} />
      {activeSlot && (
        <SelectRecipeModal
          dayLabel={activeSlot.dayLabel}
          mealLabel={activeSlot.mealLabel}
          selectedIds={entries.filter(({ date, mealType }) =>
            date.slice(0, 10) === activeSlot.date && mealType === activeSlot.mealType
          ).map(({ recipe }) => recipe?._id)}
          isSaving={isSaving}
          saveError={error}
          onSelect={handleSelectRecipe}
          onClose={() => {
            if (isSaving) return;
            setError('');
            setActiveSlot(null);
          }}
        />
      )}
    </div>
  );
}

const styles = {
  container: { maxWidth: '1200px', margin: '28px auto', padding: '0 20px' },
  headerRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '22px' },
  title: { margin: '0 0 6px 0', fontSize: '26px', color: '#111827' },
  subtitle: { margin: 0, color: '#6b7280', fontSize: '14px' },
  clearBtn: { padding: '9px 16px', backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '14px' },
  tableWrapper: { overflowX: 'auto', backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #e5e7eb' },
  table: { width: '100%', borderCollapse: 'collapse', minWidth: '760px' },
  th: { padding: '14px 12px', backgroundColor: '#fff7ed', color: '#9a3412', fontWeight: 700, fontSize: '14px', borderBottom: '1px solid #fed7aa', textAlign: 'left' },
  dayCell: { padding: '14px 12px', fontWeight: 700, color: '#111827', backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb', borderRight: '1px solid #e5e7eb' },
  mealCell: { padding: '10px', borderBottom: '1px solid #e5e7eb', borderRight: '1px solid #f3f4f6', verticalAlign: 'middle', width: '30%' },
  addBtn: { width: '100%', padding: '14px 10px', backgroundColor: '#f9fafb', color: '#6b7280', border: '1px dashed #d1d5db', borderRadius: '10px', cursor: 'pointer', fontWeight: 600, fontSize: '13px' },
  recipeBox: { display: 'flex', alignItems: 'center', gap: '10px', padding: '8px', backgroundColor: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '10px' },
  recipeImg: { width: '44px', height: '44px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 },
  recipeTitle: { display: 'block', fontWeight: 700, fontSize: '13px', color: '#111827', textDecoration: 'none', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  recipeMeta: { fontSize: '11px', color: '#6b7280', marginTop: '2px' },
  removeBtn: { border: 'none', background: '#ffffff', color: '#dc2626', width: '24px', height: '24px', borderRadius: '50%', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px', flexShrink: 0 }
};
