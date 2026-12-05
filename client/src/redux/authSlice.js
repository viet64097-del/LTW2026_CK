import { createSlice } from '@reduxjs/toolkit';

function restoreSession() {
  try {
    const saved = localStorage.getItem('auth');
    const session = saved === null
      ? {
          token: localStorage.getItem('access_token'),
          user: JSON.parse(localStorage.getItem('current_user'))
        }
      : JSON.parse(saved);
    const { user, token } = session ?? {};

    if (user?._id && typeof token === 'string' && token && !token.startsWith('mock_jwt_token_')) {
      return { user, token, isAuthenticated: true };
    }
  } catch {
    // An unreadable saved session can be replaced by signing in again.
  }

  return { user: null, token: null, isAuthenticated: false };
}

const authSlice = createSlice({
  name: 'auth',
  initialState: restoreSession,
  reducers: {
    loginSuccess: (state, action) => {
      const { user, token } = action.payload;
      state.user = { ...user, _id: user.id ?? user._id, favorites: user.favorites ?? [] };
      state.token = token;
      state.isAuthenticated = true;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
    },
    setFavorites: (state, action) => {
      if (state.user) state.user.favorites = action.payload;
    },
    setFavorite: (state, action) => {
      const { recipeId, favorite, token } = action.payload;
      if (!state.user || token !== state.token) return;
      const favorites = state.user.favorites || [];
      const exists = favorites.includes(recipeId);

      if (exists === favorite) return;
      state.user.favorites = favorite
        ? [...favorites, recipeId]
        : favorites.filter((id) => id !== recipeId);
    }
  }
});

export const { loginSuccess, logout, setFavorites, setFavorite } = authSlice.actions;
export default authSlice.reducer;
