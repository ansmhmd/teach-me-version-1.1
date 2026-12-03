import { useState, useEffect } from 'react';
import { Loader2, AlertCircle, Gift, Copy, Check, Users, Award, Share2 } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Card, Input } from '../../shared/components/ui';
import type { User } from '../../shared/types';

interface ReferralInfo {
  code: string;
  totalReferrals: number;
  rewarded: number;
  pending: number;
  data: {
    id: string;
    status: 'pending' | 'rewarded';
    created_at: string;
    referred_user_id: string;
    referred_full_name: string;
    referred_avatar_url?: string;
  }[];
}

interface Props {
  user: User;
}

export default function ReferralPage({ user }: Props) {
  const [info, setInfo] = useState<ReferralInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [claimCode, setClaimCode] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [claimMsg, setClaimMsg] = useState('');
  const [claimErr, setClaimErr] = useState('');

  useEffect(() => {
    api.get<ReferralInfo>('/referrals/me')
      .then(setInfo)
      .catch(err => setError(err?.message || 'Failed to load referrals'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>;
  if (error) return <div className="flex items-center gap-2 text-red-500 text-sm bg-red-50 p-4 rounded-xl"><AlertCircle className="w-4 h-4" />{error}</div>;

  const shareUrl = `${window.location.origin}${window.location.pathname}?ref=${info?.code || ''}`;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(info?.code || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };

  const shareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };

  async function handleClaim(e: React.FormEvent) {
    e.preventDefault();
    setClaiming(true);
    setClaimErr('');
    setClaimMsg('');
    try {
      const result = await api.post<any>('/referrals/claim', { code: claimCode });
      setClaimMsg(result?.message || 'Referral code applied');
      setClaimCode('');
      const fresh = await api.get<ReferralInfo>('/referrals/me');
      setInfo(fresh);
    } catch (err: any) {
      setClaimErr(err?.message || 'Failed to apply referral code');
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-gradient-to-r from-primary-600 to-violet-600 rounded-2xl p-6 sm:p-8 text-white">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2.5 bg-white/15 rounded-xl"><Gift className="w-6 h-6" /></div>
          <h2 className="text-2xl font-bold">Invite Friends, Earn Rewards</h2>
        </div>
        <p className="text-primary-100 text-sm max-w-xl">
          Share your referral code with friends. When they sign up, you both get rewarded once they complete their first session.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Gift className="w-4 h-4 text-primary-600" /> Your Referral Code</h3>
          <div className="flex items-center gap-3">
            <div className="flex-1 font-mono text-2xl font-bold tracking-widest text-center bg-gray-50 dark:bg-gray-800 rounded-xl py-4 border border-dashed border-gray-300 dark:border-gray-600">
              {info?.code}
            </div>
            <button onClick={copyCode} className="p-3 bg-primary-50 hover:bg-primary-100 dark:bg-primary-500/10 dark:hover:bg-primary-500/20 text-primary-600 rounded-xl transition-all duration-200">
              {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>
          <div className="mt-3 flex items-center gap-3 bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
            <input readOnly value={shareUrl} className="flex-1 bg-transparent text-xs text-gray-500 truncate focus:outline-none" />
            <button onClick={shareLink} className="flex items-center gap-1.5 text-xs font-semibold text-white bg-gradient-to-r from-primary-600 to-violet-500 hover:brightness-110 rounded-lg px-3 py-2 transition-all duration-200">
              <Share2 className="w-3.5 h-3.5" /> Copy Link
            </button>
          </div>
        </Card>

        <Card>
          <h3 className="font-semibold text-gray-900 mb-4">Referral Stats</h3>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center bg-gray-50 dark:bg-gray-800 rounded-xl py-4">
              <Users className="w-5 h-5 text-blue-600 mx-auto mb-1" />
              <p className="text-2xl font-bold text-gray-900">{info?.totalReferrals ?? 0}</p>
              <p className="text-xs text-gray-500">Total</p>
            </div>
            <div className="text-center bg-gray-50 dark:bg-gray-800 rounded-xl py-4">
              <Award className="w-5 h-5 text-green-600 mx-auto mb-1" />
              <p className="text-2xl font-bold text-gray-900">{info?.rewarded ?? 0}</p>
              <p className="text-xs text-gray-500">Rewarded</p>
            </div>
            <div className="text-center bg-gray-50 dark:bg-gray-800 rounded-xl py-4">
              <Gift className="w-5 h-5 text-amber-600 mx-auto mb-1" />
              <p className="text-2xl font-bold text-gray-900">{info?.pending ?? 0}</p>
              <p className="text-xs text-gray-500">Pending</p>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <h3 className="font-semibold text-gray-900 mb-3">Have a referral code?</h3>
        <form onSubmit={handleClaim} className="flex gap-3 flex-wrap">
          <Input
            type="text"
            placeholder="Enter referral code"
            value={claimCode}
            onChange={e => setClaimCode(e.target.value.toUpperCase())}
            maxLength={20}
            className="flex-1 min-w-48"
          />
          <button type="submit" disabled={claiming || !claimCode.trim()} className="px-5 py-3 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-all duration-200">
            {claiming ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Apply'}
          </button>
        </form>
        {claimMsg && <p className="mt-3 text-sm text-green-600 bg-green-50 rounded-lg px-3 py-2">{claimMsg}</p>}
        {claimErr && <p className="mt-3 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{claimErr}</p>}
      </Card>

      <Card>
        <h3 className="font-semibold text-gray-900 mb-4">Invited Friends</h3>
        {!info?.data?.length ? (
          <p className="text-center text-gray-400 py-6 text-sm">No invites yet. Share your code to get started!</p>
        ) : (
          <div className="space-y-3">
            {info.data.map(r => (
              <div key={r.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500 to-violet-500 flex items-center justify-center text-white text-sm font-semibold">
                    {(r.referred_full_name || '?').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{r.referred_full_name}</p>
                    <p className="text-xs text-gray-400">{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${r.status === 'rewarded' ? 'bg-green-50 text-green-600' : 'bg-amber-50 text-amber-600'}`}>
                  {r.status === 'rewarded' ? 'Rewarded' : 'Pending'}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}