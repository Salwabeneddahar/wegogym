import React, { useEffect, useState } from 'react';
import { apiService } from '../services/apiService';

const AdminSupport: React.FC = () => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(false);
  const [unsubscribeTickets, setUnsubscribeTickets] = useState<(() => void) | null>(null);
  const [unsubscribeMessages, setUnsubscribeMessages] = useState<(() => void) | null>(null);

  useEffect(() => {
    const unsub = apiService.subscribeSupportTickets((list: any[]) => {
      setTickets(list || []);
      if (!selected && list && list.length) setSelected(list[0]);
    });
    setUnsubscribeTickets(() => unsub);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!selected) {
      setMessages([]);
      if (unsubscribeMessages) { unsubscribeMessages(); setUnsubscribeMessages(null); }
      return;
    }
    // subscribe to messages for selected ticket
    const unsub = apiService.subscribeTicketMessages(selected.id, (msgs: any[]) => {
      setMessages(msgs || []);
    });
    setUnsubscribeMessages(() => unsub);
    return () => unsub();
  }, [selected]);

  const handleSelect = (ticket: any) => {
    setSelected(ticket);
  };

  const handleReply = async () => {
    if (!selected || !reply.trim()) return;
    setLoading(true);
    try {
      await apiService.postSupportMessage(selected.id, { from: 'support@wegogym.ai', content: reply, fromRole: 'admin' });
      setReply('');
      // immediate refresh
      const msgs = await apiService.getSupportMessages(selected.id);
      setMessages(msgs || []);
    } catch (e) {
      console.error('[AdminSupport] postSupportMessage failed', e);
    }
    setLoading(false);
  };

  const changeStatus = async (status: 'open' | 'pending' | 'closed') => {
    if (!selected) return;
    try {
      await apiService.updateSupportStatus(selected.id, status as any);
      const updated = await apiService.listSupportTickets();
      setTickets(updated || []);
      const newSel = (updated || []).find((t: any) => t.id === selected.id);
      setSelected(newSel || null);
    } catch (e) {
      console.error('[AdminSupport] updateSupportStatus failed', e);
    }
  };

  return (
    <div className="flex gap-6">
      <div className="w-1/3 bg-white dark:bg-slate-800 p-4 rounded shadow">
        <h3 className="font-black mb-4">Support Tickets</h3>
        {tickets.length === 0 ? <div className="text-sm text-slate-500">No tickets</div> : (
          <div className="space-y-2 max-h-[70vh] overflow-auto">
            {tickets.map(t => (
              <div key={t.id} onClick={() => handleSelect(t)} className={`p-3 rounded cursor-pointer ${selected && selected.id === t.id ? 'bg-indigo-50 dark:bg-indigo-900/30' : 'bg-slate-50 dark:bg-slate-800/30'}`}>
                <div className="flex justify-between items-center">
                  <div className="font-semibold">{t.subject || t.id}</div>
                  <div className="text-xs text-slate-400 uppercase">{t.status}</div>
                </div>
                <div className="text-xs text-slate-500">{t.userEmail}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 bg-white dark:bg-slate-800 p-4 rounded shadow">
        {selected ? (
          <>
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-black text-xl">{selected.subject}</h3>
                <div className="text-sm text-slate-400">{selected.userEmail} • {new Date(selected.createdAt).toLocaleString()}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => changeStatus('open')} className="px-3 py-1 rounded bg-green-50 text-green-600">Open</button>
                <button onClick={() => changeStatus('pending')} className="px-3 py-1 rounded bg-yellow-50 text-yellow-600">Pending</button>
                <button onClick={() => changeStatus('closed')} className="px-3 py-1 rounded bg-red-50 text-red-600">Close</button>
              </div>
            </div>

            <div className="mt-4 max-h-[60vh] overflow-auto space-y-4">
              {messages.length === 0 ? <div className="text-sm text-slate-500">No messages yet</div> : messages.map(m => (
                <div key={m.id} className="p-3 rounded bg-slate-50 dark:bg-slate-900">
                  <div className="text-xs text-slate-400">{m.from} • {new Date(m.createdAt).toLocaleString()}</div>
                  <div className="mt-1">{m.content}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 border-t pt-4">
              <textarea value={reply} onChange={e => setReply(e.target.value)} className="w-full p-3 rounded mb-2 bg-slate-50 dark:bg-slate-900" rows={4} />
              <div className="flex justify-end gap-2">
                <button onClick={() => setReply('')} className="px-4 py-2 rounded border">Cancel</button>
                <button onClick={handleReply} disabled={loading} className="px-4 py-2 rounded bg-indigo-600 text-white">{loading ? 'Sending...' : 'Send Reply'}</button>
              </div>
            </div>
          </>
        ) : (
          <div className="text-slate-500">Select a ticket to view messages</div>
        )}
      </div>
    </div>
  );
};

export default AdminSupport;
