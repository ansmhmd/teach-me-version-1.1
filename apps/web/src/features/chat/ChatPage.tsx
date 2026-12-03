import { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, ChevronLeft, CheckCheck, Loader2, AlertCircle } from 'lucide-react';
import { api } from '../../shared/api/client';
import { useAuth } from '../../shared/hooks/useAuth';
import { useRealtimeMessages } from '../../shared/hooks/useRealtime';
import type { Conversation, Message } from '../../shared/types';
import clsx from 'clsx';

interface ConversationWithProfile extends Conversation {
  other_user?: { user_id: string; full_name: string; avatar_url?: string };
}

export default function ChatPage() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const { messages, loading: messagesLoading } = useRealtimeMessages(activeId || undefined, !!activeId);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeId]);

  async function fetchConversations() {
    setLoading(true);
    api.get<{ data: Conversation[] }>('/chat/conversations')
      .then(res => setConversations(res.data || []))
      .catch(err => setError(err?.message || 'Failed to load conversations'))
      .finally(() => setLoading(false));
  }

  async function openConversation(conv: Conversation) {
    setActiveId(conv.id);
    if (conv.last_message && !conv.last_message.is_read) {
      api.put(`/chat/conversations/${conv.id}/read`, {}).catch(() => {});
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = content.trim();
    if (!activeId || !trimmed || sending) return;
    setSending(true);
    try {
      await api.post(`/chat/conversations/${activeId}/messages`, { content: trimmed });
      setContent('');
      fetchConversations();
    } catch (err: any) {
      setError(err?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  }

  const active = conversations.find(c => c.id === activeId) || null;
  const otherUserId = active ? (user?.id === active.student_id ? active.tutor_id : active.student_id) : null;
  const otherProfile = active ? (user?.id === active.student_id ? active.tutor_profile : active.student_profile) : null;

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>;

  return (
    <div className="h-[calc(100vh-8rem)] flex bg-white rounded-2xl border border-gray-200 overflow-hidden">
      {/* Conversation list */}
      <div className={`w-full sm:w-72 md:w-80 border-r border-gray-100 flex flex-col ${activeId ? 'hidden sm:flex' : ''}`}>
        <div className="p-4 border-b border-gray-100 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-primary-600" />
          <h2 className="font-semibold text-gray-900">Messages</h2>
        </div>
        {error && <div className="flex items-center gap-2 text-red-500 text-xs bg-red-50 p-3"><AlertCircle className="w-3.5 h-3.5" />{error}</div>}
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">No conversations yet. Find a tutor to start chatting!</p>
            </div>
          ) : (
            conversations.map(conv => {
              const isStudent = user?.id === conv.student_id;
              const name = isStudent ? conv.tutor_profile?.full_name : conv.student_profile?.full_name;
              return (
                <button
                  key={conv.id}
                  onClick={() => openConversation(conv)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left',
                    activeId === conv.id && 'bg-primary-50/60'
                  )}
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-violet-500 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                    {(name || '?').charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{name || 'User'}</p>
                    {conv.last_message && (
                      <p className={clsx('text-xs truncate', conv.last_message.is_read ? 'text-gray-400' : 'text-gray-600 font-medium')}>
                        {conv.last_message.content}
                      </p>
                    )}
                  </div>
                  {conv.last_message && !conv.last_message.is_read && conv.last_message.sender_id !== user?.id && (
                    <span className="w-2.5 h-2.5 bg-primary-500 rounded-full flex-shrink-0" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Messages area */}
      <div className={`flex-1 flex flex-col ${activeId ? '' : 'hidden sm:flex'}`}>
        {!active ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">Select a conversation</p>
            </div>
          </div>
        ) : (
          <>
            <div className="p-4 border-b border-gray-100 flex items-center gap-3">
              <button onClick={() => setActiveId(null)} className="sm:hidden p-1.5 rounded-lg text-gray-400 hover:bg-gray-100"><ChevronLeft className="w-5 h-5" /></button>
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500 to-violet-500 flex items-center justify-center text-white font-semibold text-sm">
                {(otherProfile?.full_name || '?').charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">{otherProfile?.full_name || 'User'}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50/50">
              {messagesLoading && <div className="text-center py-6"><Loader2 className="w-5 h-5 animate-spin text-primary-400 mx-auto" /></div>}
              {!messagesLoading && messages.length === 0 && (
                <div className="text-center py-12 text-gray-400 text-sm">Say hello to start the conversation!</div>
              )}
              {messages.map(msg => {
                const mine = msg.sender_id === user?.id;
                return (
                  <div key={msg.id} className={clsx('flex', mine ? 'justify-end' : 'justify-start')}>
                    <div className={clsx(
                      'max-w-[75%] px-4 py-2 rounded-2xl text-sm',
                      mine ? 'bg-primary-600 text-white rounded-br-sm' : 'bg-white text-gray-800 border border-gray-100 rounded-bl-sm shadow-sm'
                    )}>
                      <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                      <div className={clsx('flex items-center gap-1 mt-1 text-[10px]', mine ? 'text-primary-200' : 'text-gray-400')}>
                        {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {mine && <CheckCheck className={clsx('w-3 h-3', msg.is_read && 'text-sky-300')} />}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSend} className="p-3 border-t border-gray-100 flex gap-2">
              <input
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-4 py-2.5 bg-gray-50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500/25 focus:bg-white border border-transparent focus:border-primary-200 transition-all"
              />
              <button
                type="submit"
                disabled={!content.trim() || sending}
                className="px-4 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 disabled:opacity-50 flex items-center gap-2"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}