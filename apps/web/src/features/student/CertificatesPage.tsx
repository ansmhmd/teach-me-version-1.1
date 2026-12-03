import { useState, useEffect } from 'react';
import { Award, Download, ExternalLink, Loader2, AlertCircle } from 'lucide-react';
import { api } from '../../shared/api/client';
import { Card } from '../../shared/components/ui';
import { useI18n } from '../../shared/i18n';

interface Certificate {
  id: string;
  booking_id: string;
  course_id?: string;
  certificate_url: string;
  issued_at: string;
  bookings?: { date: string; start_time: string; duration_minutes: number; total_price: number };
  courses?: { title: string; title_ar: string };
}

export default function CertificatesPage() {
  const { t } = useI18n();
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCertificates = () => {
    setLoading(true);
    setError('');
    api.get<{ data: Certificate[] }>('/certificates')
      .then(res => setCertificates(res.data || []))
      .catch(err => setError(err?.message || t('errors.unknownError')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchCertificates(); }, []);

  const downloadCertificate = async (cert: Certificate) => {
    try {
      const response = await fetch(cert.certificate_url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `certificate-${cert.booking_id}.html`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      setError(t('errors.unknownError'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Award className="w-6 h-6 text-amber-500" />
        <h2 className="text-xl font-bold text-gray-900">{t('profile.stats')}</h2>
      </div>

      {loading && <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>}
      {error && <div className="flex items-center gap-2 text-red-500 text-sm bg-red-50 p-4 rounded-xl"><AlertCircle className="w-4 h-4" />{error}</div>}

      {!loading && !error && certificates.length === 0 && (
        <div className="text-center py-12">
          <Award className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">{t('wishlist.noFavorites')}</p>
        </div>
      )}

      {!loading && !error && certificates.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {certificates.map(cert => (
            <Card key={cert.id} className="p-0 overflow-hidden">
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-xs px-2 py-1 bg-amber-50 text-amber-600 rounded-full font-medium">
                    {new Date(cert.issued_at).toLocaleDateString()}
                  </span>
                  <div className="flex gap-2">
                    <button onClick={() => downloadCertificate(cert)} className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all" title={t('common.download')}>
                      <Download className="w-4 h-4" />
                    </button>
                    <a href={cert.certificate_url} target="_blank" rel="noopener noreferrer" className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all" title={t('common.view')}>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">{cert.courses?.title || 'Course'}</h3>
                <div className="space-y-1 text-sm text-gray-500">
                  <div className="flex items-center gap-2">📅 {cert.bookings?.date}</div>
                  <div className="flex items-center gap-2">⏱️ {cert.bookings?.duration_minutes} {t('home.hours')}</div>
                  <div className="flex items-center gap-2">💰 {cert.bookings?.total_price} DZD</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}