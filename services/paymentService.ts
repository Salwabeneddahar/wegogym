import { Payment, PaymentLog, PaymentStatus, FinancialLedgerEntry } from '../types';
import { auditLogService } from './auditLogService';
import { broadcaster } from './broadcasterService';

const STORAGE_KEY = 'wegogym_payments';
const LOGS_KEY = 'wegogym_payment_logs';

export const paymentService = {
  getPayments: (): Payment[] => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  },

  getLogs: (): PaymentLog[] => {
    const stored = localStorage.getItem(LOGS_KEY);
    return stored ? JSON.parse(stored) : [];
  },

  /**
   * Financial Ledger Routing:
   * Writes enriched transaction records to the accounting ledger.
   */
  logToLedger: (entry: FinancialLedgerEntry) => {
    const logs = paymentService.getLogs();
    
    // Wrap the entry in the existing PaymentLog structure for compatibility
    const newLog: PaymentLog = {
      id: entry.ledger_id,
      paymentId: entry.ledger_id,
      userId: entry.user_id,
      action: entry.event_type,
      timestamp: entry.timestamp,
      isLedgerEntry: true,
      ledgerData: entry
    };

    localStorage.setItem(LOGS_KEY, JSON.stringify([newLog, ...logs].slice(0, 2000)));
  },

  createPayment: async (userId: string, amount: number, currency: string = 'USD', method: string = 'card'): Promise<Payment> => {
    const newPayment: Payment = {
      id: `PAY-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
      userId,
      amount,
      currency,
      paymentMethod: method,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    const payments = paymentService.getPayments();
    localStorage.setItem(STORAGE_KEY, JSON.stringify([newPayment, ...payments]));
    
    paymentService.logAction(newPayment.id, userId, 'created');
    return newPayment;
  },

  confirmPayment: async (paymentId: string): Promise<Payment | null> => {
    const payments = paymentService.getPayments();
    const idx = payments.findIndex(p => p.id === paymentId);
    if (idx === -1) return null;

    payments[idx].status = 'success';
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payments));

    paymentService.logAction(paymentId, payments[idx].userId, 'confirmed');
    // Security audit remains, but financial details are now in ledger
    auditLogService.logAction('PROTOCOL_AUTH_CONFIRMED', paymentId, `Identity verified for node: ${payments[idx].userId}`);
    
    // Emit payment processed event
    broadcaster.emit('PAYMENT_PROCESSED', {
      paymentId,
      userId: payments[idx].userId,
      amount: payments[idx].amount,
      currency: payments[idx].currency,
      status: 'success',
      timestamp: new Date().toISOString()
    });
    
    return payments[idx];
  },

  failPayment: async (paymentId: string, error?: string): Promise<void> => {
    const payments = paymentService.getPayments();
    const idx = payments.findIndex(p => p.id === paymentId);
    if (idx === -1) return;

    payments[idx].status = 'failed';
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payments));
    
    paymentService.logAction(paymentId, payments[idx].userId, 'failed', { error });
    
    // Emit payment failure event
    broadcaster.emit('PAYMENT_PROCESSED', {
      paymentId,
      userId: payments[idx].userId,
      amount: payments[idx].amount,
      currency: payments[idx].currency,
      status: 'failed',
      error,
      timestamp: new Date().toISOString()
    });
  },

  updatePaymentStatus: (paymentId: string, status: PaymentStatus) => {
    const payments = paymentService.getPayments();
    const idx = payments.findIndex(p => p.id === paymentId);
    if (idx === -1) return;

    payments[idx].status = status;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payments));
  },

  logAction: (paymentId: string, userId: string, action: string, metadata?: any) => {
    const logs = paymentService.getLogs();
    const newLog: PaymentLog = {
      id: `PLG-${Date.now()}`,
      paymentId,
      userId,
      action,
      timestamp: new Date().toISOString(),
      metadata
    };
    localStorage.setItem(LOGS_KEY, JSON.stringify([newLog, ...logs].slice(0, 1000)));
  }
};