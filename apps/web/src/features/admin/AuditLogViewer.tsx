import { useState, useEffect, useMemo } from 'react';
import { ScrollText, Filter, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Badge, Card, Pagination, LoadingSpinner, Input } from '../../shared/components/ui';
import { usePagination } from '../../shared/hooks/usePagination';
import type { AuditLogEntry } from '../../shared/types';

const actionLabels: Record<string, string> = {
  'user.suspended': 'User Suspended', 'user.unsuspended': 'User Unsuspended', 'user.deleted': 'User Deleted',
  'user.impersonation_started': 'Impersonation Started', 'tutor.verified': 'Tutor Verified', 'tutor.unverified': 'Tutor Unverified',
  'tutor.restricted': 'Tutor Restricted', 'tutor.unrestricted': 'Tutor Unrestricted',
  'payment.approved': 'Payment Approved', 'payment.rejected': 'Payment Rejected', 'payment.refunded': 'Payment Refunded',
  'feature_flag.created': 'Flag Created', 'feature_flag.updated': 'Flag Updated', 'feature_flag.deleted': 'Flag Deleted',
  'review.hidden': 'Review Hidden', 'review.unhidden': 'Review Unhidden',
  'ticket.updated': 'Ticket Updated', 'release.created': 'Release Created',
};

export default function AuditLogViewer() {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterAction, setFilterAction] = useState('');
  const [filterTarget, setFilterTarget] = useState('');
  const { page, setPage, limit, total, setTotal, totalPages, offset } = usePagination(1, 20);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (filterAction) params.set('action', filterAction);
    if (filterTarget) params.set('target_type', filterTarget);
    api.get<{ data: AuditLogEntry[]; meta: { total: number } }>(`/admin/audit-log?${params}`)
      .then(res => { setEntries(res.data); setTotal(res.meta.total || res.data.length); })
      .catch(err => setError(err?.message || 'Failed to load'))
      .finally(() => setLoading(false));
  }, [page, filterAction, filterTarget]);

  const actionBadge = (action: string) => {
    if (action.includes('delete') || action.includes('suspend') || action.includes('refund') || action.includes('restrict')) return 'error' as const;
    if (action.includes('approve') || action.includes('verify') || action.includes('created') || action.includes('unhidden') || action.includes('unrestricted') || action.includes('unsuspend')) return 'success' as const;
    return 'warning' as const;
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner className="w-8 h-8" /></div>;
  if (error) return <div className="p-6 flex items-center gap-2 text-red-500"><AlertCircle className="w-5 h-5" />{error}</div>;

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Audit Log</h2>
      <div className="flex gap-3 mb-4">
        <select value={filterAction} onChange={e => { setFilterAction(e.target.value); setPage(1); }} className="px-3 py-2 bg-white/50 backdrop-blur-md border border-white/60 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/25">
          <option value="">All actions</option>
          {Object.entries(actionLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={filterTarget} onChange={e => { setFilterTarget(e.target.value); setPage(1); }} className="px-3 py-2 bg-white/50 backdrop-blur-md border border-white/60 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/25">
          <option value="">All targets</option>
          <option value="user">User</option>
          <option value="tutor">Tutor</option>
          <option value="payment">Payment</option>
          <option value="feature_flag">Feature Flag</option>
          <option value="review">Review</option>
          <option value="ticket">Ticket</option>
        </select>
      </div>
      <Card padding={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/50 text-gray-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-4 py-3 font-medium w-8"></th>
                <th className="text-left px-4 py-3 font-medium">Action</th>
                <th className="text-left px-4 py-3 font-medium">Actor</th>
                <th className="text-left px-4 py-3 font-medium">Target</th>
                <th className="text-left px-4 py-3 font-medium">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100/50">
              {entries.map(entry => (
                <>
                  <tr key={entry.id} className="hover:bg-white/40 transition-colors cursor-pointer" onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}>
                    <td className="px-4 py-3">{expandedId === entry.id ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}</td>
                    <td className="px-4 py-3"><Badge variant={actionBadge(entry.action)}>{actionLabels[entry.action] || entry.action}</Badge></td>
                    <td className="px-4 py-3 text-gray-500 text-xs font-mono">{entry.actor_email || entry.actor_id?.slice(0, 8)}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{entry.target_type}{entry.target_id ? ` / ${entry.target_id.slice(0, 8)}` : ''}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{new Date(entry.created_at).toLocaleString()}</td>
                  </tr>
                  {expandedId === entry.id && (
                    <tr key={`${entry.id}-detail`}>
                      <td colSpan={5} className="px-4 py-3 bg-gray-50/30">
                        <div className="grid grid-cols-2 gap-4 text-xs">
                          {entry.reason && <div><span className="font-medium text-gray-700">Reason:</span> <span className="text-gray-600">{entry.reason}</span></div>}
                          {entry.actor_ip && <div><span className="font-medium text-gray-700">IP:</span> <span className="text-gray-600 font-mono">{entry.actor_ip}</span></div>}
                          {entry.before_state && <div><span className="font-medium text-gray-700">Before:</span> <pre className="text-gray-600 font-mono mt-1 bg-white/50 p-2 rounded">{JSON.stringify(entry.before_state, null, 2)}</pre></div>}
                          {entry.after_state && <div><span className="font-medium text-gray-700">After:</span> <pre className="text-gray-600 font-mono mt-1 bg-white/50 p-2 rounded">{JSON.stringify(entry.after_state, null, 2)}</pre></div>}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
              {entries.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-gray-400">No audit entries</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-gray-100/50"><Pagination page={page} totalPages={totalPages} onPageChange={setPage} /></div>
      </Card>
    </div>
  );
}
