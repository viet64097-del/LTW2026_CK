const DAY_LABELS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

export const MEAL_TYPES = [
  { key: 'breakfast', label: '☀️ Bữa Sáng' },
  { key: 'lunch', label: '🌤️ Bữa Trưa' },
  { key: 'dinner', label: '🌙 Bữa Tối' }
];

export function getWeekDays(today = new Date()) {
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);

  return DAY_LABELS.map((label, offset) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + offset);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return { label, date: `${date.getFullYear()}-${month}-${day}`, dayOfMonth: `${day}/${month}` };
  });
}

export function getGroceryList(entries) {
  const items = new Map();

  for (const { recipe } of entries) {
    for (const ingredient of recipe?.ingredients ?? []) {
      const name = ingredient.name?.trim().toLowerCase();
      const unit = ingredient.unit?.trim();
      if (!name || !unit) continue;

      const key = `${name}\u0000${unit.toLowerCase()}`;
      const item = items.get(key) ?? { key, name, unit, quantity: 0 };
      item.quantity += Number(ingredient.quantity) || 0;
      items.set(key, item);
    }
  }

  return [...items.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}
