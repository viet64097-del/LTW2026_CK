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
  const items = entries.flatMap(({ recipe }) => recipe?.ingredients ?? [])
    .reduce((grouped, ingredient) => {
      const name = ingredient.name?.trim().toLowerCase();
      const unit = ingredient.unit?.trim();
      if (!name || !unit) return grouped;

      const key = `${name}\u0000${unit.toLowerCase()}`;
      const item = grouped.get(key) ?? { key, name, unit, quantity: 0 };
      item.quantity += Number(ingredient.quantity) || 0;
      grouped.set(key, item);
      return grouped;
    }, new Map());

  return [...items.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}
