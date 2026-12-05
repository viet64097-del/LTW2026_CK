import axiosClient from '../api/axiosClient';

export const DIFFICULTIES = ['Dễ', 'Trung bình', 'Khó'];

export function resolveMediaURL(value) {
  if (typeof value !== 'string' || !value.startsWith('/uploads/')) return value;

  const apiURL = new URL(axiosClient.defaults.baseURL, window.location.origin);
  return new URL(value, apiURL).href;
}

function toReference(value) {
  return typeof value === 'string' ? { _id: value } : value;
}

export function toRecipe(recipe) {
  return {
    ...recipe,
    thumbnail: resolveMediaURL(recipe.imageUrl),
    cookTime: recipe.cookingTime,
    author: toReference(recipe.authorId),
    category: toReference(recipe.categoryId),
    avgRating: recipe.averageRating ?? 0,
    ratingCount: recipe.reviewCount ?? 0,
    ingredients: (recipe.ingredient ?? []).map(({ amount, ...ingredient }) => ({
      ...ingredient,
      quantity: amount
    })),
    steps: (recipe.steps ?? []).map((step, index) => ({
      ...step,
      stepNumber: index + 1,
      instruction: step.name,
      timerMinutes: step.amount,
      imageUrl: resolveMediaURL(step.imageUrl)
    }))
  };
}
