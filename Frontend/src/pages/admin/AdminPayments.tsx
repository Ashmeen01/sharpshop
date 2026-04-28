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

  const totalCollected = filteredPayments.reduce((sum, p) => sum + parseFloat(p.amount), 0);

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
      {/* Header Removed */}

      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full sm:w-64 flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" placeholder="Search payments..." />
        </div>
        <Button variant="outline"><Download className="h-4 w-4 mr-2" />Export</Button>
      </div>
      {/* Stats Cards Removed */}

      <Card>
        <CardHeader className="hidden">
        </CardHeader>
        <CardContent>
          <div className="flex justify-center mb-4">
            <Button variant="link" className="text-primary font-normal uppercase tracking-widest text-xs underline decoration-2 underline-offset-4">
              Payment Report
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Payment ID</TableHead>
                <TableHead>Shop</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Fee (3%)</TableHead>
                <TableHead>Net</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedPayments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="text-primary font-bold">{payment.reference}</TableCell>
                  <TableCell>{payment.user_name}</TableCell>
                  <TableCell>₦{parseFloat(payment.amount as string).toLocaleString()}</TableCell>
                  <TableCell className="text-muted-foreground uppercase text-[10px] font-bold">{payment.payment_type}</TableCell>
                  <TableCell className="italic text-xs">{new Date(payment.created_at).toLocaleDateString()}</TableCell>
                  <TableCell><Badge variant="outline">{payment.provider}</Badge></TableCell>
                  <TableCell><Badge className={statusColor(payment.status)}>{payment.status}</Badge></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => setViewPayment(payment)}><Eye className="h-4 w-4" /></Button>
                      {payment.status.toLowerCase() !== 'paid' && (
                        <Button variant="ghost" size="icon" onClick={() => { setStatusPayment(payment); setNewStatus('Paid'); }}><RefreshCw className="h-4 w-4" /></Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow className="bg-muted/50">
                <TableCell className="text-primary uppercase font-black italic">Platform Totals</TableCell>
                <TableCell colSpan={1} />
                <TableCell className="text-primary text-lg font-black">₦{payments.reduce((sum, p) => sum + parseFloat(p.amount as string), 0).toLocaleString()}</TableCell>
                <TableCell colSpan={5} />
              </TableRow>
            </TableFooter>
          </Table>

          {totalPages > 1 && (
            <div className="mt-4">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                  </PaginationItem>
                  {[...Array(totalPages)].map((_, i) => (
                    <PaginationItem key={i}>
                      <PaginationLink 
                        onClick={() => setCurrentPage(i + 1)}
                        isActive={currentPage === i + 1}
                        className="cursor-pointer"
                      >
                        {i + 1}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Details */}
      <Dialog open={!!viewPayment} onOpenChange={() => setViewPayment(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Payment Details</DialogTitle></DialogHeader>
          {viewPayment && (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><p className="text-muted-foreground font-bold uppercase text-[10px]">Reference</p><p className="font-black italic">{viewPayment.reference}</p></div>
              <div><p className="text-muted-foreground font-bold uppercase text-[10px]">Type</p><p className="font-medium uppercase">{viewPayment.payment_type}</p></div>
              <div><p className="text-muted-foreground font-bold uppercase text-[10px]">User</p><p className="font-medium">{viewPayment.user_name}</p></div>
              <div><p className="text-muted-foreground font-bold uppercase text-[10px]">Amount</p><p className="font-black">₦{parseFloat(viewPayment.amount as string).toLocaleString()}</p></div>
              <div><p className="text-muted-foreground font-bold uppercase text-[10px]">Method</p><Badge variant="outline">{viewPayment.provider}</Badge></div>
              <div><p className="text-muted-foreground font-bold uppercase text-[10px]">Status</p><Badge className={statusColor(viewPayment.status)}>{viewPayment.status}</Badge></div>
              <div><p className="text-muted-foreground font-bold uppercase text-[10px]">Date</p><p className="font-medium">{new Date(viewPayment.created_at).toLocaleString()}</p></div>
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
