import { useState, useEffect } from 'react';
import { Package, Plus, AlertCircle, CheckCircle, XCircle, Smartphone, Monitor, X } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Button, Badge, Card, Input, LoadingSpinner } from '../../shared/components/ui';
import type { AppVersion } from '../../shared/types';

export default function ReleaseManager() {
  const [releases, setReleases] = useState<AppVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [form, setForm] = useState({ version: '', build_number: 1, platform: 'android' as 'ios' | 'android' | 'web', release_notes: '', is_force_update: false });

  useEffect(() => {
    api.get<AppVersion[]>('/admin/releases')
      .then(setReleases)
      .catch(err => setError(err?.message || 'Failed to load'))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async () => {
    if (!form.version) return;
    setActionLoading(true);
    try {
      const created = await api.post<AppVersion>('/admin/releases', form);
      setReleases(prev => [created, ...prev]);
      setShowCreate(false);
      setForm({ version: '', build_number: 1, platform: 'android', release_notes: '', is_force_update: false });
    } catch (err: any) { setError(err?.message || 'Create failed'); }
    finally { setActionLoading(false); }
  };

  const toggleActive = async (release: AppVersion) => {
    try {
      const updated = await api.put<AppVersion>(`/admin/releases/${release.id}`, { is_active: !release.is_active });
      setReleases(prev => prev.map(r => r.id === release.id ? updated : r));
    } catch (err: any) { setError(err?.message || 'Update failed'); }
  };

  const toggleForceUpdate = async (release: AppVersion) => {
    try {
      const updated = await api.put<AppVersion>(`/admin/releases/${release.id}`, { is_force_update: !release.is_force_update });
      setReleases(prev => prev.map(r => r.id === release.id ? updated : r));
    } catch (err: any) { setError(err?.message || 'Update failed'); }
  };

  const deactivate = async (release: AppVersion) => {
    try {
      await api.post(`/admin/releases/${release.id}/deactivate`, {});
      setReleases(prev => prev.map(r => r.id === release.id ? { ...r, is_active: false } : r));
    } catch (err: any) { setError(err?.message || 'Deactivate failed'); }
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner className="w-8 h-8" /></div>;
  if (error) return <div className="p-6 flex items-center gap-2 text-red-500"><AlertCircle className="w-5 h-5" />{error}</div>;

  const latestByPlatform = releases.reduce((acc, r) => {
    if (!acc[r.platform] || new Date(r.released_at) > new Date(acc[r.platform].released_at)) acc[r.platform] = r;
    return acc;
  }, {} as Record<string, AppVersion>);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Release Management</h2>
        <Button size="sm" onClick={() => setShowCreate(!showCreate)}><Plus className="w-4 h-4" /> New Release</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(['android', 'ios', 'web'] as const).map(platform => {
          const latest = latestByPlatform[platform];
          const Icon = platform === 'web' ? Monitor : Smartphone;
          return (
            <Card key={platform}>
              <div className="flex items-center gap-3 mb-3">
                <Icon className="w-5 h-5 text-gray-400" />
                <h3 className="font-semibold text-gray-900 capitalize">{platform}</h3>
              </div>
              {latest ? (
                <>
                  <p className="text-2xl font-bold text-gray-900">{latest.version}</p>
                  <p className="text-xs text-gray-400">Build {latest.build_number} · {new Date(latest.released_at).toLocaleDateString()}</p>
                  <div className="flex gap-2 mt-2">
                    <Badge variant={latest.is_active ? 'success' : 'error'}>{latest.is_active ? 'Active' : 'Inactive'}</Badge>
                    {latest.is_force_update && <Badge variant="warning">Force Update</Badge>}
                  </div>
                </>
              ) : (
                <p className="text-sm text-gray-400">No releases</p>
              )}
            </Card>
          );
        })}
      </div>

      {showCreate && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Create Release</h3>
            <Button variant="ghost" size="sm" onClick={() => setShowCreate(false)}><X className="w-4 h-4" /></Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input label="Version" value={form.version} onChange={e => setForm(p => ({ ...p, version: e.target.value }))} placeholder="e.g. 1.2.3" />
            <Input label="Build Number" type="number" value={String(form.build_number)} onChange={e => setForm(p => ({ ...p, build_number: Number(e.target.value) }))} />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Platform</label>
              <select value={form.platform} onChange={e => setForm(p => ({ ...p, platform: e.target.value as any }))} className="w-full px-3 py-2 bg-white/50 backdrop-blur-md border border-white/60 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/25">
                <option value="android">Android</option>
                <option value="ios">iOS</option>
                <option value="web">Web</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Release Notes</label>
              <textarea value={form.release_notes} onChange={e => setForm(p => ({ ...p, release_notes: e.target.value }))} placeholder="What's new..." rows={3} className="w-full px-3 py-2 bg-white/50 backdrop-blur-md border border-white/60 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/25" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.is_force_update} onChange={e => setForm(p => ({ ...p, is_force_update: e.target.checked }))} className="rounded border-gray-300" />
              Force update on next launch
            </label>
          </div>
          <div className="flex justify-end mt-4">
            <Button onClick={handleCreate} disabled={!form.version || actionLoading}>{actionLoading ? 'Creating...' : 'Create Release'}</Button>
          </div>
        </Card>
      )}

      <Card padding={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50/50 text-gray-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Version</th>
                <th className="text-left px-4 py-3 font-medium">Platform</th>
                <th className="text-left px-4 py-3 font-medium">Build</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Released</th>
                <th className="text-left px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100/50">
              {releases.map(release => (
                <tr key={release.id} className="hover:bg-white/40 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{release.version}</td>
                  <td className="px-4 py-3"><Badge variant="default">{release.platform}</Badge></td>
                  <td className="px-4 py-3 text-gray-600">{release.build_number}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Badge variant={release.is_active ? 'success' : 'error'}>{release.is_active ? 'Active' : 'Inactive'}</Badge>
                      {release.is_force_update && <Badge variant="warning">Force</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">{new Date(release.released_at).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => toggleActive(release)} title={release.is_active ? 'Deactivate' : 'Activate'}>
                        {release.is_active ? <CheckCircle className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-gray-400" />}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => toggleForceUpdate(release)} title={release.is_force_update ? 'Remove force update' : 'Set force update'}>
                        <Package className={`w-4 h-4 ${release.is_force_update ? 'text-amber-500' : 'text-gray-400'}`} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {releases.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-gray-400">No releases yet</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
