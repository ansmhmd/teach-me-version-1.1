import { useState, useEffect } from 'react';
import { MessageSquare, AlertCircle, Send, Filter } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Button, Badge, Card, Pagination, LoadingSpinner, Input } from '../../shared/components/ui';
import { usePagination } from '../../shared/hooks/usePagination';
import type { SupportTicket } from '../../shared/types';

const statusVariant = (s: string) => s === 'new' ? 'warning' as const : s === 'in_progress' ? 'default' as const : s === 'resolved' ? 'success' as const : 'error' as const;
const priorityVariant = (p: string) => p === 'urgent' ? 'error' as const : p === 'high' ? 'warning' as const : 'default' as const;

export default function TicketManager() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);
  const { page, setPage, limit, total, setTotal, totalPages, offset } = usePagination(1, 10);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (filterStatus) params.set('status', filterStatus);
    api.get<{ data: SupportTicket[]; meta: { total: number } }>(`/admin/tickets?${params}`)
      .then(res => { setTickets(res.data); setTotal(res.meta.total || res.data.length); })
      .catch(err => setError(err?.message || 'Failed to load'))
      .finally(() => setLoading(false));
  }, [page, filterStatus]);

  const updateStatus = async (id: string, status: string) => {
    try {
      await api.put(`/admin/tickets/${id}`, { status });
      setTickets(prev => prev.map(t => t.id === id ? { ...t, status: status as any } : t));
    } catch (err: any) { setError(err?.message || 'Update failed'); }
  };

  const sendReply = async () => {
    if (!selectedId || !replyText.trim()) return;
    setReplying(true);
    try {
      await api.post(`/admin/tickets/${selectedId}/messages`, { message: replyText, is_internal: false });
      setReplyText('');
    } catch (err: any) { setError(err?.message || 'Reply failed'); }
    finally { setReplying(false); }
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner className="w-8 h-8" /></div>;
  if (error) return <div className="p-6 flex items-center gap-2 text-red-500"><AlertCircle className="w-5 h-5" />{error}</div>;

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Support Tickets</h2>
      <div className="flex gap-3 mb-4">
        <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} className="px-3 py-2 bg-white/50 backdrop-blur-md border border-white/60 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/25">
          <option value="">All statuses</option>
          <option value="new">New</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
      </div>
      <Card padding={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/50 text-gray-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Subject</th>
                <th className="text-left px-4 py-3 font-medium">Category</th>
                <th className="text-left px-4 py-3 font-medium">Priority</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Created</th>
                <th className="text-left px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100/50">
              {tickets.map(ticket => (
                <tr key={ticket.id} className="hover:bg-white/40 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900 max-w-xs truncate">{ticket.subject}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs capitalize">{ticket.category}</td>
                  <td className="px-4 py-3"><Badge variant={priorityVariant(ticket.priority)}>{ticket.priority}</Badge></td>
                  <td className="px-4 py-3"><Badge variant={statusVariant(ticket.status)}>{ticket.status}</Badge></td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{new Date(ticket.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setSelectedId(selectedId === ticket.id ? null : ticket.id)}>
                        <MessageSquare className="w-4 h-4 text-primary-600" />
                      </Button>
                      {ticket.status === 'new' && <Button variant="ghost" size="sm" onClick={() => updateStatus(ticket.id, 'in_progress')}><span className="text-xs text-blue-600">Start</span></Button>}
                      {ticket.status === 'in_progress' && <Button variant="ghost" size="sm" onClick={() => updateStatus(ticket.id, 'resolved')}><span className="text-xs text-green-600">Resolve</span></Button>}
                    </div>
                  </td>
                </tr>
              ))}
              {tickets.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-gray-400">No tickets</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-gray-100/50"><Pagination page={page} totalPages={totalPages} onPageChange={setPage} /></div>
      </Card>
      {selectedId && (
        <Card className="mt-4">
          <h3 className="font-semibold text-gray-900 mb-3">Reply to ticket</h3>
          <div className="flex gap-2">
            <Input placeholder="Type reply..." value={replyText} onChange={e => setReplyText(e.target.value)} className="flex-1" />
            <Button size="sm" loading={replying} onClick={sendReply}><Send className="w-4 h-4" /></Button>
          </div>
        </Card>
      )}
    </div>
  );
}
