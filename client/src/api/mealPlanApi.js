import axiosClient from './axiosClient';

export const mealPlanApi = {
  list: (weekStart, signal) => axiosClient.get('/meal-plans', { params: { weekStart }, signal }),
  add: (entry) => axiosClient.post('/meal-plans', entry),
  remove: (id) => axiosClient.delete(`/meal-plans/${id}`),
  clearWeek: (weekStart) => axiosClient.delete('/meal-plans', { params: { weekStart } })
};
