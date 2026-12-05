import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { favoriteApi } from '../api/favoriteApi';
import { useAuth } from '../context/AuthContext';
import { setFavorite } from '../redux/authSlice';

export function useFavoriteRecipe(recipeId) {
  const { token, user } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const [savingFavorite, setSavingFavorite] = useState(false);
  const [favoriteError, setFavoriteError] = useState('');
  const isFavorite = Boolean(user?.favorites?.includes(recipeId));

  const toggleFavorite = async () => {
    if (!token) {
      navigate('/login', { state: { from: { pathname, search, hash } } });
      return;
    }
    if (savingFavorite) return;

    setSavingFavorite(true);
    setFavoriteError('');

    try {
      const favorite = !isFavorite;
      await (favorite ? favoriteApi.add(recipeId) : favoriteApi.remove(recipeId));
      dispatch(setFavorite({ recipeId, favorite, token }));
    } catch (error) {
      setFavoriteError(error.response?.data?.message || 'Chưa thể cập nhật món yêu thích.');
    } finally {
      setSavingFavorite(false);
    }
  };

  return { isFavorite, savingFavorite, favoriteError, toggleFavorite };
}
