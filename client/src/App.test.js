import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import App from './App';
import axiosClient from './api/axiosClient';
import authReducer, { loginSuccess } from './redux/authSlice';
import mealPlanReducer, { loadWeekPlan, saveWeekPlan } from './redux/mealPlanSlice';
import { getGroceryList, getWeekDays } from './utils/mealPlan';

jest.mock('./api/axiosClient', () => ({
  get: jest.fn(),
  post: jest.fn(),
  patch: jest.fn(),
  delete: jest.fn()
}));

const session = {
  token: 'test-session-token',
  user: { id: 'account-1', name: 'Nguyễn An', email: 'an@example.com', role: 'member' }
};

const catalogRecipe = {
  _id: 'recipe-1',
  title: 'Canh chua cá lóc',
  authorId: { _id: 'account-2', name: 'Nguyễn Bình' },
  categoryId: { _id: 'category-1', name: 'Món canh' },
  imageUrl: 'https://example.com/recipe.png',
  cookingTime: 30,
  difficulty: 'Dễ',
  servings: 2,
  status: 'approved',
  ingredient: [{ name: 'Cà chua', amount: 2, unit: 'quả' }],
  steps: [{ name: 'Nấu canh', amount: 20 }]
};

function renderPage(path) {
  window.history.replaceState(null, '', path);
  const store = configureStore({ reducer: { auth: authReducer, mealPlan: mealPlanReducer } });
  render(<Provider store={store}><App /></Provider>);
  return { store };
}

beforeEach(() => {
  window.scrollTo = jest.fn();
  axiosClient.get.mockReset().mockImplementation(async () => ({
    data: [],
    pagination: { total: 0, totalPages: 0 }
  }));
  axiosClient.post.mockReset();
  axiosClient.patch.mockReset();
  axiosClient.delete.mockReset();
  localStorage.clear();
});

test('shows approved catalog recipes loaded from the API', async () => {
  axiosClient.get.mockImplementation(async (path) => {
    if (path === '/recipes') return { data: [catalogRecipe], pagination: { total: 1, totalPages: 1 } };
    return { data: [] };
  });
  renderPage('/');
  expect(screen.getByRole('heading', { name: /khám phá công thức nấu ăn mỗi ngày/i })).toBeVisible();
  expect(await screen.findByRole('link', { name: catalogRecipe.title })).toHaveAttribute('href', '/recipes/recipe-1');
});

test('debounces multiple ingredients into one server search', async () => {
  const matched = ['cà chua', 'cá lóc'];
  axiosClient.get.mockResolvedValue({
    data: [{ ...catalogRecipe, matchedIngredientNames: matched }],
    pagination: { total: 1, totalPages: 1 }
  });
  renderPage('/search-ingredients');
  fireEvent.click(screen.getByRole('button', { name: '+ cà chua' }));
  fireEvent.click(screen.getByRole('button', { name: '+ cá lóc' }));

  expect(axiosClient.get).not.toHaveBeenCalled();
  expect(await screen.findByRole('link', { name: catalogRecipe.title })).toBeVisible();
  expect(axiosClient.get).toHaveBeenCalledTimes(1);
  expect(axiosClient.get).toHaveBeenCalledWith('/recipes/search/ingredients', expect.objectContaining({
    params: { page: 1, ingredients: matched.join(',') }
  }));
});

test('saves a meal to the current week through the API', async () => {
  const user = { ...session.user, _id: session.user.id };
  const weekStart = getWeekDays()[0].date;
  const meal = { _id: 'meal-1', date: `${weekStart}T00:00:00.000Z`, mealType: 'breakfast' };
  let savedMeals = [];
  localStorage.setItem('auth', JSON.stringify({ user, token: session.token }));
  axiosClient.get.mockImplementation(async (path) => {
    if (path === '/recipes') return { data: [catalogRecipe], pagination: { totalPages: 1 } };
    if (path === '/meal-plans') return { data: savedMeals };
    return { data: [] };
  });
  axiosClient.post.mockImplementationOnce(async () => {
    savedMeals = [{ ...meal, recipeId: catalogRecipe }];
    return { data: { ...meal, recipeId: catalogRecipe._id } };
  });
  axiosClient.delete.mockImplementationOnce(async () => {
    savedMeals = [];
    return {};
  });

  const { store } = renderPage('/meal-planner');
  const addButton = screen.getAllByRole('button', { name: '+ Chọn món' })[0];
  await waitFor(() => expect(addButton).toBeEnabled());
  fireEvent.click(addButton);
  const picker = screen.getByRole('dialog');
  fireEvent.click(await within(picker).findByRole('button', { name: /canh chua cá lóc/i }));

  expect(await screen.findByRole('link', { name: catalogRecipe.title })).toBeVisible();
  expect(axiosClient.get).toHaveBeenCalledWith('/meal-plans', expect.objectContaining({ params: { weekStart } }));
  expect(axiosClient.post).toHaveBeenCalledWith('/meal-plans', {
    recipeId: catalogRecipe._id, mealType: 'breakfast', date: weekStart
  });
  await waitFor(() => {
    expect(store.getState().mealPlan).toMatchObject({
      accountId: user._id,
      weekStart,
      entries: [{ _id: meal._id, recipe: { _id: catalogRecipe._id } }],
      loadRequestId: null
    });
  });
  expect(screen.getByText('2 quả')).toBeVisible();
  expect(axiosClient.get.mock.calls.filter(([path]) => path === '/meal-plans')).toHaveLength(2);

  fireEvent.click(screen.getByRole('button', { name: 'Bỏ món này' }));
  expect(axiosClient.delete).toHaveBeenCalledWith('/meal-plans/meal-1');
  await waitFor(() => expect(screen.queryByRole('link', { name: catalogRecipe.title })).not.toBeInTheDocument());
  expect(store.getState().mealPlan.entries).toEqual([]);
});

test('ignores delayed meal-plan results from a different account or week', () => {
  const oldWeek = { accountId: 'account-1', weekStart: '2026-11-23' };
  const currentWeek = { accountId: 'account-1', weekStart: '2026-11-30' };
  const newAccountWeek = { accountId: 'account-2', weekStart: currentWeek.weekStart };
  const change = { ...currentWeek, change: { type: 'clear' } };
  const currentMeals = [{ _id: 'meal-2' }];
  const newAccountMeals = [{ _id: 'meal-3' }];

  let plan = mealPlanReducer(undefined, loadWeekPlan.pending('old-week-load', oldWeek));
  plan = mealPlanReducer(plan, loadWeekPlan.pending('current-week-load', currentWeek));
  plan = mealPlanReducer(plan, loadWeekPlan.fulfilled([], 'old-week-load', oldWeek));
  expect(plan.loadRequestId).toBe('current-week-load');
  plan = mealPlanReducer(plan, loadWeekPlan.fulfilled(currentMeals, 'current-week-load', currentWeek));
  expect(plan.entries).toEqual(currentMeals);

  plan = mealPlanReducer(plan, saveWeekPlan.pending('old-account-save', change));
  plan = mealPlanReducer(plan, loginSuccess({ user: { id: newAccountWeek.accountId }, token: 'new-token' }));
  expect(plan.entries).toEqual([]);
  plan = mealPlanReducer(plan, loadWeekPlan.pending('new-account-load', newAccountWeek));
  plan = mealPlanReducer(plan, loadWeekPlan.fulfilled(newAccountMeals, 'new-account-load', newAccountWeek));
  plan = mealPlanReducer(plan, saveWeekPlan.fulfilled(null, 'old-account-save', change));
  expect(plan).toMatchObject({ ...newAccountWeek, entries: newAccountMeals });
});

test('combines grocery amounts only for matching ingredient names and units', () => {
  const entries = [{
    recipe: { ingredients: [{ name: ' Cà chua ', unit: 'quả', quantity: 2 }] }
  }, {
    recipe: {
      ingredients: [
        { name: 'CÀ CHUA', unit: ' QUẢ ', quantity: '3' },
        { name: 'Cà chua', unit: 'gram', quantity: 200 }
      ]
    }
  }, { recipe: null }];

  expect(getGroceryList(entries)).toEqual([
    { key: 'cà chua\u0000quả', name: 'cà chua', unit: 'quả', quantity: 5 },
    { key: 'cà chua\u0000gram', name: 'cà chua', unit: 'gram', quantity: 200 }
  ]);
});

test('shows the 404 page with a link back home', () => {
  renderPage('/trang-khong-ton-tai');
  expect(screen.getByRole('heading', { name: '404' })).toBeVisible();
  expect(screen.getByRole('link', { name: /quay về trang chủ/i })).toHaveAttribute('href', '/');
});

test('restores a saved session when reopening a protected page', async () => {
  const user = { ...session.user, _id: session.user.id };
  localStorage.setItem('auth', JSON.stringify({ user, token: session.token }));

  const { store } = renderPage('/my-recipes');
  expect(screen.getByRole('heading', { name: /sổ tay cá nhân/i })).toBeVisible();
  expect(await screen.findByText('Bạn chưa đăng công thức nấu ăn nào.')).toBeVisible();
  expect(store.getState().auth).toMatchObject({ user, isAuthenticated: true });
});

test('restores old sessions only when the current storage key is absent', () => {
  const user = { ...session.user, _id: session.user.id };
  localStorage.setItem('current_user', JSON.stringify(user));
  localStorage.setItem('access_token', session.token);
  expect(authReducer(undefined, { type: 'init' }).isAuthenticated).toBe(true);

  localStorage.setItem('auth', JSON.stringify({ user: null, token: null }));
  expect(authReducer(undefined, { type: 'init' }).isAuthenticated).toBe(false);
});

test('toggles the login password with the keyboard and keeps the typed value', () => {
  renderPage('/login');
  const password = screen.getByLabelText('Mật khẩu');
  expect(password).toHaveAttribute('type', 'password');
  fireEvent.change(password, { target: { value: 'TestPassword123' } });

  const toggle = screen.getByRole('button', { name: 'Hiện mật khẩu' });
  toggle.focus();
  userEvent.keyboard('{Enter}');
  expect(password).toHaveAttribute('type', 'text');
  expect(password).toHaveValue('TestPassword123');
  expect(screen.getByRole('button', { name: 'Ẩn mật khẩu' })).toHaveFocus();
  userEvent.keyboard('[Space]');
  expect(password).toHaveAttribute('type', 'password');
  expect(axiosClient.post).not.toHaveBeenCalled();
});

test('toggles the two registration passwords separately and catches a mismatch', () => {
  renderPage('/register');
  const password = screen.getByLabelText('Mật khẩu');
  const confirmation = screen.getByLabelText('Xác nhận mật khẩu');
  fireEvent.change(screen.getByLabelText('Họ và tên'), { target: { value: 'Nguyễn An' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'an@example.com' } });
  fireEvent.change(password, { target: { value: 'TestPassword123' } });
  fireEvent.change(confirmation, { target: { value: 'Different123' } });

  fireEvent.click(screen.getByRole('button', { name: 'Hiện xác nhận mật khẩu' }));
  expect(confirmation).toHaveAttribute('type', 'text');
  expect(confirmation).toHaveValue('Different123');
  expect(password).toHaveAttribute('type', 'password');
  fireEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }));
  fireEvent.click(screen.getByRole('button', { name: 'Ẩn xác nhận mật khẩu' }));
  expect(password).toHaveAttribute('type', 'text');
  expect(password).toHaveValue('TestPassword123');
  expect(confirmation).toHaveAttribute('type', 'password');

  fireEvent.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Mật khẩu xác nhận không khớp.');
  expect(axiosClient.post).not.toHaveBeenCalled();
});

test('displays an invalid login error and keeps the login form available', async () => {
  axiosClient.post.mockRejectedValueOnce({
    response: { status: 401, data: { message: 'Tài khoản hoặc mật khẩu không đúng' } }
  });
  renderPage('/login');
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'an@example.com' } });
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'WrongPass123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Tài khoản hoặc mật khẩu không đúng');
  expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled();
});

test('explains when the login request cannot reach the server', async () => {
  axiosClient.post.mockRejectedValueOnce({ request: {} });
  renderPage('/login');
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'an@example.com' } });
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'TestPassword123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Không kết nối được với máy chủ.');
  expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeEnabled();
});

test('returns to the requested member page after successful login', async () => {
  axiosClient.post.mockResolvedValueOnce(session);
  const { store } = renderPage('/my-recipes?from=home#list');
  fireEvent.change(await screen.findByLabelText('Email'), { target: { value: 'an@example.com' } });
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'TestPassword123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));

  expect(await screen.findByRole('heading', { name: /sổ tay cá nhân/i })).toBeVisible();
  expect(await screen.findByText('Bạn chưa đăng công thức nấu ăn nào.')).toBeVisible();
  expect(axiosClient.post).toHaveBeenCalledWith('/auth/login', {
    email: 'an@example.com',
    password: 'TestPassword123'
  }, { skipAuth: true });
  expect(window.location.search).toBe('?from=home');
  expect(window.location.hash).toBe('#list');
  expect(store.getState().auth.user._id).toBe('account-1');
});

test('creates an account with the API and signs in as the returned member', async () => {
  axiosClient.post.mockResolvedValueOnce(session);
  const { store } = renderPage('/register');
  fireEvent.change(screen.getByLabelText('Họ và tên'), { target: { value: ' Nguyễn An ' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'an@example.com' } });
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'TestPassword123' } });
  fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu'), { target: { value: 'TestPassword123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));

  expect(await screen.findByRole('button', { name: 'Đăng xuất' })).toBeVisible();
  expect(await screen.findByText(/không tìm thấy công thức nào/i)).toBeVisible();
  expect(axiosClient.post).toHaveBeenCalledWith('/auth/register', {
    name: 'Nguyễn An',
    email: 'an@example.com',
    password: 'TestPassword123'
  }, { skipAuth: true });
  expect(store.getState().auth).toMatchObject({
    isAuthenticated: true,
    user: { _id: 'account-1', role: 'member' }
  });
});

test('saves a real recipe favorite and posts a member review through the API', async () => {
  const user = { ...session.user, _id: session.user.id };
  localStorage.setItem('auth', JSON.stringify({ user, token: session.token }));
  axiosClient.get.mockImplementation(async (path) => {
    if (path === '/recipes/recipe-1') return { data: catalogRecipe };
    return { data: [] };
  });
  axiosClient.post.mockResolvedValueOnce({ data: [catalogRecipe] }).mockResolvedValueOnce({
    data: { _id: 'review-1', rating: 4, comment: 'Món này dễ nấu', createdAt: '2026-12-05T00:00:00Z' },
    averageRating: 4,
    reviewCount: 1
  });
  axiosClient.delete.mockResolvedValueOnce({ data: [] });

  const { store } = renderPage('/recipes/recipe-1');
  const favorite = await screen.findByRole('button', { name: /lưu món yêu thích/i });
  fireEvent.click(favorite);
  expect(await screen.findByRole('button', { name: /đã lưu vào yêu thích/i })).toHaveAttribute('aria-pressed', 'true');
  expect(axiosClient.post).toHaveBeenCalledWith('/favorites/recipe-1');
  expect(store.getState().auth.user.favorites).toEqual(['recipe-1']);

  fireEvent.click(screen.getByRole('button', { name: /đã lưu vào yêu thích/i }));
  expect(await screen.findByRole('button', { name: /lưu món yêu thích/i })).toHaveAttribute('aria-pressed', 'false');
  expect(axiosClient.delete).toHaveBeenCalledWith('/favorites/recipe-1');

  fireEvent.click(screen.getByRole('button', { name: '4 sao' }));
  fireEvent.change(screen.getByLabelText('Nội dung nhận xét'), { target: { value: 'Món này dễ nấu' } });
  fireEvent.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));
  expect(await screen.findByText('Món này dễ nấu')).toBeVisible();
  expect(axiosClient.post).toHaveBeenCalledWith('/recipes/recipe-1/reviews', { rating: 4, comment: 'Món này dễ nấu' });
});

test('approves a pending recipe in admin dashboard and displays it on the homepage', async () => {
  const adminUser = { _id: 'admin-1', name: 'Quản trị viên', email: 'admin@example.com', role: 'admin', favorites: [] };
  const pendingRecipe = { ...catalogRecipe, _id: 'recipe-pending', title: 'Bánh mì chảo', status: 'pending' };
  let approvedRecipes = [];

  localStorage.setItem('auth', JSON.stringify({ user: adminUser, token: session.token }));
  axiosClient.get.mockImplementation(async (path) => {
    if (path === '/admin/recipes') return { data: [pendingRecipe] };
    if (path === '/recipes') return { data: approvedRecipes, pagination: { total: approvedRecipes.length, totalPages: 1 } };
    return { data: [] };
  });
  axiosClient.patch.mockImplementationOnce(async () => {
    approvedRecipes = [{ ...pendingRecipe, status: 'approved' }];
    return { data: { ...pendingRecipe, status: 'approved' } };
  });

  renderPage('/admin/approve');
  expect(await screen.findByRole('link', { name: 'Bánh mì chảo' })).toBeVisible();

  fireEvent.click(screen.getByRole('button', { name: /duyệt bài/i }));
  expect(await screen.findByText(/đã duyệt công thức và hiển thị trên trang chủ/i)).toBeVisible();
  expect(axiosClient.patch).toHaveBeenCalledWith('/admin/recipes/recipe-pending/status', { status: 'approved' });

  fireEvent.click(screen.getByRole('link', { name: 'Khám phá' }));
  expect(await screen.findByRole('link', { name: 'Bánh mì chảo' })).toBeVisible();
});

test('hides a review in admin moderation so it is excluded on the recipe detail page', async () => {
  const adminUser = { _id: 'admin-1', name: 'Quản trị viên', email: 'admin@example.com', role: 'admin', favorites: [] };
  const reviewRecord = {
    _id: 'review-1',
    recipeId: { _id: catalogRecipe._id, title: catalogRecipe.title },
    userId: { _id: 'account-1', name: 'Nguyễn An' },
    rating: 4,
    comment: 'Bình luận cần ẩn',
    isHidden: false,
    createdAt: '2026-12-05T00:00:00Z'
  };
  let visibleReviews = [reviewRecord];

  localStorage.setItem('auth', JSON.stringify({ user: adminUser, token: session.token }));
  axiosClient.get.mockImplementation(async (path) => {
    if (path === '/admin/recipes') return { data: [catalogRecipe] };
    if (path === '/admin/reviews') return { data: [reviewRecord] };
    if (path === `/recipes/${catalogRecipe._id}`) return { data: catalogRecipe };
    if (path === `/recipes/${catalogRecipe._id}/reviews`) return { data: visibleReviews };
    return { data: [] };
  });
  axiosClient.patch.mockImplementationOnce(async () => {
    visibleReviews = [];
    return { data: { ...reviewRecord, isHidden: true }, averageRating: 0, reviewCount: 0 };
  });

  renderPage('/admin/approve');
  fireEvent.click(screen.getByRole('button', { name: /bình luận vi phạm/i }));
  expect(await screen.findByText('Bình luận cần ẩn')).toBeVisible();

  fireEvent.click(screen.getByRole('button', { name: /ẩn bình luận/i }));
  expect(await screen.findByText(/đã ẩn bình luận/i)).toBeVisible();
  expect(axiosClient.patch).toHaveBeenCalledWith('/admin/reviews/review-1/visibility', { isHidden: true });

  fireEvent.click(screen.getByRole('link', { name: new RegExp(catalogRecipe.title) }));
  expect(await screen.findByRole('heading', { name: catalogRecipe.title })).toBeVisible();
  expect(await screen.findByRole('heading', { name: /đánh giá & bình luận \(0\)/i })).toBeVisible();
  expect(screen.queryByText('Bình luận cần ẩn')).not.toBeInTheDocument();
});
