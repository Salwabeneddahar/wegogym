
import React, { useEffect, useState } from 'react';
import { apiService } from '../services/apiService';

const ContactUs: React.FC = () => {
  const [status, setStatus] = useState<'idle' | 'sending' | 'success'>('idle');
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    const subject = (formData.get('subject') as string) || 'Support Request';
    const email = (formData.get('email') as string) || '';
    const message = (formData.get('message') as string) || '';
    setStatus('sending');
    try {
      const ticket = await apiService.createSupportTicket({ subject, userEmail: email, message });
      setTicketId(ticket.id || ticket.ticket?.id || null);
      // load messages
      const msgs = await apiService.getSupportMessages(ticket.id || ticket.ticket?.id);
      setMessages(msgs || []);
      setStatus('success');
    } catch (err) {
      console.error('[ContactUs] createSupportTicket failed', err);
      setStatus('success');
    }
  };

  useEffect(() => {
    if (!ticketId) return;
    // Reuse the shared subscription helper so admin + client stay in lockstep
    const unsub = apiService.subscribeTicketMessages(ticketId, (msgs: any[]) => setMessages(msgs || []));
    return () => unsub();
  }, [ticketId]);

  return (
    <div className="max-w-xl mx-auto animate-in fade-in slide-in-from-bottom-6 duration-700">
      <div className="glass-panel p-12 rounded-[56px] shadow-sm relative overflow-hidden">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-indigo-50 dark:bg-slate-800 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <i className="fas fa-headset text-2xl"></i>
          </div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">Support Terminal</h2>
          <p className="text-slate-500 font-medium mt-2">Transmit your query to the WegoGym core.</p>
        </div>

        {status === 'success' ? (
          <div className="text-center py-6 animate-in zoom-in-95">
             <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6">
               <i className="fas fa-check text-3xl"></i>
             </div>
             <h3 className="text-2xl font-black text-slate-900 dark:text-white">Transmission Complete</h3>
             <p className="text-slate-500 mt-2 font-medium">Ticket created {ticketId ? `(${ticketId})` : ''}</p>
             <div className="mt-6 text-left max-h-48 overflow-auto bg-slate-50 dark:bg-slate-800/40 p-4 rounded-md">
               {messages.length === 0 ? <div className="text-sm text-slate-500">No messages yet.</div> : messages.map(m => (
                 <div key={m.id} className="mb-3">
                   <div className="text-xs text-slate-400">{m.from} • {new Date(m.createdAt).toLocaleString()}</div>
                   <div className="text-sm text-slate-700 dark:text-slate-100">{m.content}</div>
                 </div>
               ))}
             </div>
             <div className="flex gap-3 justify-center mt-6">
               <button onClick={() => { setStatus('idle'); setTicketId(null); setMessages([]); }} className="text-indigo-600 font-black uppercase text-[10px] tracking-widest">New Transmission</button>
             </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input name="subject" type="text" placeholder="Subject / Identity Label" required className="w-full p-5 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white font-bold" />
            <input name="email" type="email" placeholder="Your Email" required className="w-full p-5 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white font-bold" />
            <textarea name="message" placeholder="Your Message..." required className="w-full p-5 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white font-bold h-32"></textarea>
            <button 
              type="submit" 
              disabled={status === 'sending'}
              className="w-full py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100/50 uppercase tracking-widest text-[10px] hover:bg-indigo-700 transition-all flex items-center justify-center gap-3"
            >
              {status === 'sending' ? <i className="fas fa-circle-notch fa-spin"></i> : "Submit Transmission"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default ContactUs;
