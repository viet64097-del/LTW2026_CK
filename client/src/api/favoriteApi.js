import axiosClient from './axiosClient';

export const favoriteApi = {
  list: (signal) => axiosClient.get('/favorites', { signal }),
  add: (recipeId) => axiosClient.post(`/favorites/${recipeId}`),
  remove: (recipeId) => axiosClient.delete(`/favorites/${recipeId}`)
};
