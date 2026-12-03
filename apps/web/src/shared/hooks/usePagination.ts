import { useState, useCallback } from 'react';

export function usePagination(initialPage = 1, initialLimit = 20) {
  const [page, setPage] = useState(initialPage);
  const [limit, setLimit] = useState(initialLimit);
  const [total, setTotal] = useState(0);

  const totalPages = Math.ceil(total / limit) || 1;
  const hasNext = page < totalPages;
  const hasPrev = page > 1;
  const offset = (page - 1) * limit;

  const goNext = useCallback(() => setPage(p => Math.min(p + 1, totalPages)), [totalPages]);
  const goPrev = useCallback(() => setPage(p => Math.max(p - 1, 1)), []);

  return { page, limit, setPage, setLimit, offset, total, setTotal, totalPages, hasNext, hasPrev, goNext, goPrev };
}
