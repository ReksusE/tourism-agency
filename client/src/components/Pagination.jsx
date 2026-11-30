function pageList(page, pages) {
  const set = new Set([1, pages, page - 1, page, page + 1]);
  const nums = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out = [];
  nums.forEach((n, i) => {
    if (i && n - nums[i - 1] > 1) out.push('…');
    out.push(n);
  });
  return out;
}

export default function Pagination({ meta, onPage, onLimit }) {
  if (!meta) return null;
  const { page, pages, total, limit } = meta;
  return (
    <div className="pagination">
      <span className="muted">Всего: {total}</span>
      <div className="pages">
        <button className="btn btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Назад">‹</button>
        {pageList(page, pages).map((p, i) =>
          p === '…' ? (
            <span key={`d${i}`} className="muted">…</span>
          ) : (
            <button key={p} className={`btn btn-sm ${p === page ? 'btn-primary' : ''}`} onClick={() => onPage(p)}>
              {p}
            </button>
          )
        )}
        <button className="btn btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Вперёд">›</button>
      </div>
      <label className="muted per-page">
        На странице:
        <select value={limit} onChange={(e) => onLimit(Number(e.target.value))}>
          {[5, 10, 20, 50].map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
