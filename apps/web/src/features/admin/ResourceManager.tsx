import { useState, useEffect } from 'react';
import { FileText, Book, Headphones, Video, File, HelpCircle, Plus, Trash2, ToggleLeft, ToggleRight, AlertCircle, X } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Button, Badge, Card, Input, Pagination, LoadingSpinner } from '../../shared/components/ui';
import { usePagination } from '../../shared/hooks/usePagination';
import type { Resource } from '../../shared/types';

const typeIcons: Record<string, any> = { book: Book, pdf: FileText, audio: Headphones, video: Video, document: File, other: HelpCircle };
const typeColors: Record<string, string> = { book: 'text-blue-600 bg-blue-50', pdf: 'text-red-600 bg-red-50', audio: 'text-green-600 bg-green-50', video: 'text-purple-600 bg-purple-50', document: 'text-amber-600 bg-amber-50', other: 'text-gray-600 bg-gray-50' };

export default function ResourceManager() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { page, setPage, limit, total, setTotal, totalPages } = usePagination(1, 10);
  const [filterType, setFilterType] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Resource | null>(null);
  const [reason, setReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [form, setForm] = useState({ title: '', description: '', type: 'pdf', category: '', file_url: '', thumbnail_url: '' });

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (filterType) params.set('type', filterType);
    api.get<{ data: Resource[]; meta: { total: number } }>(`/admin/resources?${params}`)
      .then(res => { setResources(res.data); setTotal(res.meta.total || res.data.length); })
      .catch(err => setError(err?.message || 'Failed to load'))
      .finally(() => setLoading(false));
  }, [page, filterType]);

  const handleCreate = async () => {
    if (!form.title) return;
    setActionLoading(true);
    try {
      const created = await api.post<Resource>('/admin/resources', { ...form, type: form.type as any });
      setResources(prev => [created, ...prev]);
      setShowCreate(false);
      setForm({ title: '', description: '', type: 'pdf', category: '', file_url: '', thumbnail_url: '' });
    } catch (err: any) { setError(err?.message || 'Create failed'); }
    finally { setActionLoading(false); }
  };

  const toggleActive = async (resource: Resource) => {
    try {
      await api.put(`/admin/resources/${resource.id}`, { is_active: !resource.is_active });
      setResources(prev => prev.map(r => r.id === resource.id ? { ...r, is_active: !r.is_active } : r));
    } catch (err: any) { setError(err?.message || 'Update failed'); }
  };

  const handleDelete = async () => {
    if (!confirmDelete || !reason || reason.length < 5) return;
    setActionLoading(true);
    try {
      await api.post(`/admin/resources/${confirmDelete.id}/delete`, { reason });
      setResources(prev => prev.filter(r => r.id !== confirmDelete.id));
      setConfirmDelete(null); setReason('');
    } catch (err: any) { setError(err?.message || 'Delete failed'); }
    finally { setActionLoading(false); }
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner className="w-8 h-8" /></div>;
  if (error) return <div className="p-6 flex items-center gap-2 text-red-500"><AlertCircle className="w-5 h-5" />{error}</div>;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Resources</h2>
        <Button size="sm" onClick={() => setShowCreate(!showCreate)}><Plus className="w-4 h-4" /> New Resource</Button>
      </div>

      {showCreate && (
        <Card className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Create Resource</h3>
            <Button variant="ghost" size="sm" onClick={() => setShowCreate(false)}><X className="w-4 h-4" /></Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Title" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Resource title" />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} className="w-full px-3 py-2 bg-white/50 backdrop-blur-md border border-white/60 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/25">
                {Object.keys(typeIcons).map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <Input label="Category" value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} placeholder="e.g. Mathematics" />
            <Input label="File URL" value={form.file_url} onChange={e => setForm(p => ({ ...p, file_url: e.target.value }))} placeholder="https://..." />
            <Input label="Description" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Optional description" className="md:col-span-2" />
          </div>
          <div className="flex justify-end mt-4">
            <Button onClick={handleCreate} disabled={!form.title || actionLoading}>{actionLoading ? 'Creating...' : 'Create Resource'}</Button>
          </div>
        </Card>
      )}

      <div className="flex gap-3 mb-4">
        <select value={filterType} onChange={e => { setFilterType(e.target.value); setPage(1); }} className="px-3 py-2 bg-white/50 backdrop-blur-md border border-white/60 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/25">
          <option value="">All types</option>
          {Object.keys(typeIcons).map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <Card padding={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/50 text-gray-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Resource</th>
                <th className="text-left px-4 py-3 font-medium">Type</th>
                <th className="text-left px-4 py-3 font-medium">Category</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100/50">
              {resources.map(resource => {
                const Icon = typeIcons[resource.type] || HelpCircle;
                return (
                  <tr key={resource.id} className="hover:bg-white/40 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${typeColors[resource.type] || typeColors.other}`}><Icon className="w-4 h-4" /></div>
                        <div>
                          <p className="font-medium text-gray-900">{resource.title}</p>
                          <p className="text-xs text-gray-400 truncate max-w-xs">{resource.description || 'No description'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><Badge variant={resource.type === 'video' ? 'warning' : resource.type === 'pdf' ? 'error' : 'default'}>{resource.type}</Badge></td>
                    <td className="px-4 py-3 text-gray-600">{resource.category || '—'}</td>
                    <td className="px-4 py-3">
                      <Badge variant={resource.is_active ? 'success' : 'warning'}>{resource.is_active ? 'Active' : 'Inactive'}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => toggleActive(resource)} title={resource.is_active ? 'Deactivate' : 'Activate'}>
                          {resource.is_active ? <ToggleRight className="w-4 h-4 text-green-500" /> : <ToggleLeft className="w-4 h-4 text-gray-400" />}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(resource)} title="Delete"><Trash2 className="w-4 h-4 text-red-500" /></Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {resources.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-gray-400">No resources found</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-gray-900/30 backdrop-blur-sm" onClick={() => { setConfirmDelete(null); setReason(''); }} />
          <Card className="relative z-10 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Resource</h3>
            <p className="text-sm text-gray-500 mb-4">Are you sure you want to delete <strong>{confirmDelete.title}</strong>?</p>
            <Input label="Reason" placeholder="Min 5 characters..." value={reason} onChange={e => setReason(e.target.value)} />
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="ghost" onClick={() => { setConfirmDelete(null); setReason(''); }}>Cancel</Button>
              <Button variant="outline" onClick={handleDelete} disabled={reason.length < 5 || actionLoading} className="border-red-300 text-red-600 hover:bg-red-50">{actionLoading ? 'Deleting...' : 'Delete'}</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
