import axiosClient from './axiosClient';

export const adminApi = {
  getRecipes: (signal) => axiosClient.get('/admin/recipes', { signal }),
  getRecipe: (id, signal) => axiosClient.get(`/admin/recipes/${id}`, { signal }),
  updateRecipeStatus: (id, status) => axiosClient.patch(`/admin/recipes/${id}/status`, { status }),
  getCategories: (signal) => axiosClient.get('/categories', { signal, skipAuth: true }),
  createCategory: (name) => axiosClient.post('/categories', { name }),
  updateCategory: (id, name) => axiosClient.patch(`/categories/${id}`, { name }),
  deleteCategory: (id) => axiosClient.delete(`/categories/${id}`),
  getReviews: (signal) => axiosClient.get('/admin/reviews', { signal }),
  setReviewVisibility: (reviewId, isHidden) =>
    axiosClient.patch(`/admin/reviews/${reviewId}/visibility`, { isHidden }),
  getTopRatedRecipes: (signal) => axiosClient.get('/admin/stats/top-recipes', { signal })
};
