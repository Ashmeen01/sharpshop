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

const initialPayments = [
  { id: 'PAY-001', shop: 'TechZone Store', amount: 450000, fee: 13500, net: 436500, method: 'Monnify', status: 'Paid', date: '2024-01-20', reference: 'MNF-2024012001', customerEmail: 'john@email.com' },
  { id: 'PAY-002', shop: 'Fashion Hub', amount: 120000, fee: 3600, net: 116400, method: 'Monnify', status: 'Pending', date: '2024-01-20', reference: 'MNF-2024012002', customerEmail: 'sarah@email.com' },
  { id: 'PAY-003', shop: 'Home Essentials', amount: 320000, fee: 9600, net: 310400, method: 'Monnify', status: 'Paid', date: '2024-01-19', reference: 'MNF-2024011901', customerEmail: 'mike@email.com' },
  { id: 'PAY-004', shop: 'Beauty Glow', amount: 280000, fee: 8400, net: 271600, method: 'Monnify', status: 'Paid', date: '2024-01-18', reference: 'MNF-2024011801', customerEmail: 'grace@email.com' },
  { id: 'PAY-005', shop: 'Sports Max', amount: 95000, fee: 2850, net: 92150, method: 'Bank Transfer', status: 'Failed', date: '2024-01-18', reference: 'BNK-2024011801', customerEmail: 'chidi@email.com' },
  { id: 'PAY-006', shop: 'Gadget Kings', amount: 150000, fee: 4500, net: 145500, method: 'Monnify', status: 'Paid', date: '2024-01-17', reference: 'MNF-2024011701', customerEmail: 'bayo@email.com' },
  { id: 'PAY-007', shop: 'Pet Paradise', amount: 50000, fee: 1500, net: 48500, method: 'Monnify', status: 'Pending', date: '2024-01-17', reference: 'MNF-2024011702', customerEmail: 'amaka@email.com' },
  { id: 'PAY-008', shop: 'Organic Eats', amount: 220000, fee: 6600, net: 213400, method: 'Monnify', status: 'Paid', date: '2024-01-16', reference: 'MNF-2024011601', customerEmail: 'tunde@email.com' },
  { id: 'PAY-009', shop: 'Auto Spark', amount: 85000, fee: 2550, net: 82450, method: 'Bank Transfer', status: 'Paid', date: '2024-01-15', reference: 'BNK-2024011501', customerEmail: 'ike@email.com' },
  { id: 'PAY-010', shop: 'Book Nook', amount: 45000, fee: 1350, net: 43650, method: 'Monnify', status: 'Paid', date: '2024-01-15', reference: 'MNF-2024011502', customerEmail: 'sade@email.com' },
  { id: 'PAY-011', shop: 'TechZone Store', amount: 300000, fee: 9000, net: 291000, method: 'Monnify', status: 'Paid', date: '2024-01-14', reference: 'MNF-2024011401', customerEmail: 'john@email.com' },
  { id: 'PAY-012', shop: 'Fashion Hub', amount: 75000, fee: 2250, net: 72750, method: 'Monnify', status: 'Failed', date: '2024-01-14', reference: 'MNF-2024011402', customerEmail: 'sarah@email.com' },
];

type Payment = typeof initialPayments[0];

export default function AdminPayments() {
  const [payments, setPayments] = useState(initialPayments);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewPayment, setViewPayment] = useState<Payment | null>(null);
  const [statusPayment, setStatusPayment] = useState<Payment | null>(null);
  const [newStatus, setNewStatus] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const filteredPayments = payments.filter(p =>
    p.id.toLowerCase().includes(searchQuery.toLowerCase()) || p.shop.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredPayments.length / itemsPerPage);
  const paginatedPayments = filteredPayments.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPaid = payments.filter(p => p.status === 'Paid').reduce((sum, p) => sum + p.amount, 0);
  const totalFees = payments.filter(p => p.status === 'Paid').reduce((sum, p) => sum + p.fee, 0);

  const handleStatusUpdate = () => {
    if (!statusPayment || !newStatus) return;
    setPayments(prev => prev.map(p => p.id === statusPayment.id ? { ...p, status: newStatus } : p));
    setStatusPayment(null);
    setNewStatus('');
    toast.success('Payment status updated');
  };

  const statusColor = (s: string) => s === 'Paid' ? 'bg-green-500' : s === 'Pending' ? 'bg-yellow-500' : 'bg-red-500';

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
                  <TableCell className="text-primary">{payment.id}</TableCell>
                  <TableCell>{payment.shop}</TableCell>
                  <TableCell>₦{payment.amount.toLocaleString()}</TableCell>
                  <TableCell className="text-muted-foreground">₦{payment.fee.toLocaleString()}</TableCell>
                  <TableCell>₦{payment.net.toLocaleString()}</TableCell>
                  <TableCell><Badge variant="outline">{payment.method}</Badge></TableCell>
                  <TableCell><Badge className={statusColor(payment.status)}>{payment.status}</Badge></TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => setViewPayment(payment)}><Eye className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => { setStatusPayment(payment); setNewStatus(payment.status); }}><RefreshCw className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow className="bg-muted/50">
                <TableCell className="text-primary uppercase">Platform Totals</TableCell>
                <TableCell colSpan={1} />
                <TableCell className="text-primary">₦{payments.reduce((sum, p) => sum + p.amount, 0).toLocaleString()}</TableCell>
                <TableCell className="text-destructive">₦{payments.reduce((sum, p) => sum + p.fee, 0).toLocaleString()}</TableCell>
                <TableCell className="text-primary text-lg">₦{payments.reduce((sum, p) => sum + p.net, 0).toLocaleString()}</TableCell>
                <TableCell colSpan={3} />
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
              <div><p className="text-muted-foreground">Payment ID</p><p className="font-medium">{viewPayment.id}</p></div>
              <div><p className="text-muted-foreground">Reference</p><p className="font-medium">{viewPayment.reference}</p></div>
              <div><p className="text-muted-foreground">Shop</p><p className="font-medium">{viewPayment.shop}</p></div>
              <div><p className="text-muted-foreground">Customer</p><p className="font-medium">{viewPayment.customerEmail}</p></div>
              <div><p className="text-muted-foreground">Amount</p><p className="font-medium">₦{viewPayment.amount.toLocaleString()}</p></div>
              <div><p className="text-muted-foreground">Fee (3%)</p><p className="font-medium">₦{viewPayment.fee.toLocaleString()}</p></div>
              <div><p className="text-muted-foreground">Net Amount</p><p className="font-medium">₦{viewPayment.net.toLocaleString()}</p></div>
              <div><p className="text-muted-foreground">Method</p><Badge variant="outline">{viewPayment.method}</Badge></div>
              <div><p className="text-muted-foreground">Status</p><Badge className={statusColor(viewPayment.status)}>{viewPayment.status}</Badge></div>
              <div><p className="text-muted-foreground">Date</p><p className="font-medium">{viewPayment.date}</p></div>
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
