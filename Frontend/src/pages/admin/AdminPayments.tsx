import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Eye, Download, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { apiCall } from '@/lib/api';

interface Payment {
  id: string | number;
  reference: string;
  user_name: string;
  vendor_name: string;
  amount: string | number;
  status: string;
  created_at: string;
  payment_type?: string;
  provider?: string;
  plan_name?: string;
}

export default function AdminPayments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'orders' | 'subscriptions'>('orders');
  const [viewPayment, setViewPayment] = useState<Payment | null>(null);
  const [statusPayment, setStatusPayment] = useState<Payment | null>(null);
  const [newStatus, setNewStatus] = useState('');

  const fetchPayments = async () => {
    try {
      const data = await apiCall('/payments/admin/list/', 'GET');
      setPayments(data);
    } catch (err) {
      toast.error('Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Split into independent lists
  const orderPayments = payments.filter(p => p.payment_type === 'order');
  const subscriptionPayments = payments.filter(p => p.payment_type === 'subscription');

  // Filter based on active tab
  const activePayments = activeTab === 'orders' ? orderPayments : subscriptionPayments;

  const filteredPayments = activePayments.filter(p =>
    (p.reference || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
    (p.vendor_name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredPayments.length / itemsPerPage);
  const paginatedPayments = filteredPayments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalCollected = filteredPayments.reduce((sum, p) => sum + parseFloat(String(p.amount)), 0);

  const handleStatusUpdate = async () => {
    if (!statusPayment || newStatus !== 'Paid') return;
    try {
      await apiCall(`/payments/admin/verify/${statusPayment.reference}/`, 'POST');
      toast.success('Payment verified and service activated!');
      fetchPayments();
      setStatusPayment(null);
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const statusColor = (s: string) => {
    const statusLower = (s || '').toLowerCase();
    if (statusLower === 'paid') return 'bg-green-500 hover:bg-green-600';
    if (statusLower === 'pending') return 'bg-yellow-500 hover:bg-yellow-600';
    return 'bg-red-500 hover:bg-red-600';
  };

  return (
    <div className="space-y-6">
      <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-border/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
          <div>
            <CardTitle className="text-lg font-medium text-primary tracking-tight">Platform Payments</CardTitle>
            <CardDescription className="mt-1 text-xs">Subscription and service payment records.</CardDescription>
          </div>
          <Button variant="outline" size="sm" className="h-9 px-4 font-semibold rounded-sm"><Download className="h-4 w-4 mr-2" />Export</Button>
        </CardHeader>

        <CardContent className="p-0">
          {/* Top Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 border-b border-slate-100">
            <div className="relative max-w-xs flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input 
                value={searchQuery} 
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }} 
                placeholder={activeTab === 'orders' ? 'Search orders...' : 'Search subscriptions...'} 
                className="pl-9 h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20 text-xs w-full" 
              />
            </div>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>First</Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const page = i + 1;
                return (<Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-9 w-9 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`} onClick={() => setCurrentPage(page)}>{page}</Button>);
              })}
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}>Last</Button>
            </div>
          </div>

          {/* Payment Report Tab Selectors */}
          <div className="flex justify-center border-b border-border/30 pt-6">
            <div className="flex gap-8">
              <button 
                type="button"
                className={`pb-4 text-xs font-black uppercase tracking-widest transition-all ${
                  activeTab === 'orders' 
                    ? 'border-b-2 border-primary text-primary' 
                    : 'text-slate-400 hover:text-slate-700'
                }`}
                onClick={() => { setActiveTab('orders'); setCurrentPage(1); }}
              >
                Order Payments
              </button>
              <button 
                type="button"
                className={`pb-4 text-xs font-black uppercase tracking-widest transition-all ${
                  activeTab === 'subscriptions' 
                    ? 'border-b-2 border-primary text-primary' 
                    : 'text-slate-400 hover:text-slate-700'
                }`}
                onClick={() => { setActiveTab('subscriptions'); setCurrentPage(1); }}
              >
                Subscription Payments
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="w-full overflow-x-auto">
            <table className="w-full table-fixed min-w-[700px] text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-white">
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-12">#</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[20%]">Payment ID</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[25%]">Shop</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[15%]">Amount</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[15%]">Date</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[12%]">Method</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[12%]">Status</th>
                  <th className="text-center px-3 py-3 text-[11px] font-semibold text-slate-600 w-[10%]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedPayments.map((payment, index) => {
                  const rowNum = (currentPage - 1) * itemsPerPage + index + 1;
                  return (
                    <tr key={payment.id} className="border-b border-border/30 hover:bg-slate-50/60 transition-colors">
                      <td className="px-3 py-2.5 text-xs text-slate-500 font-medium border-r border-border/20">{rowNum}</td>
                      <td className="px-3 py-2.5 text-xs font-semibold text-primary border-r border-border/20 overflow-hidden"><span className="block truncate">{payment.reference}</span></td>
                      <td className="px-3 py-2.5 text-xs text-slate-700 font-medium border-r border-border/20 overflow-hidden"><span className="block truncate">{payment.vendor_name || 'N/A'}</span></td>
                      <td className="px-3 py-2.5 text-xs text-slate-700 border-r border-border/20 whitespace-nowrap">₦{parseFloat(String(payment.amount)).toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-xs text-slate-600 italic border-r border-border/20 whitespace-nowrap overflow-hidden"><span className="block truncate">{new Date(payment.created_at).toLocaleDateString()}</span></td>
                      <td className="px-3 py-2.5 border-r border-border/20"><Badge variant="outline" className="text-[9px] uppercase tracking-wide">{payment.provider}</Badge></td>
                      <td className="px-3 py-2.5 border-r border-border/20"><Badge className={`text-[9px] font-bold text-white shadow-sm uppercase ${statusColor(payment.status)}`}>{payment.status}</Badge></td>
                      <td className="px-3 py-2.5 text-center">
                        <div className="flex items-center justify-center gap-0.5">
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-primary" onClick={() => setViewPayment(payment)}><Eye className="h-3.5 w-3.5" /></Button>
                          {payment.status.toLowerCase() !== 'paid' && (
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-amber-500" onClick={() => { setStatusPayment(payment); setNewStatus('Paid'); }}><RefreshCw className="h-3.5 w-3.5" /></Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {paginatedPayments.length === 0 && (
                  <tr><td colSpan={8} className="text-center py-16">
                    <span className="text-sm text-slate-400 font-medium italic">No payments found.</span>
                  </td></tr>
                )}
              </tbody>
              <tfoot>
                <tr className="border-t border-border/50 bg-slate-50/50">
                  <td className="px-3 py-3 text-[10px] font-black text-primary uppercase italic" colSpan={1}>Total</td>
                  <td colSpan={2}></td>
                  <td className="px-3 py-3 text-sm font-bold text-primary">₦{totalCollected.toLocaleString()}</td>
                  <td colSpan={4}></td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Bottom Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 border-t border-slate-100 bg-white">
            <div className="hidden sm:block">
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Showing {paginatedPayments.length} of {filteredPayments.length} payments</p>
            </div>
            <div className="flex items-center gap-1 ml-auto">
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === 1}>First</Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const page = i + 1;
                return (<Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-9 w-9 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`} onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{page}</Button>);
              })}
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === totalPages || totalPages === 0}>Last</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* View Details */}
      <Dialog open={!!viewPayment} onOpenChange={() => setViewPayment(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Payment Details</DialogTitle></DialogHeader>
          {viewPayment && (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-muted-foreground font-medium uppercase text-[10px]">Reference</p><p className="font-semibold text-primary">{viewPayment.reference}</p></div>
              <div><p className="text-muted-foreground font-medium uppercase text-[10px]">Type</p><p className="font-medium uppercase">{viewPayment.payment_type}</p></div>
              <div><p className="text-muted-foreground font-medium uppercase text-[10px]">Shop (Vendor)</p><p className="font-medium">{viewPayment.vendor_name || 'N/A'}</p></div>
              <div><p className="text-muted-foreground font-medium uppercase text-[10px]">Amount</p><p className="font-medium text-slate-800">₦{parseFloat(viewPayment.amount as string).toLocaleString()}</p></div>
              <div><p className="text-muted-foreground font-medium uppercase text-[10px]">Method</p><Badge variant="outline" className="uppercase">{viewPayment.provider}</Badge></div>
              <div><p className="text-muted-foreground font-medium uppercase text-[10px]">Status</p><Badge className={`text-white uppercase ${statusColor(viewPayment.status)}`}>{viewPayment.status}</Badge></div>
              <div><p className="text-muted-foreground font-medium uppercase text-[10px]">Date</p><p className="font-medium">{new Date(viewPayment.created_at).toLocaleString()}</p></div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Update Status */}
      <Dialog open={!!statusPayment} onOpenChange={() => setStatusPayment(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Update Payment Status</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Payment Reference: {statusPayment?.reference}</p>
            <Select value={newStatus} onValueChange={setNewStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Paid">Paid</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Failed">Failed</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setStatusPayment(null)}>Cancel</Button>
              <Button onClick={handleStatusUpdate}>Update</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
