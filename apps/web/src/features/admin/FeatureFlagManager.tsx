import { useState, useEffect } from 'react';
import { ToggleLeft, Plus, Trash2, Save, AlertCircle, Settings } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Button, Badge, Card, LoadingSpinner, Input } from '../../shared/components/ui';
import type { FeatureFlag } from '../../shared/types';

export default function FeatureFlagManager() {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [editing, setEditing] = useState<string | null>(null);

  useEffect(() => {
    api.get<FeatureFlag[]>('/admin/feature-flags')
      .then(setFlags)
      .catch(err => setError(err?.message || 'Failed to load'))
      .finally(() => setLoading(false));
  }, []);

  const toggleFlag = async (flag: FeatureFlag) => {
    try {
      const updated = await api.put<FeatureFlag>(`/admin/feature-flags/${flag.key}`, { is_enabled: !flag.is_enabled });
      setFlags(prev => prev.map(f => f.key === flag.key ? { ...f, is_enabled: !flag.is_enabled } : f));
    } catch (err: any) { setError(err?.message || 'Update failed'); }
  };

  const updateRollout = async (key: string, percentage: number) => {
    try {
      await api.put(`/admin/feature-flags/${key}`, { rollout_percentage: percentage });
      setFlags(prev => prev.map(f => f.key === key ? { ...f, rollout_percentage: percentage } : f));
    } catch (err: any) { setError(err?.message || 'Update failed'); }
  };

  const createFlag = async () => {
    if (!newKey || !newLabel) return;
    try {
      const created = await api.post<FeatureFlag>('/admin/feature-flags', { key: newKey, label: newLabel });
      setFlags(prev => [created, ...prev]);
      setShowCreate(false); setNewKey(''); setNewLabel('');
    } catch (err: any) { setError(err?.message || 'Create failed'); }
  };

  const deleteFlag = async (key: string) => {
    if (!confirm(`Delete flag "${key}"?`)) return;
    try {
      await api.delete(`/admin/feature-flags/${key}`);
      setFlags(prev => prev.filter(f => f.key !== key));
    } catch (err: any) { setError(err?.message || 'Delete failed'); }
  };

  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner className="w-8 h-8" /></div>;
  if (error) return <div className="p-6 flex items-center gap-2 text-red-500"><AlertCircle className="w-5 h-5" />{error}</div>;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Feature Flags</h2>
        <Button size="sm" onClick={() => setShowCreate(!showCreate)}><Plus className="w-4 h-4" /> New Flag</Button>
      </div>
      {showCreate && (
        <Card className="mb-4">
          <div className="flex gap-3 items-end">
            <Input label="Key" placeholder="e.g. dark_mode" value={newKey} onChange={e => setNewKey(e.target.value)} className="flex-1" />
            <Input label="Label" placeholder="e.g. Dark Mode" value={newLabel} onChange={e => setNewLabel(e.target.value)} className="flex-1" />
            <Button size="sm" onClick={createFlag}>Create</Button>
          </div>
        </Card>
      )}
      <div className="space-y-3">
        {flags.map(flag => (
          <Card key={flag.key} className="flex items-center gap-4">
            <button onClick={() => toggleFlag(flag)} className={`relative w-12 h-6 rounded-full transition-colors ${flag.is_enabled ? 'bg-primary-600' : 'bg-gray-300'}`}>
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${flag.is_enabled ? 'translate-x-6' : ''}`} />
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium text-gray-900 text-sm">{flag.label}</span>
                <span className="text-xs text-gray-400 font-mono">{flag.key}</span>
                {flag.is_enabled ? <Badge variant="success">ON</Badge> : <Badge variant="default">OFF</Badge>}
              </div>
              {flag.description && <p className="text-xs text-gray-500 mt-1">{flag.description}</p>}
              <div className="flex items-center gap-3 mt-2">
                <span className="text-xs text-gray-500">Rollout:</span>
                <input type="range" min="0" max="100" value={flag.rollout_percentage} onChange={e => updateRollout(flag.key, Number(e.target.value))} className="w-32 h-1" />
                <span className="text-xs font-medium text-gray-700">{flag.rollout_percentage}%</span>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={() => deleteFlag(flag.key)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
          </Card>
        ))}
        {flags.length === 0 && <div className="text-center text-gray-400 py-12"><ToggleLeft className="w-12 h-12 mx-auto mb-3 opacity-40" /><p>No feature flags yet</p></div>}
      </div>
    </div>
  );
}
