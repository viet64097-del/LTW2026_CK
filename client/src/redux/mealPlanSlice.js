import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { mealPlanApi } from '../api/mealPlanApi';
import { toRecipe } from '../utils/recipeData';
import { loginSuccess, logout } from './authSlice';

const initialState = {
  accountId: null,
  weekStart: null,
  entries: [],
  loadRequestId: null,
  saveRequestId: null,
  loadError: '',
  saveError: ''
};

export function selectWeekPlan({ mealPlan }, accountId, weekStart) {
  return mealPlan.accountId === accountId && mealPlan.weekStart === weekStart ? mealPlan : null;
}

export const loadWeekPlan = createAsyncThunk(
  'mealPlan/load',
  async ({ weekStart }, { signal, rejectWithValue }) => {
    try {
      const { data } = await mealPlanApi.list(weekStart, signal);
      return data.map(({ recipeId, ...entry }) => ({
        ...entry,
        recipe: recipeId ? toRecipe(recipeId) : null
      }));
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Chưa thể tải thực đơn tuần.');
    }
  },
  {
    condition: ({ accountId, weekStart }, { getState }) => {
      const state = getState();
      return state.auth.user?._id === accountId && !selectWeekPlan(state, accountId, weekStart)?.saveRequestId;
    }
  }
);

export const saveWeekPlan = createAsyncThunk(
  'mealPlan/save',
  async ({ weekStart, change }, { rejectWithValue }) => {
    try {
      switch (change.type) {
        case 'add': {
          const { date, mealType, recipe } = change;
          const { data } = await mealPlanApi.add({ date, mealType, recipeId: recipe._id });
          return { ...data, recipe };
        }
        case 'remove':
          await mealPlanApi.remove(change.id);
          return change.id;
        case 'clear':
          await mealPlanApi.clearWeek(weekStart);
          return null;
        default:
          return rejectWithValue('Thay đổi thực đơn không hợp lệ.');
      }
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Chưa thể lưu thay đổi thực đơn.');
    }
  },
  {
    condition: ({ accountId, weekStart }, { getState }) => {
      const state = getState();
      const plan = selectWeekPlan(state, accountId, weekStart);
      return state.auth.user?._id === accountId && Boolean(plan && !plan.loadRequestId && !plan.saveRequestId);
    }
  }
);

const mealPlanSlice = createSlice({
  name: 'mealPlan',
  initialState,
  reducers: {
    clearSaveError: (state) => {
      state.saveError = '';
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginSuccess, () => initialState)
      .addCase(logout, () => initialState)
      .addCase(loadWeekPlan.pending, (state, { meta }) => {
        const { accountId, weekStart } = meta.arg;
        if (state.accountId !== accountId || state.weekStart !== weekStart) {
          return { ...initialState, accountId, weekStart, loadRequestId: meta.requestId };
        }
        state.loadRequestId = meta.requestId;
        state.loadError = '';
      })
      .addCase(loadWeekPlan.fulfilled, (state, { payload, meta }) => {
        if (state.loadRequestId !== meta.requestId) return;
        state.entries = payload;
        state.loadRequestId = null;
      })
      .addCase(loadWeekPlan.rejected, (state, { payload, meta }) => {
        if (state.loadRequestId !== meta.requestId) return;
        state.loadRequestId = null;
        if (!meta.aborted) state.loadError = payload || 'Chưa thể tải thực đơn tuần.';
      })
      .addCase(saveWeekPlan.pending, (state, { meta }) => {
        state.saveRequestId = meta.requestId;
        state.saveError = '';
      })
      .addCase(saveWeekPlan.fulfilled, (state, { payload, meta }) => {
        if (state.saveRequestId !== meta.requestId) return;
        state.saveRequestId = null;
        switch (meta.arg.change.type) {
          case 'add':
            state.entries = [...state.entries, payload];
            break;
          case 'remove':
            state.entries = state.entries.filter(({ _id }) => _id !== payload);
            break;
          case 'clear':
            state.entries = [];
            break;
          default:
            break;
        }
      })
      .addCase(saveWeekPlan.rejected, (state, { payload, meta }) => {
        if (state.saveRequestId !== meta.requestId) return;
        state.saveRequestId = null;
        state.saveError = payload || 'Chưa thể lưu thay đổi thực đơn.';
      });
  }
});

export const { clearSaveError } = mealPlanSlice.actions;
export default mealPlanSlice.reducer;
