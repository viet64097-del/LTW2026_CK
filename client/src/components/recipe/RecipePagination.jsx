export default function RecipePagination({ page, totalPages, onPageChange }) {
  if (totalPages < 2) return null;

  return (
    <nav aria-label="Phân trang công thức" style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 20 }}>
      <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        Trang trước
      </button>
      <span>Trang {page} / {totalPages}</span>
      <button type="button" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
        Trang sau
      </button>
    </nav>
  );
}
