import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { favoriteApi } from '../../api/favoriteApi';
import { recipeApi } from '../../api/recipeApi';
import ActionDialog from '../../components/common/ActionDialog';
import { setFavorite } from '../../redux/authSlice';
import { toRecipe } from '../../utils/recipeData';

const RECIPE_STATUS = {
  approved: { label: '✓ Đã duyệt', backgroundColor: '#dcfce7', color: '#166534' },
  pending: { label: '⏳ Chờ duyệt', backgroundColor: '#fef3c7', color: '#92400e' },
  hidden: { label: 'Đã ẩn', backgroundColor: '#f3f4f6', color: '#374151' }
};

export default function MyRecipesPage() {
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { token, user } = useSelector((state) => state.auth);

  const [activeTab, setActiveTab] = useState('mine'); 
  const [myRecipes, setMyRecipes] = useState([]);
  const [favoriteRecipes, setFavoriteRecipes] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [actionError, setActionError] = useState('');
  const [changingRecipeId, setChangingRecipeId] = useState(null);
  const isMineTab = activeTab === 'mine';

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadRecipes() {
      setIsLoading(true);
      setLoadError('');
      try {
        const { data } = await (isMineTab ? recipeApi.getMine(signal) : favoriteApi.list(signal));
        if (signal.aborted) return;
        const recipes = data.map(toRecipe);
        if (isMineTab) setMyRecipes(recipes);
        else setFavoriteRecipes(recipes);
      } catch (err) {
        if (!signal.aborted) setLoadError(err.response?.data?.message || 'Chưa thể tải danh sách món ăn.');
      } finally {
        if (!signal.aborted) setIsLoading(false);
      }
    }

    loadRecipes();
    return () => controller.abort();
  }, [isMineTab, loadAttempt, token]);

  const switchTab = (tab) => {
    if (tab === activeTab) return;
    setLoadError('');
    setActionError('');
    setIsLoading(true);
    setActiveTab(tab);
  };

  const dismissRecipeCreated = () => {
    navigate({ pathname, search, hash }, { replace: true, state: { ...state, recipeCreated: false } });
  };

  const handleDeleteRecipe = async (recipe) => {
    if (changingRecipeId || !window.confirm(`Bạn có chắc muốn xóa món "${recipe.title}" không?`)) return;

    setActionError('');
    setChangingRecipeId(recipe._id);
    try {
      await recipeApi.remove(recipe._id);
      setMyRecipes((recipes) => recipes.filter((item) => item._id !== recipe._id));
      setFavoriteRecipes((recipes) => recipes.filter((item) => item._id !== recipe._id));
      dispatch(setFavorite({ recipeId: recipe._id, favorite: false, token }));
    } catch (err) {
      setActionError(err.response?.data?.message || 'Chưa thể xóa công thức.');
    } finally {
      setChangingRecipeId(null);
    }
  };

  const handleRemoveFavorite = async (recipe) => {
    if (changingRecipeId) return;

    setActionError('');
    setChangingRecipeId(recipe._id);
    try {
      await favoriteApi.remove(recipe._id);
      setFavoriteRecipes((recipes) => recipes.filter((item) => item._id !== recipe._id));
      dispatch(setFavorite({ recipeId: recipe._id, favorite: false, token }));
    } catch (err) {
      setActionError(err.response?.data?.message || 'Chưa thể bỏ lưu món ăn.');
    } finally {
      setChangingRecipeId(null);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.headerRow}>
        <div>
          <h1 style={styles.title}>📚 Sổ Tay Cá Nhân</h1>
          <p style={styles.subtitle}>Quản lý các công thức bạn đã đăng và danh sách món yêu thích.</p>
        </div>
        <Link to="/recipes/create" style={styles.createBtn}>
          + Đăng món mới
        </Link>
      </div>

      {state?.recipeNotice && <p role="status" style={styles.notice}>{state.recipeNotice}</p>}
      {state?.recipeCreated && (
        <ActionDialog
          title="Đăng công thức thành công"
          confirmLabel="Đã hiểu"
          onConfirm={dismissRecipeCreated}
        >
          Công thức đã được lưu và đang chờ quản trị viên duyệt.
        </ActionDialog>
      )}
      <div style={styles.tabBar}>
        <button
          type="button"
          onClick={() => switchTab('mine')}
          disabled={Boolean(changingRecipeId)}
          style={{
            ...styles.tabBtn,
            borderBottom: activeTab === 'mine' ? '3px solid #ea580c' : '3px solid transparent',
            color: activeTab === 'mine' ? '#ea580c' : '#6b7280'
          }}
        >
          🍳 Công thức của tôi ({myRecipes.length})
        </button>
        <button
          type="button"
          onClick={() => switchTab('favorites')}
          disabled={Boolean(changingRecipeId)}
          style={{
            ...styles.tabBtn,
            borderBottom: activeTab === 'favorites' ? '3px solid #ea580c' : '3px solid transparent',
            color: activeTab === 'favorites' ? '#ea580c' : '#6b7280'
          }}
        >
          ❤️ Món ăn yêu thích ({isMineTab ? user?.favorites?.length || 0 : favoriteRecipes.length})
        </button>
      </div>

      {isLoading && <p role="status">Đang tải danh sách món ăn…</p>}
      {loadError && (
        <div role="alert" style={styles.errorBox}>
          <p>{loadError}</p>
          <button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)} style={styles.editBtn}>
            Thử lại
          </button>
        </div>
      )}
      {actionError && <p role="alert" style={styles.errorBox}>{actionError}</p>}

      {!isLoading && !loadError && isMineTab && (
        <div>
          {myRecipes.length === 0 ? (
            <div style={styles.emptyBox}>
              <p>Bạn chưa đăng công thức nấu ăn nào.</p>
              <Link to="/recipes/create" style={styles.createBtn}>
                Đăng công thức đầu tiên ngay
              </Link>
            </div>
          ) : (
            <div style={styles.grid}>
              {myRecipes.map((recipe) => {
                const { label, ...badgeStyle } = RECIPE_STATUS[recipe.status] || RECIPE_STATUS.pending;
                const editPath = `/recipes/edit/${recipe._id}`;
                const titlePath = recipe.status === 'approved' ? `/recipes/${recipe._id}` : editPath;
                return (
                  <div key={recipe._id} style={styles.card}>
                    <img src={recipe.thumbnail} alt={recipe.title} style={styles.cardImg} />
                    <div style={styles.cardBody}>
                      <div style={styles.statusRow}>
                        <span style={{ ...styles.statusBadge, ...badgeStyle }}>{label}</span>
                        <span style={{ fontSize: '13px', color: '#6b7280' }}>⏱ {recipe.cookTime} phút</span>
                      </div>

                      <h3 style={styles.cardTitle}>
                        <Link to={titlePath} style={styles.titleLink}>
                          {recipe.title}
                        </Link>
                      </h3>

                      <div style={styles.actionRow}>
                        <Link to={editPath} style={styles.editBtn}>
                          ✎ Sửa
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteRecipe(recipe)}
                          disabled={Boolean(changingRecipeId)}
                          style={styles.deleteBtn}
                        >
                          {changingRecipeId === recipe._id ? 'Đang xóa…' : '🗑 Xóa'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {!isLoading && !loadError && !isMineTab && (
        <div>
          {favoriteRecipes.length === 0 ? (
            <div style={styles.emptyBox}>
              <p>Bạn chưa lưu món ăn yêu thích nào.</p>
              <Link to="/" style={styles.createBtn}>
                Khám phá món ngon ngay
              </Link>
            </div>
          ) : (
            <div style={styles.grid}>
              {favoriteRecipes.map((recipe) => (
                <div key={recipe._id} style={styles.card}>
                  <img src={recipe.thumbnail} alt={recipe.title} style={styles.cardImg} />
                  <div style={styles.cardBody}>
                    <div style={styles.statusRow}>
                      <span style={{ fontSize: '13px', color: '#ea580c', fontWeight: 600 }}>
                        ⏱ {recipe.cookTime} phút
                      </span>
                      <span style={{ fontSize: '13px', color: '#6b7280' }}>⭐ {recipe.avgRating}</span>
                    </div>

                    <h3 style={styles.cardTitle}>
                      <Link to={`/recipes/${recipe._id}`} style={styles.titleLink}>
                        {recipe.title}
                      </Link>
                    </h3>

                    <div style={styles.actionRow}>
                      <Link to={`/recipes/${recipe._id}`} style={styles.viewBtn}>
                        Xem cách làm
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemoveFavorite(recipe)}
                        disabled={Boolean(changingRecipeId)}
                        style={styles.unfavBtn}
                      >
                        {changingRecipeId === recipe._id ? 'Đang bỏ lưu…' : '💔 Bỏ lưu'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const styles = {
  container: { maxWidth: '1120px', margin: '28px auto', padding: '0 20px' },
  headerRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '22px' },
  title: { margin: '0 0 6px 0', fontSize: '26px', color: '#111827' },
  subtitle: { margin: 0, color: '#6b7280', fontSize: '14px' },
  notice: { padding: '10px 14px', borderRadius: '8px', backgroundColor: '#dcfce7', color: '#166534' },
  errorBox: { padding: '10px 14px', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#dc2626' },
  createBtn: { padding: '10px 18px', backgroundColor: '#ea580c', color: '#ffffff', textDecoration: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '14px', display: 'inline-block' },
  tabBar: { display: 'flex', gap: '20px', borderBottom: '1px solid #e5e7eb', marginBottom: '24px' },
  tabBtn: { background: 'none', border: 'none', padding: '12px 4px', fontSize: '15px', fontWeight: 700, cursor: 'pointer' },
  emptyBox: { textAlign: 'center', padding: '50px 20px', backgroundColor: '#ffffff', borderRadius: '14px', border: '1px dashed #d1d5db', color: '#6b7280' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' },
  card: { backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #e5e7eb', overflow: 'hidden', display: 'flex', flexDirection: 'column' },
  cardImg: { width: '100%', height: '170px', objectFit: 'cover' },
  cardBody: { padding: '16px', display: 'flex', flexDirection: 'column', flex: 1 },
  statusRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' },
  statusBadge: { padding: '3px 8px', borderRadius: '6px', fontSize: '12px', fontWeight: 600 },
  cardTitle: { margin: '0 0 14px 0', fontSize: '17px', flex: 1 },
  titleLink: { color: '#111827', textDecoration: 'none' },
  actionRow: { display: 'flex', gap: '10px', marginTop: 'auto' },
  editBtn: { flex: 1, padding: '8px', backgroundColor: '#fff7ed', color: '#ea580c', border: '1px solid #fdba74', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, textAlign: 'center', textDecoration: 'none', fontSize: '13px' },
  deleteBtn: { flex: 1, padding: '8px', backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 },
  viewBtn: { flex: 1, padding: '8px', backgroundColor: '#f3f4f6', color: '#111827', textDecoration: 'none', textAlign: 'center', borderRadius: '8px', fontWeight: 600, fontSize: '13px' },
  unfavBtn: { flex: 1, padding: '8px', backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '13px' }
};
