import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Eye, Download, RefreshCw } from 'lucide-react';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { toast } from 'sonner';
import { apiCall } from '@/lib/api';
import { useEffect } from 'react';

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

  const filteredPayments = payments.filter(p =>
    (p.reference || '').toLowerCase().includes(searchQuery.toLowerCase()) || p.vendor_name.toLowerCase().includes(searchQuery.toLowerCase())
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

  const statusColor = (s: string) => s.toLowerCase() === 'paid' ? 'bg-green-500' : s.toLowerCase() === 'pending' ? 'bg-yellow-500' : 'bg-red-500';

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
              <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search payments..." className="pl-9 h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20 text-xs w-full" />
            </div>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>First</Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const page = i + 1;
                return (<Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-9 w-9 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`} onClick={() => setCurrentPage(page)}>{page}</Button>);
              })}
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>Last</Button>
            </div>
          </div>

          {/* Report Link */}
          <div className="flex justify-center py-6 border-b border-border/30">
            <Button variant="link" className="text-primary font-medium uppercase tracking-widest text-[10px] underline decoration-2 underline-offset-8">
              Payment Report
            </Button>
          </div>

          {/* Table */}
          <div className="w-full">
            <table className="w-full table-fixed text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-white">
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-10">#</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[18%]">Payment ID</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[22%]">Shop</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[11%]">Amount</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[10%]">Type</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[12%]">Date</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[9%]">Method</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[9%]">Status</th>
                  <th className="text-center px-3 py-3 text-[11px] font-semibold text-slate-600 w-[9%]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedPayments.map((payment, index) => {
                  const rowNum = (currentPage - 1) * itemsPerPage + index + 1;
                  return (
                    <tr key={payment.id} className="border-b border-border/30 hover:bg-slate-50/60 transition-colors">
                      <td className="px-3 py-2.5 text-xs text-slate-500 font-medium border-r border-border/20">{rowNum}</td>
                      <td className="px-3 py-2.5 text-xs font-medium text-primary border-r border-border/20 overflow-hidden"><span className="block truncate">{payment.reference}</span></td>
                      <td className="px-3 py-2.5 text-xs text-slate-600 border-r border-border/20 overflow-hidden"><span className="block truncate">{payment.user_name}</span></td>
                      <td className="px-3 py-2.5 text-xs text-slate-700 border-r border-border/20 whitespace-nowrap">₦{parseFloat(String(payment.amount)).toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-[10px] text-slate-500 font-medium uppercase border-r border-border/20 overflow-hidden"><span className="block truncate">{payment.payment_type}</span></td>
                      <td className="px-3 py-2.5 text-xs text-slate-600 italic border-r border-border/20 whitespace-nowrap overflow-hidden"><span className="block truncate">{new Date(payment.created_at).toLocaleDateString()}</span></td>
                      <td className="px-3 py-2.5 border-r border-border/20"><Badge variant="outline" className="text-[9px]">{payment.provider}</Badge></td>
                      <td className="px-3 py-2.5 border-r border-border/20"><Badge className={`text-[9px] ${statusColor(payment.status)}`}>{payment.status}</Badge></td>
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
                  <tr><td colSpan={9} className="text-center py-16">
                    <span className="text-sm text-muted-foreground italic">No payments found.</span>
                  </td></tr>
                )}
              </tbody>
              <tfoot>
                <tr className="border-t border-border/50 bg-slate-50/50">
                  <td className="px-4 py-3 text-[10px] font-semibold text-primary uppercase italic" colSpan={1}>Total</td>
                  <td colSpan={2}></td>
                  <td className="px-4 py-3 text-sm font-medium text-primary">₦{payments.reduce((sum, p) => sum + parseFloat(String(p.amount)), 0).toLocaleString()}</td>
                  <td colSpan={5}></td>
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
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === totalPages}>Last</Button>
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
              <div><p className="text-muted-foreground font-medium uppercase text-[10px]">Reference</p><p className="font-medium italic">{viewPayment.reference}</p></div>
              <div><p className="text-muted-foreground font-medium uppercase text-[10px]">Type</p><p className="font-medium uppercase">{viewPayment.payment_type}</p></div>
              <div><p className="text-muted-foreground font-medium uppercase text-[10px]">User</p><p className="font-medium">{viewPayment.user_name}</p></div>
              <div><p className="text-muted-foreground font-medium uppercase text-[10px]">Amount</p><p className="font-medium">₦{parseFloat(viewPayment.amount as string).toLocaleString()}</p></div>
              <div><p className="text-muted-foreground font-medium uppercase text-[10px]">Method</p><Badge variant="outline">{viewPayment.provider}</Badge></div>
              <div><p className="text-muted-foreground font-medium uppercase text-[10px]">Status</p><Badge className={statusColor(viewPayment.status)}>{viewPayment.status}</Badge></div>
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
            <p className="text-sm text-muted-foreground">Payment: {statusPayment?.id}</p>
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
