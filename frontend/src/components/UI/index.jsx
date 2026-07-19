// StatusBadge
export function StatusBadge({ status }) {
  const map = {
    up: { label: 'Up', cls: 'badge-success' },
    down: { label: 'Down', cls: 'badge-danger' },
    warning: { label: 'Warning', cls: 'badge-warning' },
    active: { label: 'Active', cls: 'badge-success' },
    inactive: { label: 'Inactive', cls: 'badge-danger' },
    html: { label: 'HTML', cls: 'badge-info' },
    rich: { label: 'Rich Text', cls: 'badge-purple' },
    workflow: { label: 'Workflow', cls: 'badge-info' },
    email: { label: 'Email', cls: 'badge-success' },
    error: { label: 'Error', cls: 'badge-danger' },
    audit: { label: 'Audit', cls: 'badge-warning' },
    activity: { label: 'Activity', cls: 'badge-purple' },
  };
  const { label, cls } = map[status?.toLowerCase()] || { label: status, cls: 'badge-default' };
  return <span className={`badge ${cls}`}>{label}</span>;
}

// Pagination
export function Pagination({ page, pages, total, limit, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="pagination">
      <span className="pagination-info">
        Showing {Math.min((page - 1) * limit + 1, total)}–{Math.min(page * limit, total)} of {total}
      </span>
      <div className="pagination-controls">
        <button className="btn btn-ghost btn-sm" onClick={() => onPage(page - 1)} disabled={page <= 1}>←</button>
        {Array.from({ length: Math.min(pages, 7) }, (_, i) => {
          const p = pages <= 7 ? i + 1 : page <= 4 ? i + 1 : page >= pages - 3 ? pages - 6 + i : page - 3 + i;
          return (
            <button key={p} className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-ghost'}`} onClick={() => onPage(p)}>
              {p}
            </button>
          );
        })}
        <button className="btn btn-ghost btn-sm" onClick={() => onPage(page + 1)} disabled={page >= pages}>→</button>
      </div>
    </div>
  );
}

// SearchBar
export function SearchBar({ value, onChange, placeholder = 'Search...' }) {
  return (
    <div className="search-bar">
      <span className="search-icon">🔍</span>
      <input
        type="text"
        className="form-input search-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}

// FormInput
export function FormInput({ label, error, ...props }) {
  return (
    <div className="form-group">
      {label && <label className="form-label">{label}</label>}
      <input className={`form-input ${error ? 'form-input-error' : ''}`} {...props} />
      {error && <span className="form-error">{error}</span>}
    </div>
  );
}

// FormSelect
export function FormSelect({ label, error, children, ...props }) {
  return (
    <div className="form-group">
      {label && <label className="form-label">{label}</label>}
      <select className={`form-input form-select ${error ? 'form-input-error' : ''}`} {...props}>
        {children}
      </select>
      {error && <span className="form-error">{error}</span>}
    </div>
  );
}

// Modal
export function Modal({ open, onClose, title, children, width = '540px' }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: width }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

// ConfirmDialog
export function ConfirmDialog({ open, onClose, onConfirm, title, message, loading }) {
  return (
    <Modal open={open} onClose={onClose} title={title} width="400px">
      <p className="text-muted mb-4">{message}</p>
      <div className="flex gap-2 justify-end">
        <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
          {loading ? 'Deleting...' : 'Delete'}
        </button>
      </div>
    </Modal>
  );
}

// DataTable
export function DataTable({ columns, data, loading, emptyMessage = 'No data found' }) {
  if (loading) return (
    <div className="table-container">
      <table className="data-table">
        <thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: 5 }).map((_, i) => (
            <tr key={i}>{columns.map((c) => <td key={c.key}><div className="skeleton" /></td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  if (!data?.length) return (
    <div className="table-container">
      <table className="data-table">
        <thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
        <tbody><tr><td colSpan={columns.length} style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>{emptyMessage}</td></tr></tbody>
      </table>
    </div>
  );

  return (
    <div className="table-container">
      <table className="data-table">
        <thead>
          <tr>{columns.map((c) => <th key={c.key} style={c.style}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={row.id || i}>
              {columns.map((c) => (
                <td key={c.key} style={c.style}>
                  {c.render ? c.render(row) : row[c.key] ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// PageHeader
export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="page-header">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {action && <div className="page-header-action">{action}</div>}
    </div>
  );
}

// Card
export function Card({ children, className = '' }) {
  return <div className={`card ${className}`}>{children}</div>;
}
