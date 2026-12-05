import axiosClient from './axiosClient';

export const recipeApi = {
  getAll: (params, signal) => axiosClient.get('/recipes', { params, signal }),
  getById: (id, signal) => axiosClient.get(`/recipes/${id}`, { signal }),
  getMine: (signal) => axiosClient.get('/recipes/mine', { signal }),
  getMineById: (id, signal) => axiosClient.get(`/recipes/mine/${id}`, { signal }),
  searchByIngredients: (ingredients, params, signal) =>
    axiosClient.get('/recipes/search/ingredients', {
      params: { ...params, ingredients: Array.isArray(ingredients) ? ingredients.join(',') : ingredients },
      signal
    }),
  uploadImage: (file) => {
    const form = new FormData();
    form.append('image', file);
    return axiosClient.post('/recipes/upload-image', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  create: (data) => axiosClient.post('/recipes', data),
  update: (id, data) => axiosClient.patch(`/recipes/${id}`, data),
  remove: (id) => axiosClient.delete(`/recipes/${id}`),
  getReviews: (id, signal) => axiosClient.get(`/recipes/${id}/reviews`, { signal }),
  addReview: (recipeId, data) => axiosClient.post(`/recipes/${recipeId}/reviews`, data)
};
