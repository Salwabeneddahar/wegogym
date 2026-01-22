import { RevenueSummary, Payment, Refund } from '../types';
import { paymentService } from './paymentService';
import { refundService } from './refundService';

export const revenueService = {
  getRevenueSummary: (): RevenueSummary => {
    const payments = paymentService.getPayments().filter(p => p.status === 'success' || p.status === 'refunded');
    const refunds = refundService.getRefunds().filter(r => r.status === 'approved');
    
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const totalGross = payments.reduce((acc, p) => acc + p.amount, 0);
    const totalRefunded = payments
      .filter(p => p.status === 'refunded')
      .reduce((acc, p) => acc + p.amount, 0);

    const monthlyRevenue = payments
      .filter(p => {
        const d = new Date(p.createdAt);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear && p.status === 'success';
      })
      .reduce((acc, p) => acc + p.amount, 0);

    return {
      totalRevenue: totalGross,
      monthlyRevenue,
      totalRefunds: totalRefunded,
      netIncome: totalGross - totalRefunded
    };
  }
};