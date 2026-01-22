import React, { useState, useMemo, useEffect } from 'react';
import { User, SubscriptionPlan, FinancialLedgerEntry, LedgerEventType } from '../types';
import { apiService } from '../services/apiService';
import { adminBillingService } from '../services/adminBillingService';
import { paymentService } from '../services/paymentService';
import { useTranslation } from '../App';
import { motion, AnimatePresence } from 'framer-motion';

interface SubscribeProps {
  user: User;
  onUpdateUser: (u: User) => void;
}

const Subscribe: React.FC<SubscribeProps> = ({ user, onUpdateUser }) => {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState<SubscriptionPlan | null>(null);
  const [focusedIndex, setFocusedIndex] = useState(1); // Default to Pro (middle)
  
  // Payment Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentPlan, setPaymentPlan] = useState<SubscriptionPlan | null>(null);
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [isVoucherApplied, setIsVoucherApplied] = useState(false);

  // Refund Modal State
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [refundReason, setRefundReason] = useState('not_satisfied');
  const [refundFeedback, setRefundFeedback] = useState('');
  const [refundConfirmed, setRefundConfirmed] = useState(false);
  const [isRefunding, setIsRefunding] = useState(false);
  
  const [paymentForm, setPaymentForm] = useState({
    phone: '',
    name: '',
    card: '',
    expiry: '',
    cvc: '',
    cardType: '' as 'Visa' | 'Mastercard' | 'JCB' | ''
  });

  const [errors, setErrors] = useState({
    card: '',
    expiry: '',
    cvc: ''
  });
  
  const plans = useMemo(() => [
    {
      id: 'Free' as SubscriptionPlan,
      price: '$0',
      period: 'Forever',
      description: 'The essentials to get you started.',
      features: [
        'Daily habit tracking',
        'Basic nutrient logs',
        'Standard workout library',
        'Community support'
      ],
      color: 'slate'
    },
    {
      id: 'Pro' as SubscriptionPlan,
      price: '$12',
      period: 'Per month',
      description: 'Advanced insights for serious training.',
      features: [
        'Everything in Free',
        'AI Food Scanner (Photos)',
        'AI Workout Form Coaching',
        'Unlimited custom habits',
        'Priority support'
      ],
      recommended: true,
      color: 'indigo'
    },
    {
      id: 'Premium' as SubscriptionPlan,
      price: '$29',
      period: 'Per month',
      description: 'The ultimate fitness performance plan.',
      features: [
        'Everything in Pro',
        'Real-time health analytics',
        'Voice Assistant Pro',
        'Exclusive exercise library',
        'Personal habit design',
        'Early access to features'
      ],
      color: 'amber'
    }
  ], []);

  // Sync focused index with user's current plan on mount
  useEffect(() => {
    const currentIndex = plans.findIndex(p => p.id === user.subscriptionPlan);
    if (currentIndex !== -1) setFocusedIndex(currentIndex);
  }, [user.subscriptionPlan, plans]);

  const handleSubscribe = async (plan: SubscriptionPlan) => {
    if (user.subscriptionPlan === plan || user.refundStatus === 'REQUESTED') return;
    setIsLoading(plan);
    try {
      const updatedUser = await apiService.updateSubscription(user.id, plan);
      onUpdateUser(updatedUser || { ...user, subscriptionPlan: plan });
    } catch (err) {
      alert("Error updating plan. Please try again.");
    } finally {
      setIsLoading(null);
    }
  };

  const handleApplyVoucher = () => {
    setVoucherError(null);
    const code = voucherCode.trim();
    const normalized = code.replace(/\s+/g, '').replace(/[-_]/g, '').toLowerCase();
    const isPro = normalized === 'pro' || normalized === 'proplan';
    const isPremium = normalized === 'premium' || normalized === 'premiumplan';
    if (isPro || isPremium) {
      const plan = isPro ? 'Pro' : 'Premium';
      setPaymentPlan(plan as SubscriptionPlan);
      setIsVoucherApplied(true);
      setVoucherError(null);
    } else {
      setVoucherError("Invalid voucher code.");
    }
  };

  const handleConfirmPayment = async () => {
    if (!isVoucherApplied && (!paymentForm.phone || !paymentForm.name || !paymentForm.card || !paymentForm.expiry || !paymentForm.cvc)) {
      alert("Please fill in all required fields.");
      return;
    }

    // Basic validation check
    if (!isVoucherApplied) {
      const cleanCard = paymentForm.card.replace(/\s/g, '');
      if (cleanCard.length < 15) {
        setErrors(prev => ({ ...prev, card: 'Card number too short' }));
        return;
      }
    }

    if (!paymentPlan) return;

    const priceVal = paymentPlan === 'Premium' ? 29 : 12;
    const nextBilling = new Date();
    nextBilling.setDate(nextBilling.getDate() + 30);

    const cleanCard = paymentForm.card.replace(/\s/g, '');

    // 1. Prepare Financial Ledger Entry
    let eventType: LedgerEventType = 'ACTIVATE';
    if (isVoucherApplied) eventType = 'REDEEM';
    else if (user.subscriptionPlan !== 'Free') eventType = 'UPGRADE';

    const ledgerEntry: FinancialLedgerEntry = {
      ledger_id: `LDG-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
      user_id: user.id,
      username: user.username,
      event_type: eventType,
      plan_before: user.subscriptionPlan,
      plan_after: paymentPlan,
      amount: isVoucherApplied ? 0 : priceVal,
      currency: 'USD',
      payment_method: isVoucherApplied ? 'voucher' : 'card',
      card_type: isVoucherApplied ? undefined : (paymentForm.cardType || 'Unknown'),
      last4: isVoucherApplied ? undefined : cleanCard.slice(-4),
      status: 'success',
      billing_cycle: 'monthly',
      next_billing_date: nextBilling.toISOString(),
      source: 'Secure Activation',
      timestamp: new Date().toISOString()
    };

    // 2. Save Detailed Billing Profile
    adminBillingService.saveBillingInfo(user.id, {
      cardBrand: isVoucherApplied ? 'VOUCHER' : (paymentForm.cardType || 'Unknown'),
      last4: isVoucherApplied ? 'REDEEM' : cleanCard.slice(-4),
      billingEmail: user.email,
      country: 'US',
      // Fix: 'expiryStr' was undefined. Using 'nextBilling.toISOString()' to set the next billing date.
      nextBillingDate: nextBilling.toISOString(),
      price: isVoucherApplied ? 0 : priceVal,
      currency: 'USD',
      status: 'active',
      phoneNumber: paymentForm.phone || 'VOUCHER_CODE',
      cardholderName: paymentForm.name || 'VOUCHER_REDEEMER',
      expiryDate: paymentForm.expiry || '00/00'
    });

    // 3. Write to Financial Ledger (NOT Audit Log)
    paymentService.logToLedger(ledgerEntry);

    // 4. Sync Metadata for Admin Transparency
    adminBillingService.saveMetadata(
      user.id, 
      { currentPlan: paymentPlan, status: 'active' }, 
      isVoucherApplied ? 'REDEEMED_CODE' : 'USER_UPGRADED', 
      'USER'
    );

    // 5. Finalize Activation
    await handleSubscribe(paymentPlan);
    
    setIsPaymentModalOpen(false);
    resetModal();
  };

  const handleExecuteRefund = async () => {
    if (!refundConfirmed) return;
    setIsRefunding(true);
    try {
      const updatedUser = await apiService.executeSubscriptionRefund(user, refundReason, refundFeedback);
      onUpdateUser(updatedUser);
      setIsRefundModalOpen(false);
      resetRefundModal();
      alert(t('refund.success_requested_message') || "Refund request submitted for review.");
    } catch (err) {
      alert("Error executing refund protocol.");
    } finally {
      setIsRefunding(false);
    }
  };

  const resetModal = () => {
    setVoucherCode('');
    setVoucherError(null);
    setIsVoucherApplied(false);
    setPaymentForm({ phone: '', name: '', card: '', expiry: '', cvc: '', cardType: '' });
    setErrors({ card: '', expiry: '', cvc: '' });
  };

  const resetRefundModal = () => {
    setRefundReason('not_satisfied');
    setRefundFeedback('');
    setRefundConfirmed(false);
  };

  // Card formatting logic
  const handleCardChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 19) value = value.slice(0, 19);
    
    // Format with spaces
    const formatted = value.match(/.{1,4}/g)?.join(' ') || value;
    
    // Auto-detect card type
    let detectedType: 'Visa' | 'Mastercard' | 'JCB' | '' = '';
    if (value.startsWith('4')) detectedType = 'Visa';
    else if (/^5[1-5]/.test(value) || /^2[2-7]/.test(value)) detectedType = 'Mastercard';
    else if (value.startsWith('35')) detectedType = 'JCB';

    setPaymentForm(prev => ({ ...prev, card: formatted, cardType: detectedType }));
    if (errors.card) setErrors(prev => ({ ...prev, card: '' }));
  };

  // Expiry formatting logic
  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 4) value = value.slice(0, 4);

    let formatted = value;
    if (value.length >= 2) {
      const month = parseInt(value.slice(0, 2));
      if (month > 12) {
        formatted = '12' + value.slice(2);
      } else if (month === 0 && value.length === 2) {
        formatted = '01';
      } else {
        formatted = value.slice(0, 2) + ' / ' + value.slice(2);
      }
    }

    setPaymentForm(prev => ({ ...prev, expiry: formatted }));
    if (errors.expiry) setErrors(prev => ({ ...prev, expiry: '' }));
  };

  // CVC formatting logic
  const handleCvcChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    const maxLength = paymentForm.cardType === 'JCB' ? 4 : 3;
    if (value.length > maxLength) return;
    setPaymentForm(prev => ({ ...prev, cvc: value }));
    if (errors.cvc) setErrors(prev => ({ ...prev, cvc: '' }));
  };

  // Card layout constants for animation
  const CARD_WIDTH = 340;
  const CARD_GAP = 20;

  const handleDragEnd = (e: any, { offset, velocity }: any) => {
    const swipeThreshold = 50;
    const velocityThreshold = 500;
    
    if (offset.x < -swipeThreshold || velocity.x < -velocityThreshold) {
      if (focusedIndex < plans.length - 1) setFocusedIndex(focusedIndex + 1);
    } else if (offset.x > swipeThreshold || velocity.x > velocityThreshold) {
      if (focusedIndex > 0) setFocusedIndex(focusedIndex - 1);
    }
  };

  const isRefundPending = user.refundStatus === 'REQUESTED';

  return (
    <div className="max-w-7xl mx-auto space-y-16 py-8 animate-in fade-in slide-in-from-bottom-6 duration-700 overflow-hidden">
      <div className="text-center space-y-4 px-4">
        <h2 className="text-4xl md:text-6xl font-black text-slate-900 dark:text-white tracking-tighter uppercase">Upgrade Your Plan</h2>
        <p className="text-lg md:text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto font-medium">Choose the plan that fits your fitness journey.</p>
      </div>

      {/* Kinetic Swipe Carousel Container */}
      <div className="relative h-[700px] flex items-center justify-center perspective-2000">
        <motion.div 
          className="relative w-full h-full flex items-center justify-center"
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.1}
          onDragEnd={handleDragEnd}
        >
          {plans.map((plan, idx) => {
            const isFocused = focusedIndex === idx;
            const isCurrent = user.subscriptionPlan === plan.id;
            const offset = idx - focusedIndex;
            
            return (
              <motion.div 
                key={plan.id}
                onClick={() => setFocusedIndex(idx)}
                initial={false}
                animate={{ 
                  x: offset * (CARD_WIDTH + CARD_GAP),
                  scale: isFocused ? 1 : 0.85,
                  rotateY: offset * 25,
                  z: isFocused ? 0 : -250,
                  opacity: Math.abs(offset) > 1 ? 0 : isFocused ? 1 : 0.5,
                  filter: isFocused ? 'blur(0px)' : 'blur(2px)',
                }}
                transition={{ 
                  type: "spring", 
                  damping: 25, 
                  stiffness: 150,
                  mass: 0.8
                }}
                className={`absolute w-[340px] cursor-pointer select-none`}
                style={{ 
                  zIndex: 10 - Math.abs(offset),
                  transformStyle: "preserve-3d"
                }}
              >
                <div 
                  className={`glass-panel p-10 rounded-[56px] h-[620px] flex flex-col border transition-colors duration-500 relative overflow-hidden ${
                    isFocused 
                      ? 'border-indigo-600 dark:border-indigo-500 ring-[16px] ring-indigo-500/5 shadow-[0_40px_100px_-20px_rgba(99,102,241,0.3)]' 
                      : 'border-slate-200/40 dark:border-slate-800 shadow-xl'
                  } ${isCurrent ? 'bg-indigo-50/20 dark:bg-indigo-900/10' : ''}`}
                >
                  {/* Neural Glow Effect for Active Card */}
                  {isFocused && (
                    <motion.div 
                      layoutId="neural-glow"
                      className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-transparent to-purple-500/10 pointer-events-none"
                    />
                  )}

                  {plan.recommended && (
                    <div className="absolute -top-5 left-1/2 -translate-x-1/2 px-6 py-2 bg-indigo-600 text-white rounded-full text-[10px] font-black uppercase tracking-widest shadow-xl z-30">
                      Best Value
                    </div>
                  )}

                  <div className="mb-8 relative z-10">
                    <div className="flex justify-between items-start">
                      <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{plan.id}</h3>
                      {isCurrent && (
                        <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 text-[8px] font-black uppercase rounded-lg">Current Plan</span>
                      )}
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-3 leading-relaxed">{plan.description}</p>
                  </div>

                  <div className="mb-10 flex items-baseline gap-2 relative z-10">
                    <span className="text-6xl font-black text-slate-900 dark:text-white tracking-tighter">{plan.price}</span>
                    <div className="flex flex-col">
                      <span className="text-slate-400 dark:text-slate-500 font-black uppercase text-[10px] tracking-widest">USD</span>
                      <span className="text-slate-400 dark:text-slate-500 font-bold text-xs">{plan.period}</span>
                    </div>
                  </div>

                  <div className="flex-1 space-y-4 mb-10 overflow-y-auto no-scrollbar relative z-10">
                    {plan.features.map((feature, i) => (
                      <div key={i} className="flex items-start gap-4 text-sm font-semibold text-slate-600 dark:text-slate-300">
                        <div className="w-5 h-5 rounded-full bg-indigo-50 dark:bg-indigo-900/40 flex items-center justify-center shrink-0 mt-0.5">
                          <i className="fas fa-check text-[10px] text-indigo-600"></i>
                        </div>
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col gap-3 relative z-10">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isFocused) {
                          if (plan.id === 'Free') {
                             handleSubscribe(plan.id);
                          } else {
                             setPaymentPlan(plan.id);
                             setIsPaymentModalOpen(true);
                          }
                        } else {
                          setFocusedIndex(idx);
                        }
                      }}
                      disabled={isLoading !== null || isCurrent || isRefundPending}
                      className={`w-full py-6 rounded-[32px] font-black uppercase tracking-widest text-[11px] transition-all relative flex items-center justify-center gap-3 ${
                        isCurrent
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-default border border-slate-200 dark:border-slate-700'
                          : isFocused
                            ? 'bg-indigo-600 text-white shadow-2xl shadow-indigo-500/40 hover:bg-indigo-700 active:scale-95'
                            : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 active:scale-95'
                      } ${isRefundPending ? 'opacity-50 grayscale' : ''}`}
                    >
                      {isLoading === plan.id ? (
                        <i className="fas fa-circle-notch fa-spin"></i>
                      ) : isCurrent ? (
                        'Plan Active'
                      ) : isFocused ? (
                        `Choose ${plan.id}`
                      ) : (
                        `View ${plan.id}`
                      )}
                    </button>

                    {isCurrent && plan.id !== 'Free' && isFocused && (
                      <button 
                        onClick={() => !isRefundPending && setIsRefundModalOpen(true)}
                        disabled={isRefundPending}
                        className={`w-full py-4 text-slate-400 hover:text-rose-500 font-black uppercase text-[10px] tracking-widest transition-colors flex items-center justify-center gap-2 ${isRefundPending ? 'opacity-20 cursor-default' : ''}`}
                      >
                        <i className="fas fa-rotate-left text-[8px]"></i>
                        {t('refund.trigger')}
                      </button>
                    )}
                    
                    {isCurrent && isRefundPending && isFocused && (
                      <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800 rounded-2xl text-center">
                        <p className="text-[9px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest flex items-center justify-center gap-2">
                          <i className="fas fa-clock animate-pulse"></i> {t('refund.status_pending_label') || "Refund Pending"}
                        </p>
                        <p className="text-[8px] text-amber-500/80 font-bold uppercase mt-1">Our team is reviewing your request.</p>
                      </div>
                    )}

                    {isCurrent && user.refundStatus === 'REJECTED' && isFocused && (
                      <div className="p-4 bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-800 rounded-2xl text-center">
                        <p className="text-[9px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-widest">
                           {t('refund.status_rejected_label') || "Refund Request Declined"}
                        </p>
                        {user.refundRejectionReason && (
                          <p className="text-[8px] text-rose-500/80 font-bold uppercase mt-1 truncate px-2">{user.refundRejectionReason}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      {/* Refund Modal */}
      <AnimatePresence>
        {isRefundModalOpen && (
          <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 md:p-8">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl" 
              onClick={() => setIsRefundModalOpen(false)} 
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }} 
              animate={{ scale: 1, opacity: 1, y: 0 }} 
              exit={{ scale: 0.95, opacity: 0, y: 20 }} 
              className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-[48px] border border-slate-200 dark:border-slate-800 shadow-2xl relative z-10 overflow-hidden p-8 md:p-12"
            >
              <div className="text-center mb-10">
                 <div className="w-16 h-16 bg-rose-50 dark:bg-rose-900/20 text-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <i className="fas fa-hand-holding-dollar text-2xl"></i>
                 </div>
                 <h3 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">{t('refund.title')}</h3>
                 <p className="text-slate-500 text-sm font-medium mt-3 leading-relaxed">We're sorry to see you go. Please let us know why you're requesting a refund.</p>
              </div>

              <div className="space-y-6">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{t('refund.reason_label')}</label>
                    <select 
                      value={refundReason} 
                      onChange={(e) => setRefundReason(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl p-4 text-slate-900 dark:text-white font-bold outline-none appearance-none"
                    >
                      <option value="not_satisfied">{t('refund.reasons.not_satisfied')}</option>
                      <option value="expensive">{t('refund.reasons.expensive')}</option>
                      <option value="tech_issues">{t('refund.reasons.tech_issues')}</option>
                      <option value="switched">{t('refund.reasons.switched')}</option>
                      <option value="other">{t('refund.reasons.other')}</option>
                    </select>
                 </div>

                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Additional Feedback (Optional)</label>
                    <textarea 
                      value={refundFeedback}
                      onChange={(e) => setRefundFeedback(e.target.value)}
                      placeholder={t('refund.feedback_placeholder')}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl p-4 text-slate-900 dark:text-white font-medium outline-none h-32 resize-none no-scrollbar"
                    />
                 </div>

                 <label className="flex items-start gap-4 p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800 cursor-pointer group">
                    <div className="mt-1">
                      <input 
                        type="checkbox" 
                        checked={refundConfirmed}
                        onChange={(e) => setRefundConfirmed(e.target.checked)}
                        className="hidden"
                      />
                      <div className={`w-5 h-5 rounded-md border-2 transition-all flex items-center justify-center ${refundConfirmed ? 'bg-indigo-600 border-indigo-600' : 'border-slate-300 group-hover:border-indigo-400'}`}>
                        {refundConfirmed && <i className="fas fa-check text-[10px] text-white"></i>}
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 leading-relaxed uppercase tracking-tight">
                       {t('refund.confirm_checkbox')}
                    </span>
                 </label>

                 <div className="flex flex-col sm:flex-row gap-4 pt-4">
                    <button 
                      onClick={() => setIsRefundModalOpen(false)}
                      className="flex-1 py-5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-[28px] font-black uppercase text-[11px] tracking-widest hover:bg-slate-200 transition-all active:scale-95"
                    >
                       {t('common.cancel')}
                    </button>
                    <button 
                      onClick={handleExecuteRefund}
                      disabled={!refundConfirmed || isRefunding}
                      className="flex-2 py-5 bg-rose-600 text-white rounded-[28px] font-black uppercase text-[11px] tracking-widest shadow-xl shadow-rose-500/20 hover:bg-rose-700 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3"
                    >
                       {isRefunding ? <i className="fas fa-atom fa-spin text-sm"></i> : <i className="fas fa-shield-check"></i>}
                       {t('refund.button_confirm_request') || "Request Review"}
                    </button>
                 </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Payment Modal Overlay - Kinetic Alignment with Horizontal Layout */}
      <AnimatePresence>
        {isPaymentModalOpen && paymentPlan && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 md:p-8">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              className="absolute inset-0 bg-slate-950/80 dark:bg-slate-950/90 backdrop-blur-xl" 
              onClick={() => { setIsPaymentModalOpen(false); resetModal(); }} 
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 30 }} 
              animate={{ scale: 1, opacity: 1, y: 0 }} 
              exit={{ scale: 0.9, opacity: 0, y: 30 }} 
              className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-3xl w-full max-w-5xl max-h-[90vh] rounded-[60px] border border-white/60 dark:border-slate-800 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.4)] relative z-10 overflow-hidden flex flex-col"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-transparent pointer-events-none"></div>
              
              <div className="p-8 md:p-10 space-y-8 relative z-10 flex flex-col h-full overflow-y-auto no-scrollbar">
                <div className="text-center shrink-0">
                  <h3 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter leading-none">Upgrade Your Plan</h3>
                  <p className="text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-[0.4em] mt-3">Ready to start {paymentPlan} plan</p>
                </div>

                {/* Left Column: Form Fields */}
                <div className="flex flex-col md:flex-row gap-10">
                  <div className="flex-1 space-y-8 min-w-0">
                    {/* Contact Group */}
                    <div className="space-y-4">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Contact Information</p>
                      <div className="relative group">
                        <i className="fas fa-phone absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                        <input 
                          type="tel" 
                          required
                          disabled={isVoucherApplied}
                          value={paymentForm.phone}
                          onChange={(e) => setPaymentForm({...paymentForm, phone: e.target.value})}
                          placeholder="Phone Number"
                          className="w-full bg-white dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-3xl p-4 pl-14 text-slate-900 dark:text-white font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-700 disabled:opacity-50"
                        />
                      </div>
                    </div>

                    {/* Billing Group */}
                    <div className={`space-y-4 transition-all duration-500 ${isVoucherApplied ? 'opacity-30 pointer-events-none grayscale' : ''}`}>
                      <div className="flex justify-between items-center pr-2">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Payment Method</p>
                        <div className="flex gap-2">
                          {['Visa', 'Mastercard', 'JCB'].map(type => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setPaymentForm(prev => ({ ...prev, cardType: type as any }))}
                              className={`px-3 py-1 rounded-lg text-[8px] font-black uppercase transition-all border ${
                                paymentForm.cardType === type 
                                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' 
                                  : 'bg-white/50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-400 hover:border-indigo-300'
                              }`}
                            >
                              {type}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div className="relative group">
                          <i className="fas fa-signature absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                          <input 
                            type="text" 
                            value={paymentForm.name}
                            onChange={(e) => setPaymentForm({...paymentForm, name: e.target.value})}
                            placeholder="Cardholder Name"
                            className="w-full bg-white dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-3xl p-4 pl-14 text-slate-900 dark:text-white font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-700"
                          />
                        </div>
                        <div className="relative group">
                          <i className="fas fa-credit-card absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                          <input 
                            type="text" 
                            value={paymentForm.card}
                            onChange={handleCardChange}
                            placeholder="0000 0000 0000 0000"
                            className={`w-full bg-white dark:bg-slate-900/50 border rounded-3xl p-4 pl-14 text-slate-900 dark:text-white font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-700 font-mono ${
                              errors.card ? 'border-rose-500 focus:border-rose-500' : 'border-slate-100 dark:border-slate-800 focus:border-indigo-500'
                            }`}
                          />
                          {errors.card && <p className="absolute left-14 -bottom-5 text-[8px] font-black text-rose-500 uppercase tracking-widest animate-in slide-in-from-top-1">{errors.card}</p>}
                        </div>
                        <div className="grid grid-cols-2 gap-4 mt-2">
                          <div className="relative">
                            <input 
                              type="text" 
                              placeholder="MM / YY"
                              value={paymentForm.expiry}
                              onChange={handleExpiryChange}
                              className={`w-full bg-white dark:bg-slate-900/50 border rounded-3xl p-4 text-slate-900 dark:text-white font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all text-center placeholder:text-slate-300 dark:placeholder:text-slate-700 ${
                                errors.expiry ? 'border-rose-500' : 'border-slate-100 dark:border-slate-800'
                              }`}
                            />
                            {errors.expiry && <p className="absolute left-0 -bottom-5 w-full text-center text-[8px] font-black text-rose-500 uppercase tracking-widest">{errors.expiry}</p>}
                          </div>
                          <div className="relative">
                            <input 
                              type="password" 
                              placeholder="CVC"
                              value={paymentForm.cvc}
                              onChange={handleCvcChange}
                              className={`w-full bg-white dark:bg-slate-900/50 border rounded-3xl p-4 text-slate-900 dark:text-white font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all text-center placeholder:text-slate-300 dark:placeholder:text-slate-700 ${
                                errors.cvc ? 'border-rose-500' : 'border-slate-100 dark:border-slate-800'
                              }`}
                            />
                            {errors.cvc && <p className="absolute left-0 -bottom-5 w-full text-center text-[8px] font-black text-rose-500 uppercase tracking-widest">{errors.cvc}</p>}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Redeem Code Section */}
                    <div className="space-y-4 pt-2">
                      <p className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em] ml-1">Redeem Voucher</p>
                      <div className="flex gap-3">
                        <div className="relative flex-1">
                          <i className="fas fa-ticket absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                          <input 
                            type="text" 
                            value={voucherCode}
                            onChange={(e) => { setVoucherCode(e.target.value); setVoucherError(null); }}
                            placeholder="Enter Code"
                            className="w-full bg-white dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-3xl p-4 pl-14 text-slate-900 dark:text-white font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all placeholder:text-slate-300 dark:placeholder:text-slate-700"
                          />
                        </div>
                        <button 
                          onClick={handleApplyVoucher}
                          className="px-8 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-3xl font-black uppercase tracking-widest text-[10px] hover:shadow-xl transition-all active:scale-95"
                        >
                          Apply
                        </button>
                      </div>
                      <AnimatePresence>
                        {voucherError && (
                          <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-rose-500 text-[9px] font-black uppercase tracking-widest ml-1">{voucherError}</motion.p>
                        )}
                        {isVoucherApplied && (
                          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-2 text-emerald-500 text-[9px] font-black uppercase tracking-widest ml-1">
                            <i className="fas fa-check-circle"></i> Code Applied: {paymentPlan} Plan Ready
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Right Column: Summary & Actions */}
                  <div className="w-full md:w-80 space-y-6 flex flex-col shrink-0">
                    <div className="bg-slate-50/50 dark:bg-slate-900/50 rounded-[32px] p-6 space-y-5 border border-slate-100 dark:border-slate-800 flex-1">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Selected Plan</span>
                        <span className="text-slate-900 dark:text-white font-black text-base">{paymentPlan}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Monthly Price</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-black text-base">
                          {isVoucherApplied ? '$0.00' : `$${paymentPlan === 'Premium' ? '29' : '12'}.00`}
                        </span>
                      </div>
                      <div className="flex justify-between items-center pt-4 border-t border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Next Billing Date</span>
                        <span className="text-slate-900 dark:text-white text-xs font-mono font-bold">
                          {new Date(new Date().setDate(new Date().getDate() + 30)).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 mt-auto shrink-0">
                      <button 
                        onClick={handleConfirmPayment}
                        className="w-full py-5 bg-indigo-600 text-white rounded-[28px] font-black uppercase text-[11px] tracking-widest shadow-2xl shadow-indigo-500/20 hover:bg-indigo-700 transition-all active:scale-95"
                      >
                        Confirm & Start Plan
                      </button>
                      <button 
                        onClick={() => { setIsPaymentModalOpen(false); resetModal(); }}
                        className="w-full py-4 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-[28px] font-black uppercase text-[11px] tracking-widest hover:bg-slate-200 dark:hover:bg-slate-700 transition-all active:scale-95"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom Swipe Navigation Indicators */}
      <div className="flex justify-center items-center gap-6">
        {plans.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setFocusedIndex(idx)}
            className="group relative flex items-center justify-center h-10 w-10 focus:outline-none"
          >
            <div className={`absolute inset-0 rounded-full bg-indigo-500/10 scale-0 group-hover:scale-100 transition-transform duration-300 ${focusedIndex === idx ? 'scale-100' : ''}`} />
            <div className={`relative h-2 rounded-full transition-all duration-500 ${
              focusedIndex === idx 
                ? 'w-8 bg-indigo-600 shadow-[0_0_15px_rgba(99,102,241,0.5)]' 
                : 'w-2 bg-slate-300 dark:bg-slate-800 group-hover:bg-slate-400'
            }`} />
          </button>
        ))}
      </div>

      <div className="max-w-xl mx-auto px-4 pb-12">
        <div className="glass-panel p-10 rounded-[48px] border border-slate-200/40 dark:border-slate-800 text-center relative overflow-hidden group hover:shadow-2xl transition-all">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
          <h4 className="text-2xl font-black text-slate-900 dark:text-white mb-3 tracking-tight">Enterprise Plans</h4>
          <p className="text-slate-500 dark:text-slate-400 mb-8 font-medium text-sm">Volume licensing for gyms and large athletic teams.</p>
          <button className="px-8 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] hover:shadow-md transition-all flex items-center justify-center gap-3 mx-auto">
            Contact Sales Support <i className="fas fa-arrow-right"></i>
          </button>
        </div>
      </div>
      
      <p className="text-center text-[10px] font-black text-slate-300 dark:text-slate-700 uppercase tracking-[0.8em] pb-8">
        WEGOGYM PLATFORM // v5.0.0 ACTIVE
      </p>
    </div>
  );
};

export default Subscribe;