import { useState, useEffect } from 'react';
import { Video, Send, Calendar, Clock, User as UserIcon, AlertCircle, CheckCircle, MessageSquare, PhoneOff } from 'lucide-react';
import { api } from '../../shared/api/client';
import { useAuth } from '../../shared/hooks/useAuth';
import { Input, Textarea } from '../../shared/components/ui';
import JitsiRoom, { generateRoomName } from '../live/JitsiRoom';
import { useRealtimeQuestions, useRealtimeBookings } from '../../shared/hooks/useRealtime';
import type { Booking, Question, Tutor } from '../../shared/types';

export default function LiveSession() {
  const { user } = useAuth();
  const { bookings, loading: bookingsLoading, error: bookingsError } = useRealtimeBookings(user?.id || '', 'student');
  const [sessionId, setSessionId] = useState('');
  const [session, setSession] = useState<Booking | null>(null);
  const [tutor, setTutor] = useState<Tutor | null>(null);
  const [subject, setSubject] = useState('');
  const [question, setQuestion] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [inRoom, setInRoom] = useState(false);

  const { questions, loading: questionsLoading, error: questionsError } = useRealtimeQuestions({ tutorId: session?.tutor_id, enabled: !!session?.tutor_id });

  useEffect(() => {
    if (session?.tutor_id) {
      api.get<Tutor>(`/tutors/${session.tutor_id}`).then(res => setTutor(res)).catch(() => {});
    }
  }, [session]);

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !subject || !question) return;
    setSubmitting(true);
    try {
      await api.post('/questions', { tutor_id: session.tutor_id, subject, question });
      setSubject('');
      setQuestion('');
    } catch (err: any) {
      setError(err?.message || 'Failed to send question');
    } finally { setSubmitting(false); }
  }

  if (bookingsLoading) return <div className="text-center py-12"><div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /></div>;

  if (!sessionId) {
    const upcoming = bookings.filter(b => new Date(b.date) >= new Date());
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3"><Video className="w-6 h-6 text-primary-600" /><h2 className="text-xl font-bold text-gray-900">Live Sessions</h2></div>
        {(bookingsError || error) && <div className="flex items-center gap-2 text-red-500 text-sm bg-red-50 p-3 rounded-lg"><AlertCircle className="w-4 h-4" />{bookingsError || error}</div>}
        {upcoming.length === 0 ? (
          <div className="text-center py-12"><Video className="w-10 h-10 text-gray-300 mx-auto mb-3" /><p className="text-gray-500 text-sm">No upcoming live sessions.</p></div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {upcoming.map(b => (
              <button key={b.id} onClick={() => { setSessionId(b.id); setSession(b); setInRoom(true); }} className="bg-white rounded-xl border border-gray-200 p-5 text-left hover:shadow-md transition-all hover:border-primary-300">
                <div className="flex items-center gap-2 text-sm text-gray-500 mb-2"><Calendar className="w-4 h-4" />{b.date} <Clock className="w-4 h-4 ml-2" />{b.start_time}</div>
                <p className="text-sm font-medium text-gray-900">Duration: {b.duration_minutes}min</p>
                <span className="inline-flex items-center gap-1 mt-3 text-xs text-primary-600 font-medium"><Video className="w-3 h-3" /> Join Session</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const roomName = generateRoomName(sessionId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-4">
        {inRoom ? (
          <>
            <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Live Session</h2>
                <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                  <span className="flex items-center gap-1"><Calendar className="w-4 h-4" />{session?.date}</span>
                  <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{session?.start_time}</span>
                  {tutor && <span className="flex items-center gap-1"><UserIcon className="w-4 h-4" />{tutor.name}</span>}
                </div>
              </div>
              <button onClick={() => setInRoom(false)} className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 text-sm font-medium rounded-xl hover:bg-red-100 transition-colors">
                <PhoneOff className="w-4 h-4" /> Leave
              </button>
            </div>
            <JitsiRoom roomName={roomName} displayName={user?.profile?.full_name || 'Student'} onReadyToClose={() => setInRoom(false)} height="480px" />
          </>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 p-6 text-center">
            <Video className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 text-sm mb-4">You left the room.</p>
            <button onClick={() => setInRoom(true)} className="px-5 py-2.5 bg-primary-600 text-white font-medium rounded-xl hover:bg-primary-700 transition-all text-sm">Rejoin</button>
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4"><MessageSquare className="w-5 h-5 text-primary-600" /><h3 className="font-semibold text-gray-900">Ask a Question</h3></div>
          <form onSubmit={handleAsk} className="space-y-3">
            <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject" required />
            <Textarea value={question} onChange={e => setQuestion(e.target.value)} placeholder="Type your question..." required rows={3} />
            <button type="submit" disabled={submitting} className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-xl hover:bg-primary-700 disabled:opacity-50"><Send className="w-4 h-4" />{submitting ? 'Sending...' : 'Send'}</button>
          </form>
        </div>
      </div>

<div className="bg-white rounded-xl border border-gray-200 p-6 h-fit sticky top-24">
          <h3 className="font-semibold text-gray-900 mb-4">Questions Asked</h3>
          {questionsLoading && <div className="text-center py-6"><div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /></div>}
          {questionsError && !questionsLoading && <div className="text-red-500 text-sm text-center py-2">{questionsError}</div>}
          {!questionsLoading && !questionsError && questions.length === 0 && <p className="text-sm text-gray-400 text-center py-6">No questions yet.</p>}
          {!questionsLoading && !questionsError && questions.length > 0 && (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {questions.map(q => (
                <div key={q.id} className={`p-3 rounded-lg text-sm ${q.is_answered ? 'bg-green-50' : 'bg-gray-50'}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-700 text-xs">{q.subject}</span>
                    {q.is_answered && <CheckCircle className="w-3.5 h-3.5 text-green-500" />}
                  </div>
                  <p className="text-gray-600 mt-1 text-xs">{q.question}</p>
                  {q.answer && <p className="text-green-700 mt-1 text-xs border-t border-green-100 pt-1"><strong>Answer:</strong> {q.answer}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
    </div>
  );
}