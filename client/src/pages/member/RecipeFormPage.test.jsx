import { configureStore } from '@reduxjs/toolkit';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import { recipeApi } from '../../api/recipeApi';
import MyRecipesPage from './MyRecipesPage';
import RecipeFormPage from './RecipeFormPage';

jest.mock('../../api/adminApi', () => ({ adminApi: { getCategories: jest.fn() } }));
jest.mock('../../api/recipeApi', () => ({ recipeApi: { create: jest.fn(), getMine: jest.fn() } }));

async function submitRecipe() {
    const store = configureStore({ reducer: { auth: (state = { user: { favorites: [] } }) => state } });
    render(
        <Provider store={store}>
            <MemoryRouter initialEntries={['/recipes/create']}>
                <Routes>
                    <Route path="/recipes/create" element={<RecipeFormPage />} />
                    <Route path="/my-recipes" element={<MyRecipesPage />} />
                </Routes>
            </MemoryRouter>
        </Provider>
    );

    fireEvent.change(await screen.findByLabelText('Tên món ăn *'), { target: { value: 'Canh cải' } });
    fireEvent.change(screen.getByLabelText('Mô tả món ăn *'), { target: { value: 'Món canh dễ nấu.' } });
    fireEvent.change(screen.getByLabelText('Tên nguyên liệu'), { target: { value: 'Cải xanh' } });
    fireEvent.change(screen.getByLabelText('Số lượng'), { target: { value: '200' } });
    fireEvent.change(screen.getByLabelText('Cách thực hiện'), { target: { value: 'Nấu chín rau.' } });
    fireEvent.click(screen.getByRole('button', { name: /đăng công thức/i }));
}

beforeEach(() => {
    jest.clearAllMocks();
    adminApi.getCategories.mockResolvedValue({ data: [{ _id: 'category', name: 'Món canh' }] });
    recipeApi.getMine.mockResolvedValue({ data: [] });
});

test('opens a success dialog on the personal recipes page after the API confirms creation', async () => {
    let completeSave;
    recipeApi.create.mockReturnValueOnce(new Promise((resolve) => { completeSave = resolve; }));

    await submitRecipe();
    expect(recipeApi.create).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await act(async () => { completeSave({ data: { _id: 'recipe' } }); });
    const dialog = await screen.findByRole('dialog', { name: 'Đăng công thức thành công' });
    expect(dialog).toHaveTextContent('đang chờ quản trị viên duyệt');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Đã hiểu' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /sổ tay cá nhân/i })).toBeVisible();
});

test('keeps the form open and shows the API error when creation fails', async () => {
    recipeApi.create.mockRejectedValueOnce({ response: { data: { message: 'Danh mục không tồn tại' } } });

    await submitRecipe();

    expect(await screen.findByRole('alert')).toHaveTextContent('Danh mục không tồn tại');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Tên món ăn *')).toHaveValue('Canh cải');
});
