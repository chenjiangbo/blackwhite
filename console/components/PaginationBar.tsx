'use client';

import type { PaginationMeta } from '@/lib/types';

export default function PaginationBar({
  pagination,
  onPageChange,
}: {
  pagination: PaginationMeta | undefined;
  onPageChange: (page: number) => void;
}) {
  if (!pagination || pagination.total_pages <= 1) {
    return null;
  }

  return (
    <div className="flex items-center justify-between gap-4 border-t border-outline-variant/10 px-4 py-3 text-xs">
      <div className="font-mono text-neutral-500">
        Page {pagination.page} / {pagination.total_pages} · Total {pagination.total}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          className="rounded border border-outline-variant/20 px-3 py-1 font-label uppercase tracking-widest text-neutral-400 disabled:opacity-40"
        >
          Prev
        </button>
        <button
          type="button"
          disabled={pagination.page >= pagination.total_pages}
          onClick={() => onPageChange(pagination.page + 1)}
          className="rounded border border-outline-variant/20 px-3 py-1 font-label uppercase tracking-widest text-neutral-400 disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
