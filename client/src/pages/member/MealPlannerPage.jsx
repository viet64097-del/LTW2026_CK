import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import ActionDialog from '../../components/common/ActionDialog';
import SelectRecipeModal from '../../components/mealPlan/SelectRecipeModal';
import GroceryListPanel from '../../components/mealPlan/GroceryListPanel';
import { clearSaveError, loadWeekPlan, saveWeekPlan, selectWeekPlan } from '../../redux/mealPlanSlice';
import { getGroceryList, getWeekDays, MEAL_TYPES } from '../../utils/mealPlan';

const EMPTY_ENTRIES = [];

export default function MealPlannerPage() {
  const [days] = useState(getWeekDays);
  const { user, token } = useSelector((state) => state.auth);
  const accountId = user?._id;
  const weekStart = days[0].date;

  if (!accountId) return null;
  return (
    <MealPlanWeek
      key={`${accountId}:${weekStart}`}
      days={days}
      accountId={accountId}
      token={token}
      weekStart={weekStart}
    />
  );
}

function MealPlanWeek({ days, accountId, token, weekStart }) {
  const dispatch = useDispatch();
  const plan = useSelector((state) => selectWeekPlan(state, accountId, weekStart));
  const [activeSlot, setActiveSlot] = useState(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const entries = plan?.entries ?? EMPTY_ENTRIES;
  const isLoading = !plan || Boolean(plan.loadRequestId);
  const isSaving = Boolean(plan?.saveRequestId);
  const error = plan?.saveError || plan?.loadError;
  const groceryList = useMemo(() => getGroceryList(entries), [entries]);
  const totalScheduled = new Set(entries.map(({ date, mealType }) => `${date.slice(0, 10)}-${mealType}`)).size;

  useEffect(() => {
    if (isSaving) return undefined;

    const request = dispatch(loadWeekPlan({ accountId, weekStart }));
    return () => request.abort();
  }, [accountId, dispatch, isSaving, token, weekStart]);

  const updatePlan = (change) => dispatch(saveWeekPlan({ accountId, weekStart, change }));

  const handleSelectRecipe = async (recipe) => {
    const result = await updatePlan({
      type: 'add',
      date: activeSlot.date,
      mealType: activeSlot.mealType,
      recipe
    });
    if (saveWeekPlan.fulfilled.match(result)) setActiveSlot(null);
  };

  const handleRemove = (id) => updatePlan({ type: 'remove', id });

  const handleClearAll = async () => {
    const result = await updatePlan({ type: 'clear' });
    if (saveWeekPlan.fulfilled.match(result)) setConfirmClear(false);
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
            onClick={() => {
              dispatch(clearSaveError());
              setConfirmClear(true);
            }}
            disabled={totalScheduled === 0 || isSaving || isLoading}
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
      {error && !activeSlot && !confirmClear && <p role="alert">{error}</p>}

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
                            disabled={isSaving || isLoading}
                            style={styles.removeBtn}
                            aria-label="Bỏ món này"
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
                          dispatch(clearSaveError());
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
      <GroceryListPanel groceryList={groceryList} storageKey={`mealPlan:grocery:${accountId}:${weekStart}`} />
      {activeSlot && (
        <SelectRecipeModal
          dayLabel={activeSlot.dayLabel}
          mealLabel={activeSlot.mealLabel}
          selectedIds={entries.filter(({ date, mealType }) =>
            date.slice(0, 10) === activeSlot.date && mealType === activeSlot.mealType
          ).map(({ recipe }) => recipe?._id)}
          isSaving={isSaving || isLoading}
          saveError={plan?.saveError}
          onSelect={handleSelectRecipe}
          onClose={() => {
            if (isSaving) return;
            dispatch(clearSaveError());
            setActiveSlot(null);
          }}
        />
      )}
      {confirmClear && (
        <ActionDialog
          title="Xóa toàn bộ thực đơn tuần?"
          confirmLabel="Xóa thực đơn"
          cancelLabel="Hủy"
          busy={isSaving}
          busyLabel="Đang xóa…"
          confirmDisabled={isLoading}
          error={plan?.saveError}
          destructive
          onConfirm={handleClearAll}
          onClose={() => {
            dispatch(clearSaveError());
            setConfirmClear(false);
          }}
        >
          Tất cả món đã lên lịch trong tuần này sẽ bị xóa.
        </ActionDialog>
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
