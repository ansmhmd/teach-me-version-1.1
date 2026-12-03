import { useState, useEffect } from 'react';
import { Video, MessageSquare, Send, CheckCircle, Clock, Calendar, User as UserIcon, AlertCircle, PhoneOff } from 'lucide-react';
import { api } from '../../shared/api/client';
import { useAuth } from '../../shared/hooks/useAuth';
import JitsiRoom, { generateRoomName } from '../live/JitsiRoom';
import { Input } from '../../shared/components/ui';
import { useRealtimeQuestions, useRealtimeBookings } from '../../shared/hooks/useRealtime';
import type { Booking, Question } from '../../shared/types';

export default function SessionRoom() {
  const { user } = useAuth();
  const { bookings, loading: bookingsLoading, error: bookingsError } = useRealtimeBookings(user?.id || '', 'teacher');
  const [activeId, setActiveId] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [answering, setAnswering] = useState<Record<string, boolean>>({});
  const [error, setError] = useState('');
  const [inRoom, setInRoom] = useState(false);

  const tutorBooking = bookings.find(b => b.status === 'confirmed' && b.tutor_id);
  const tutorId = tutorBooking?.tutor_id;

  const { questions, loading: questionsLoading, error: questionsError } = useRealtimeQuestions({ tutorId, enabled: !!tutorId });

  function selectSession(id: string) {
    setActiveId(id);
    setInRoom(true);
  }

  async function handleAnswer(questionId: string) {
    const answer = answers[questionId]?.trim();
    if (!answer) return;
    setAnswering(a => ({ ...a, [questionId]: true }));
    try {
      await api.put(`/questions/${questionId}`, { answer, is_answered: true });
      setAnswers(a => { const n = { ...a }; delete n[questionId]; return n; });
    } catch (err: any) { setError(err?.message || 'Failed to send answer'); }
    finally { setAnswering(a => ({ ...a, [questionId]: false })); }
  }

  if (bookingsLoading) return <div className="text-center py-12"><div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /></div>;

  if (!activeId) {
    const upcoming = bookings.filter(b => b.status === 'confirmed' && new Date(b.date) >= new Date());
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <h2 className="text-2xl font-bold text-gray-900">Session Room</h2>
        {(bookingsError || error) && <div className="flex items-center gap-2 text-red-500 text-sm bg-red-50 p-3 rounded-lg"><AlertCircle className="w-4 h-4" />{bookingsError || error}</div>}
        {upcoming.length === 0 ? (
          <div className="text-center text-gray-400 py-20"><Video className="w-12 h-12 mx-auto mb-3 opacity-40" /><p className="text-lg font-medium">No upcoming sessions</p></div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcoming.map(s => (
              <button key={s.id} onClick={() => selectSession(s.id)} className="bg-white rounded-xl border border-gray-200 p-5 text-left hover:shadow-md transition-all">
                <div className="flex items-center gap-2 text-sm text-gray-500"><Calendar className="w-4 h-4" />{s.date} <Clock className="w-4 h-4 ml-2" />{s.start_time}</div>
                <p className="text-sm text-gray-700 mt-2">{s.duration_minutes} min</p>
                <span className="inline-flex items-center gap-1 text-xs text-primary-600 font-medium mt-3"><Video className="w-3 h-3" />Open Room</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const activeSession = bookings.find(s => s.id === activeId);
  const pending = questions.filter(q => !q.is_answered);
  const answered = questions.filter(q => q.is_answered);
  const roomName = generateRoomName(activeId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6 max-w-7xl mx-auto">
      <div className="lg:col-span-2 space-y-4">
        {inRoom ? (
          <>
            <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Active Session</h2>
                <p className="text-sm text-gray-500 mt-1">{activeSession?.date} at {activeSession?.start_time} · {activeSession?.duration_minutes}min</p>
              </div>
              <button onClick={() => setInRoom(false)} className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 text-sm font-medium rounded-xl hover:bg-red-100 transition-colors">
                <PhoneOff className="w-4 h-4" /> End Session
              </button>
            </div>
            <JitsiRoom roomName={roomName} displayName={user?.profile?.full_name || 'Tutor'} onReadyToClose={() => setInRoom(false)} height="480px" />
          </>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
            <Video className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 text-sm mb-4">Session ended.</p>
            <button onClick={() => setInRoom(true)} className="px-5 py-2.5 bg-primary-600 text-white font-medium rounded-xl hover:bg-primary-700 transition-all text-sm">Start Again</button>
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><MessageSquare className="w-5 h-5 text-primary-600" /> Live Questions ({pending.length})</h3>
          {questionsLoading && <div className="text-center py-4"><div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /></div>}
          {questionsError && !questionsLoading && <div className="text-red-500 text-sm text-center py-2">{questionsError}</div>}
          {!questionsLoading && !questionsError && pending.length === 0 && <p className="text-center text-gray-400 py-8 text-sm">No questions yet. Waiting for students...</p>}
          {!questionsLoading && !questionsError && pending.length > 0 && (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {pending.map(q => (
                <div key={q.id} className="bg-amber-50 border border-amber-100 rounded-xl p-4">
                  <div className="flex items-start justify-between">
                    <div><span className="text-xs font-medium text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">{q.subject}</span></div>
                  </div>
                  <p className="text-sm text-gray-800 mt-2">{q.question}</p>
                  <div className="flex gap-2 mt-3">
                    <Input value={answers[q.id] || ''} onChange={e => setAnswers(a => ({ ...a, [q.id]: e.target.value }))} placeholder="Type answer..." className="flex-1" />
                    <button onClick={() => handleAnswer(q.id)} disabled={answering[q.id] || !answers[q.id]?.trim()} className="px-3 py-1.5 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center gap-1"><Send className="w-3.5 h-3.5" />Reply</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5 h-fit sticky top-24">
        <h3 className="font-semibold text-gray-900 mb-4">Answered ({answered.length})</h3>
        {answered.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No answers yet.</p>
        ) : (
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {answered.map(q => (
              <div key={q.id} className="bg-green-50 rounded-lg p-3 text-sm">
                <div className="flex items-center gap-1 text-xs text-green-700 mb-1"><CheckCircle className="w-3 h-3" />{q.subject}</div>
                <p className="text-gray-600 text-xs">{q.question}</p>
                <p className="text-green-800 text-xs mt-1 border-t border-green-100 pt-1"><strong>Answer:</strong> {q.answer}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}