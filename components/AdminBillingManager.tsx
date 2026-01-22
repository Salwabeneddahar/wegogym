import React, { useState, useEffect, useMemo } from 'react';
import { User, SubscriptionPlan, BillingMetadata, AdminSession, BillingInfo, FinancialLedgerEntry, LedgerEventType } from '../types';
import { adminUserService } from '../services/adminUserService';
import { adminBillingService } from '../services/adminBillingService';
import { paymentService } from '../services/paymentService';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from '../App';

interface AdminBillingManagerProps {
  admin: AdminSession;
}

const AdminBillingManager: React.FC<AdminBillingManagerProps> = ({ admin }) => {
  const { t } = useTranslation();
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [draftPlan, setDraftPlan] = useState<SubscriptionPlan | null>(null);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const allUsers = await adminUserService.getAllUsers();
      setUsers(allUsers);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const selectedUser = useMemo(() => 
    users.find(u => u.id === selectedUserId),
    [users, selectedUserId]
  );

  const filteredUsers = useMemo(() => {
    return users.filter(u => 
      u.username.toLowerCase().includes(search.toLowerCase()) || 
      u.email.toLowerCase().includes(search.toLowerCase())
    );
  }, [users, search]);

  const currentSub = useMemo(() => 
    selectedUserId ? adminBillingService.getMetadataForUser(selectedUserId) : null,
    [selectedUserId]
  );

  const billingInfo = useMemo(() => 
    selectedUserId ? adminBillingService.getBillingInfo(selectedUserId) : null,
    [selectedUserId]
  );

  useEffect(() => {
    if (currentSub) {
      setDraftPlan(currentSub.currentPlan);
    }
  }, [currentSub]);

  const handleAssignPlan = () => {
    if (!selectedUserId || !draftPlan || !selectedUser) return;
    
    const price = draftPlan === 'Premium' ? 29.00 : draftPlan === 'Pro' ? 12.00 : 0;
    const currentInfo = adminBillingService.getBillingInfo(selectedUserId);
    
    // Default billing info if none exists
    const newInfo: BillingInfo = currentInfo ? {
      ...currentInfo,
      price,
      status: draftPlan === 'Free' ? 'active' : 'active'
    } : {
      cardBrand: 'Visa',
      last4: '4242',
      billingEmail: 'node-' + selectedUserId.slice(0, 4) + '@wegogym.ai',
      country: 'US',
      price,
      currency: 'USD',
      status: 'active'
    };

    // 1. Prepare Financial Ledger Entry
    const ledgerEntry: FinancialLedgerEntry = {
      ledger_id: `LDG-ADM-${Date.now()}`,
      user_id: selectedUser.id,
      username: selectedUser.username,
      event_type: 'UPGRADE',
      plan_before: selectedUser.subscriptionPlan,
      plan_after: draftPlan,
      amount: price,
      currency: 'USD',
      payment_method: 'none',
      status: 'success',
      timestamp: new Date().toISOString(),
      billing_cycle: 'monthly',
      source: 'Admin Override'
    };

    // 2. Write to Ledger
    paymentService.logToLedger(ledgerEntry);

    adminBillingService.saveBillingInfo(selectedUserId, newInfo);
    adminBillingService.saveMetadata(selectedUserId, { currentPlan: draftPlan, status: 'active' }, 'PLAN_OVERRIDE', admin.adminId);
    
    fetchUsers();
  };

  const handleCancel = () => {
    if (!selectedUserId || !confirm(t('admin.subscriptions_v3.confirm_cancel')) || !selectedUser) return;
    
    // 1. Prepare Financial Ledger Entry
    const ledgerEntry: FinancialLedgerEntry = {
      ledger_id: `LDG-ADM-CNL-${Date.now()}`,
      user_id: selectedUser.id,
      username: selectedUser.username,
      event_type: 'CANCEL',
      plan_before: selectedUser.subscriptionPlan,
      plan_after: 'Free',
      amount: 0,
      currency: 'USD',
      payment_method: 'none',
      status: 'success',
      timestamp: new Date().toISOString(),
      billing_cycle: 'monthly',
      source: 'Admin Override'
    };

    // 2. Write to Ledger
    paymentService.logToLedger(ledgerEntry);

    adminBillingService.cancelSubscription(selectedUserId, admin.adminId);
    fetchUsers();
  };

  const handleStartTrial = () => {
    if (!selectedUserId || !selectedUser) return;
    
    // 1. Prepare Financial Ledger Entry
    const ledgerEntry: FinancialLedgerEntry = {
      ledger_id: `LDG-ADM-TRL-${Date.now()}`,
      user_id: selectedUser.id,
      username: selectedUser.username,
      event_type: 'TRIAL',
      plan_before: selectedUser.subscriptionPlan,
      plan_after: 'Pro',
      amount: 0,
      currency: 'USD',
      payment_method: 'trial',
      status: 'success',
      timestamp: new Date().toISOString(),
      billing_cycle: 'monthly',
      source: 'Admin Override'
    };

    // 2. Write to Ledger
    paymentService.logToLedger(ledgerEntry);

    adminBillingService.startTrial(selectedUserId, 15, admin.adminId);
    fetchUsers();
  };

  const handleEndTrial = () => {
    if (!selectedUserId || !selectedUser) return;
    
    // 1. Prepare Financial Ledger Entry
    const ledgerEntry: FinancialLedgerEntry = {
      ledger_id: `LDG-ADM-ENDTRL-${Date.now()}`,
      user_id: selectedUser.id,
      username: selectedUser.username,
      event_type: 'CANCEL',
      plan_before: selectedUser.subscriptionPlan,
      plan_after: 'Free',
      amount: 0,
      currency: 'USD',
      payment_method: 'none',
      status: 'success',
      timestamp: new Date().toISOString(),
      billing_cycle: 'monthly',
      source: 'Admin Override'
    };

    // 2. Write to Ledger
    paymentService.logToLedger(ledgerEntry);

    adminBillingService.cancelSubscription(selectedUserId, admin.adminId);
    fetchUsers();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 page-transition">
      {/* Registry Column */}
      <div className="lg:col-span-2 space-y-6">
        <div className="relative group max-w-md">
          <i className="fas fa-search absolute left-6 top-1/2 -translate-y-1/2 text-slate-600 group-focus-within:text-indigo-500 transition-colors"></i>
          <input 
            type="text" 
            placeholder={t('admin.users.scan_signatures')}
            className="w-full p-6 pl-16 bg-slate-900/50 border border-white/5 rounded-[32px] text-white outline-none focus:border-indigo-500/50 transition-all font-bold text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="bg-slate-950/40 rounded-[48px] overflow-hidden border border-white/5 shadow-2xl backdrop-blur-md">
          <table className="w-full text-left border-collapse">
            <thead className="bg-white/[0.03] text-[10px] font-black uppercase text-slate-500 tracking-[0.2em]">
              <tr>
                <th className="p-8">{t('admin.users.node_identity')}</th>
                <th className="p-8">{t('admin.subscriptions_v3.plan')}</th>
                <th className="p-8">{t('admin.subscriptions_v3.status')}</th>
                <th className="p-8 text-right">{t('admin.users.action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredUsers.map(u => {
                const sub = adminBillingService.getMetadataForUser(u.id, u.subscriptionPlan);
                return (
                  <tr key={u.id} className={`hover:bg-white/[0.02] transition-colors group cursor-pointer ${selectedUserId === u.id ? 'bg-indigo-50/5' : ''}`} onClick={() => setSelectedUserId(u.id)}>
                    <td className="p-8">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center font-black text-xs">{u.username.charAt(0)}</div>
                        <div>
                          <p className="text-white font-bold text-sm">{u.username}</p>
                          <p className="text-slate-500 font-mono text-[9px] uppercase truncate w-32">{u.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-8">
                      <span className="text-indigo-400 font-black text-[11px] uppercase tracking-widest">{sub.currentPlan}</span>
                    </td>
                    <td className="p-8">
                      <span className={`px-4 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest ${
                        sub.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' :
                        sub.status === 'trial' ? 'bg-amber-500/10 text-amber-500' :
                        'bg-rose-500/10 text-rose-500'
                      }`}>
                        {sub.status}
                      </span>
                    </td>
                    <td className="p-8 text-right">
                      <i className={`fas fa-chevron-right text-slate-800 transition-all ${selectedUserId === u.id ? 'text-indigo-500 translate-x-2' : ''}`}></i>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Control Column */}
      <div className="lg:col-span-1">
        <AnimatePresence mode="wait">
          {selectedUserId && currentSub ? (
            <motion.div 
              key={selectedUserId}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="bg-slate-950/40 p-10 rounded-[56px] border border-white/5 shadow-2xl backdrop-blur-md sticky top-8"
            >
              <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-8 flex items-center gap-4">
                <i className="fas fa-credit-card text-indigo-500"></i>
                {t('admin.subscriptions_v3.actions')}
              </h3>

              <div className="space-y-10">
                {/* Billing Info Section */}
                <section className="space-y-4">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                    Billing Details
                  </p>
                  {billingInfo ? (
                    <div className="p-6 bg-white/5 border border-white/10 rounded-3xl space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-black text-slate-500 uppercase">Card Details</span>
                        <span className="text-white text-xs font-mono">{billingInfo.cardBrand} •••• {billingInfo.last4}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-black text-slate-500 uppercase">Card Holder</span>
                        <span className="text-slate-300 text-xs font-bold truncate max-w-[140px]">{billingInfo.cardholderName || '--'}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-black text-slate-500 uppercase">Phone Number</span>
                        <span className="text-slate-300 text-xs font-mono">{billingInfo.phoneNumber || '--'}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-black text-slate-500 uppercase">Expiry Date</span>
                        <span className="text-white text-xs font-mono">{billingInfo.expiryDate || '--'}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-black text-slate-500 uppercase">Monthly Price</span>
                        <span className="text-emerald-400 text-xs font-bold">${billingInfo.price.toFixed(2)} {billingInfo.currency}</span>
                      </div>
                      <div className="flex justify-between items-center pt-2 border-t border-white/5">
                        <span className="text-[9px] font-black text-indigo-400 uppercase">
                          Next Sync Date
                        </span>
                        <span className="text-white text-xs font-mono">{billingInfo.nextBillingDate ? new Date(billingInfo.nextBillingDate).toLocaleDateString() : '--'}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[10px] text-slate-600 italic px-2">No stored billing node detected.</p>
                  )}
                </section>

                {/* Plan Selection */}
                <section className="space-y-4">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t('admin.subscriptions_v3.assign_plan')}</p>
                  <div className="grid grid-cols-1 gap-2">
                    {(['Free', 'Pro', 'Premium'] as SubscriptionPlan[]).map(p => (
                      <button 
                        key={p}
                        onClick={() => setDraftPlan(p)}
                        className={`w-full p-4 rounded-2xl border transition-all text-left flex items-center justify-between group plan-card ${
                          draftPlan === p ? 'selected border-indigo-500 text-white' : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10'
                        }`}
                      >
                        <span className="font-black uppercase text-[10px] tracking-widest">{p}</span>
                        {draftPlan === p && <i className="fas fa-check-circle"></i>}
                      </button>
                    ))}
                  </div>
                  {draftPlan !== currentSub.currentPlan && (
                    <button 
                      onClick={handleAssignPlan}
                      className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl hover:bg-indigo-700 transition-all active:scale-95 mt-2"
                    >
                      Assign {draftPlan} Plan
                    </button>
                  )}
                </section>

                {/* Trial Management */}
                <section className="space-y-4">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{t('admin.subscriptions_v3.trial')}</p>
                  {currentSub.status === 'trial' ? (
                    <div className="p-6 bg-amber-500/10 border border-amber-500/20 rounded-3xl space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-[9px] font-black text-amber-500 uppercase tracking-widest">{t('admin.subscriptions_v3.trial_expiry')}</span>
                        <span className="text-white font-mono text-xs">{new Date(currentSub.trialEndsAt!).toLocaleDateString()}</span>
                      </div>
                      <button onClick={handleEndTrial} className="w-full py-3 bg-rose-500 text-white rounded-xl font-black uppercase text-[9px] tracking-widest shadow-xl hover:bg-rose-600 transition-all">{t('admin.subscriptions_v3.end_trial')}</button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                       <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest border-l-2 border-indigo-500 pl-3">
                         Standard protocol offers a 15-day trial node.
                       </p>
                       <div className="flex justify-between items-center pt-2">
                          <span className="text-xs text-white font-black">15 Days</span>
                          <button onClick={handleStartTrial} className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-black uppercase text-[9px] tracking-widest shadow-lg hover:bg-indigo-700 transition-all">{t('admin.subscriptions_v3.start_trial')}</button>
                       </div>
                    </div>
                  )}
                </section>

                {/* Cancellation Logic */}
                <section className="pt-6 border-t border-white/5">
                  <button 
                    onClick={handleCancel}
                    disabled={currentSub.currentPlan === 'Free'}
                    className="w-full py-4 border border-rose-500/30 text-rose-500 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-rose-500 hover:text-white transition-all shadow-lg disabled:opacity-20 disabled:cursor-not-allowed"
                  >
                    {t('admin.subscriptions_v3.cancel_sub')}
                  </button>
                </section>

                {/* Mutation History */}
                <section className="space-y-6">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">{t('admin.subscriptions_v3.history')}</p>
                  <div className="space-y-4 max-h-[200px] overflow-y-auto pr-2 no-scrollbar">
                    {currentSub.history.length === 0 ? (
                      <p className="text-[9px] text-slate-700 font-bold uppercase tracking-widest italic">Protocol ledger empty.</p>
                    ) : currentSub.history.map((h, i) => (
                      <div key={i} className="relative pl-6 border-l border-white/10 pb-4 last:pb-0">
                        <div className="absolute left-[-4.5px] top-0 w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.5)]"></div>
                        <p className="text-[10px] font-black text-white uppercase mb-1">{h.action.replace(/_/g, ' ')}</p>
                        <p className="text-[8px] font-bold text-slate-500 uppercase mb-2">
                          {h.oldPlan} <i className="fas fa-arrow-right text-[6px] mx-1"></i> {h.newPlan}
                        </p>
                        <p className="text-[8px] text-slate-600 font-mono uppercase">
                          {new Date(h.date).toLocaleString()} • Admin: {h.adminId || 'SYS'}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </motion.div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-20 bg-slate-950/20 rounded-[56px] border-2 border-dashed border-white/5 text-center">
              <i className="fas fa-credit-card text-6xl text-slate-800 mb-6"></i>
              <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest leading-relaxed">Select a node to interrogate billing history.</p>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AdminBillingManager;