import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, MoreHorizontal, Eye, Download, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

const initialPayments = [
  { id: 'PAY-001', shop: 'TechZone Store', amount: 450000, fee: 13500, net: 436500, method: 'Monnify', status: 'Paid', date: '2024-01-20', reference: 'MNF-2024012001', customerEmail: 'john@email.com' },
  { id: 'PAY-002', shop: 'Fashion Hub', amount: 120000, fee: 3600, net: 116400, method: 'Monnify', status: 'Pending', date: '2024-01-20', reference: 'MNF-2024012002', customerEmail: 'sarah@email.com' },
  { id: 'PAY-003', shop: 'Home Essentials', amount: 320000, fee: 9600, net: 310400, method: 'Monnify', status: 'Paid', date: '2024-01-19', reference: 'MNF-2024011901', customerEmail: 'mike@email.com' },
  { id: 'PAY-004', shop: 'Beauty Glow', amount: 280000, fee: 8400, net: 271600, method: 'Monnify', status: 'Paid', date: '2024-01-18', reference: 'MNF-2024011801', customerEmail: 'grace@email.com' },
  { id: 'PAY-005', shop: 'Sports Max', amount: 95000, fee: 2850, net: 92150, method: 'Bank Transfer', status: 'Failed', date: '2024-01-18', reference: 'BNK-2024011801', customerEmail: 'chidi@email.com' },
];

type Payment = typeof initialPayments[0];

export default function AdminPayments() {
  const [payments, setPayments] = useState(initialPayments);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewPayment, setViewPayment] = useState<Payment | null>(null);
  const [statusPayment, setStatusPayment] = useState<Payment | null>(null);
  const [newStatus, setNewStatus] = useState('');

  const filteredPayments = payments.filter(p =>
    p.id.toLowerCase().includes(searchQuery.toLowerCase()) || p.shop.toLowerCase().includes(searchQuery.toLowerCase())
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
      <div>
        <h2 className="text-2xl font-bold">Payments</h2>
        <p className="text-muted-foreground">Track platform payments, fees and Monnify transactions.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">₦{totalPaid.toLocaleString()}</p><p className="text-sm text-muted-foreground">Total Processed</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">₦{totalFees.toLocaleString()}</p><p className="text-sm text-muted-foreground">Platform Fees (3%)</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{payments.filter(p => p.status === 'Paid').length}</p><p className="text-sm text-muted-foreground">Successful</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{payments.filter(p => p.status === 'Pending').length}</p><p className="text-sm text-muted-foreground">Pending</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div><CardTitle>Payment History</CardTitle><CardDescription>All platform transactions via Monnify</CardDescription></div>
            <div className="flex gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
              </div>
              <Button variant="outline"><Download className="h-4 w-4 mr-2" />Export</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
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
              {filteredPayments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="font-medium">{payment.id}</TableCell>
                  <TableCell>{payment.shop}</TableCell>
                  <TableCell>₦{payment.amount.toLocaleString()}</TableCell>
                  <TableCell className="text-muted-foreground">₦{payment.fee.toLocaleString()}</TableCell>
                  <TableCell>₦{payment.net.toLocaleString()}</TableCell>
                  <TableCell><Badge variant="outline">{payment.method}</Badge></TableCell>
                  <TableCell><Badge className={statusColor(payment.status)}>{payment.status}</Badge></TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setViewPayment(payment)}><Eye className="h-4 w-4 mr-2" />View Details</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setStatusPayment(payment); setNewStatus(payment.status); }}><RefreshCw className="h-4 w-4 mr-2" />Update Status</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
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
