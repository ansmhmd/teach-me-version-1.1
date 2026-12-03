import { useState, useEffect, useMemo } from 'react';
import { Users, Search, Shield, Ban, Trash2, UserCheck, AlertCircle, Eye } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Button, Badge, Card, Pagination, LoadingSpinner, Input } from '../../shared/components/ui';
import { usePagination } from '../../shared/hooks/usePagination';
import type { Profile } from '../../shared/types';

export default function UserManager() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ type: string; user: Profile } | null>(null);
  const [reason, setReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const { page, setPage, limit, total, setTotal, totalPages, offset } = usePagination(1, 10);

  const fetchUsers = () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.set('search', search);
    if (filterRole) params.set('role', filterRole);
    api.get<{ data: Profile[]; meta: { total: number } }>(`/admin/users?${params}`)
      .then(res => { setUsers(res.data); setTotal(res.meta.total || res.data.length); })
      .catch(err => setError(err?.message || 'Failed to load users'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchUsers(); }, [page, search, filterRole]);

  const pageUsers = useMemo(() => users.slice(offset, offset + limit), [users, offset, limit]);

  const roleLabels: Record<string, string> = { student: 'Student', teacher: 'Tutor', admin: 'Admin' };
  const roleVariant = (r: string) => r === 'admin' ? 'error' as const : r === 'teacher' ? 'success' as const : 'default' as const;

  const handleSuspend = async () => {
    if (!confirmAction || !reason) return;
    setActionLoading(true);
    try {
      await api.put(`/admin/users/${confirmAction.user.user_id}/suspend`, { suspended: confirmAction.type === 'suspend', reason });
      setUsers(prev => prev.map(u => u.user_id === confirmAction.user.user_id ? { ...u, is_suspended: confirmAction.type === 'suspend' } : u));
      setConfirmAction(null); setReason('');
    } catch (err: any) { setError(err?.message || 'Action failed'); }
    finally { setActionLoading(false); }
  };

  const handleDelete = async () => {
    if (!confirmAction || !reason) return;
    setActionLoading(true);
    try {
      await api.post(`/admin/users/${confirmAction.user.user_id}/delete`, { reason });
      setUsers(prev => prev.filter(u => u.user_id !== confirmAction.user.user_id));
      setConfirmAction(null); setReason('');
    } catch (err: any) { setError(err?.message || 'Delete failed'); }
    finally { setActionLoading(false); }
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner className="w-8 h-8" /></div>;
  if (error) return <div className="p-6 flex items-center gap-2 text-red-500"><AlertCircle className="w-5 h-5" />{error}</div>;

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Users</h2>
      <div className="flex gap-3 mb-4">
        <div className="flex-1 max-w-xs"><Input icon={<Search className="w-4 h-4" />} placeholder="Search name or ID..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} /></div>
        <select value={filterRole} onChange={e => { setFilterRole(e.target.value); setPage(1); }} className="px-3 py-2 bg-white/50 backdrop-blur-md border border-white/60 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/25">
          <option value="">All roles</option>
          <option value="student">Students</option>
          <option value="teacher">Tutors</option>
          <option value="admin">Admins</option>
        </select>
      </div>
      <Card padding={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/50 text-gray-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Name</th>
                <th className="text-left px-4 py-3 font-medium">Role</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Joined</th>
                <th className="text-left px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100/50">
              {pageUsers.map(user => (
                <tr key={user.user_id} className="hover:bg-white/40 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{user.full_name || '—'}</td>
                  <td className="px-4 py-3"><Badge variant={roleVariant(user.role)}>{roleLabels[user.role] || user.role}</Badge></td>
                  <td className="px-4 py-3">{(user as any).is_suspended ? <Badge variant="error">Suspended</Badge> : <Badge variant="success">Active</Badge>}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{user.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setSelectedUser(user)} title="View"><Eye className="w-4 h-4 text-gray-500" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => setConfirmAction({ type: (user as any).is_suspended ? 'unsuspend' : 'suspend', user })} title={((user as any).is_suspended ? 'Unsuspend' : 'Suspend')}>
                        {(user as any).is_suspended ? <UserCheck className="w-4 h-4 text-green-600" /> : <Ban className="w-4 h-4 text-amber-600" />}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setConfirmAction({ type: 'delete', user })} title="Delete"><Trash2 className="w-4 h-4 text-red-500" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
              {pageUsers.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-gray-400">No users found</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-gray-100/50"><Pagination page={page} totalPages={totalPages} onPageChange={setPage} /></div>
      </Card>

      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-gray-900/30 backdrop-blur-sm" onClick={() => { setConfirmAction(null); setReason(''); }} />
          <div className="relative glass-strong rounded-2xl w-full max-w-md mx-4 p-6 animate-scale-in">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{confirmAction.type === 'delete' ? 'Delete User' : confirmAction.type === 'suspend' ? 'Suspend User' : 'Unsuspend User'}</h3>
            <p className="text-sm text-gray-600 mb-4">User: <strong>{confirmAction.user.full_name}</strong></p>
            <Input label="Reason" placeholder={confirmAction.type === 'delete' ? 'Min 10 characters...' : 'Min 5 characters...'} value={reason} onChange={e => setReason(e.target.value)} />
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="ghost" onClick={() => { setConfirmAction(null); setReason(''); }}>Cancel</Button>
              <Button variant={confirmAction.type === 'delete' ? 'primary' : 'secondary'} loading={actionLoading} onClick={confirmAction.type === 'delete' ? handleDelete : handleSuspend}>
                {confirmAction.type === 'delete' ? 'Delete' : confirmAction.type === 'suspend' ? 'Suspend' : 'Unsuspend'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
