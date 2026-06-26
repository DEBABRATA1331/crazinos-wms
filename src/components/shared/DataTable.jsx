import React, { useState, useMemo, useCallback, useRef } from 'react';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';

// Defined OUTSIDE component to prevent remount on every render (fixes cursor jump glitch)
function SortIcon({ sortKey, col, sortDir }) {
  if (sortKey !== col) return <span className="opacity-30"><ChevronUp size={12} /></span>;
  return sortDir === 'asc'
    ? <ChevronUp size={12} className="text-brand-red" />
    : <ChevronDown size={12} className="text-brand-red" />;
}

export default function DataTable({
  columns,
  data,
  searchFields = [],
  pageSize = 15,
  loading = false,
  emptyMessage = 'No records found',
  actions,
  onRowClick,
}) {
  const [query,    setQuery]   = useState('');
  const [page,     setPage]    = useState(1);
  const [sortKey,  setSortKey] = useState(null);
  const [sortDir,  setSortDir] = useState('asc');
  const inputRef = useRef(null);

  const filtered = useMemo(() => {
    let items = data || [];
    if (query && searchFields.length) {
      const q = query.toLowerCase();
      items = items.filter(row =>
        searchFields.some(f => String(row[f] ?? '').toLowerCase().includes(q))
      );
    }
    if (sortKey) {
      items = [...items].sort((a, b) => {
        const av = a[sortKey] ?? '';
        const bv = b[sortKey] ?? '';
        const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }
    return items;
  }, [data, query, sortKey, sortDir, searchFields]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage   = Math.min(page, totalPages);
  const pageData   = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSort = useCallback((key) => {
    setSortKey(prev => {
      if (prev === key) {
        setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        return prev;
      }
      setSortDir('asc');
      return key;
    });
    setPage(1);
  }, []);

  // Capture value synchronously to avoid stale closure cursor issue
  const handleSearch = useCallback((e) => {
    const val = e.target.value;
    setQuery(val);
    setPage(1);
  }, []);

  const clearSearch = useCallback(() => {
    setQuery('');
    setPage(1);
    inputRef.current?.focus();
  }, []);

  return (
    <div>
      {/* Search bar */}
      {searchFields.length > 0 && (
        <div className="flex items-center gap-2 mb-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2 w-full max-w-sm border border-gray-200 dark:border-gray-700 focus-within:border-brand-red transition-colors">
          <Search size={15} className="text-gray-400 flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={handleSearch}
            placeholder="Search…"
            className="bg-transparent text-sm outline-none flex-1 text-gray-700 dark:text-gray-300 placeholder:text-gray-400"
          />
          {query && (
            <button onClick={clearSearch} className="text-gray-400 hover:text-gray-600 flex-shrink-0">
              <X size={14} />
            </button>
          )}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-800">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map(col => (
                <th
                  key={col.key}
                  onClick={() => col.sortable !== false && handleSort(col.key)}
                  className={col.sortable !== false ? 'cursor-pointer select-none' : ''}
                  style={{ width: col.width }}
                >
                  <div className="flex items-center gap-1">
                    {col.label}
                    {col.sortable !== false && (
                      <SortIcon sortKey={sortKey} col={col.key} sortDir={sortDir} />
                    )}
                  </div>
                </th>
              ))}
              {actions && <th style={{ width: 120 }}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {columns.map(c => (
                    <td key={c.key}><div className="skeleton h-4 w-full rounded" /></td>
                  ))}
                  {actions && <td><div className="skeleton h-4 w-20 rounded" /></td>}
                </tr>
              ))
            ) : pageData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (actions ? 1 : 0)} className="text-center py-16 text-gray-400">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                      <Search size={20} className="text-gray-300" />
                    </div>
                    <p className="font-medium">{emptyMessage}</p>
                    {query && <p className="text-sm">Try a different search term</p>}
                  </div>
                </td>
              </tr>
            ) : (
              pageData.map((row, i) => (
                <tr
                  key={row.id || row.ProductID || row.MaterialID || row.VendorID || row.PONumber || row.InboundID || row.OutboundID || row.UserID || row.SONumber || row.MovementID || i}
                  onClick={() => onRowClick?.(row)}
                  className={onRowClick ? 'cursor-pointer' : ''}
                >
                  {columns.map(col => (
                    <td key={col.key} className={col.className}>
                      {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
                    </td>
                  ))}
                  {actions && (
                    <td onClick={e => e.stopPropagation()}>
                      {actions(row)}
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {filtered.length > pageSize && (
        <div className="flex items-center justify-between mt-4 text-sm">
          <p className="text-gray-500">
            Showing {((safePage - 1) * pageSize) + 1}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length} records
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="btn btn-ghost btn-icon btn-sm disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let p;
              if (totalPages <= 5) p = i + 1;
              else if (safePage <= 3) p = i + 1;
              else if (safePage >= totalPages - 2) p = totalPages - 4 + i;
              else p = safePage - 2 + i;
              return (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                    p === safePage
                      ? 'bg-brand-red text-white'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  {p}
                </button>
              );
            })}
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="btn btn-ghost btn-icon btn-sm disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
