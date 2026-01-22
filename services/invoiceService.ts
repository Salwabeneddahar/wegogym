import { Invoice, Payment } from '../types';

const STORAGE_KEY = 'wegogym_invoices';

export const invoiceService = {
  getInvoices: (): Invoice[] => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  },

  generateInvoice: async (payment: Payment): Promise<Invoice> => {
    const taxRate = 0.05; // 5% simulation
    const tax = payment.amount * taxRate;
    
    const newInvoice: Invoice = {
      id: `INV-${payment.id.split('-').pop()}`,
      paymentId: payment.id,
      userId: payment.userId,
      amount: payment.amount,
      tax: parseFloat(tax.toFixed(2)),
      total: payment.amount + tax,
      issuedAt: new Date().toISOString(),
      status: 'paid'
    };

    const invoices = invoiceService.getInvoices();
    localStorage.setItem(STORAGE_KEY, JSON.stringify([newInvoice, ...invoices]));
    return newInvoice;
  },

  updateInvoiceStatus: (paymentId: string, status: Invoice['status']) => {
    const invoices = invoiceService.getInvoices();
    const idx = invoices.findIndex(i => i.paymentId === paymentId);
    if (idx !== -1) {
      invoices[idx].status = status;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(invoices));
    }
  }
};