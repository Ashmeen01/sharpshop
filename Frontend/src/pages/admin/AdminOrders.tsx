import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Eye, RefreshCw } from 'lucide-react';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { toast } from 'sonner';

const initialOrders = [
  { id: '#ORD-5001', shop: 'TechZone Store', customer: 'John D.', email: 'john@email.com', phone: '+234 801 234 5678', product: 'Wireless Headphones', amount: 45000, method: 'Online', status: 'Completed', date: '2024-01-20', address: '12 Broad St, Victoria Island' },
  { id: '#ORD-5002', shop: 'Fashion Hub', customer: 'Sarah M.', email: 'sarah@email.com', phone: '+234 802 345 6789', product: 'Premium Bag', amount: 32000, method: 'WhatsApp', status: 'Pending', date: '2024-01-20', address: '45 Allen Ave, Ikeja' },
  { id: '#ORD-5003', shop: 'Home Essentials', customer: 'Mike O.', email: 'mike@email.com', phone: '+234 803 456 7890', product: 'Coffee Maker', amount: 55000, method: 'Online', status: 'Completed', date: '2024-01-19', address: '8 Adeola Odeku, VI' },
  { id: '#ORD-5004', shop: 'GadgetWorld', customer: 'Ada N.', email: 'ada@email.com', phone: '+234 804 567 8901', product: 'Power Bank', amount: 15000, method: 'WhatsApp', status: 'Processing', date: '2024-01-19', address: '23 Bode Thomas, Surulere' },
  { id: '#ORD-5005', shop: 'Beauty Glow', customer: 'Grace E.', email: 'grace@email.com', phone: '+234 805 678 9012', product: 'Face Cream Set', amount: 28000, method: 'Online', status: 'Completed', date: '2024-01-18', address: '67 Ogunlana Dr, Surulere' },
  { id: '#ORD-5006', shop: 'Sports Max', customer: 'Chidi O.', email: 'chidi@email.com', phone: '+234 806 789 0123', product: 'Running Shoes', amount: 35000, method: 'WhatsApp', status: 'Cancelled', date: '2024-01-18', address: '90 Awolowo Rd, Ikoyi' },
  { id: '#ORD-5007', shop: 'TechZone Store', customer: 'Bayo A.', email: 'bayo@email.com', phone: '+234 807 789 0123', product: 'Mouse RGB', amount: 12000, method: 'Online', status: 'Completed', date: '2024-01-17', address: '55 Isaac John, Ikeja' },
  { id: '#ORD-5008', shop: 'Fashion Hub', customer: 'Titi S.', email: 'titi@email.com', phone: '+234 808 789 0123', product: 'Silk Scarf', amount: 5000, method: 'WhatsApp', status: 'Pending', date: '2024-01-17', address: '12 Toyin St, Ikeja' },
  { id: '#ORD-5009', shop: 'GadgetWorld', customer: 'Uche K.', email: 'uche@email.com', phone: '+234 809 789 0123', product: 'USB Cable', amount: 2500, method: 'Online', status: 'Completed', date: '2024-01-16', address: '88 Lekki Phase 1' },
  { id: '#ORD-5010', shop: 'Beauty Glow', customer: 'Nneka L.', email: 'nneka@email.com', phone: '+234 810 789 0123', product: 'Lipstick', amount: 4500, method: 'WhatsApp', status: 'Processing', date: '2024-01-16', address: '34 Admiralty Way, Lekki' },
  { id: '#ORD-5011', shop: 'Sports Max', customer: 'Yemi O.', email: 'yemi@email.com', phone: '+234 811 789 0123', product: 'Yoga Mat', amount: 10000, method: 'Online', status: 'Completed', date: '2024-01-15', address: '15 Fola Agoro, Somolu' },
  { id: '#ORD-5012', shop: 'TechZone Store', customer: 'Segun M.', email: 'segun@email.com', phone: '+234 812 789 0123', product: 'Laptop Stand', amount: 15000, method: 'WhatsApp', status: 'Pending', date: '2024-01-15', address: '22 Akoka Rd, Yaba' },
  { id: '#ORD-5013', shop: 'Fashion Hub', customer: 'Kemi B.', email: 'kemi@email.com', phone: '+234 813 789 0123', product: 'Heels', amount: 25000, method: 'Online', status: 'Completed', date: '2024-01-14', address: '77 Herb Macaulay, Yaba' },
  { id: '#ORD-5014', shop: 'GadgetWorld', customer: 'Ibrahim W.', email: 'ibrahim@email.com', phone: '+234 814 789 0123', product: 'Phone Case', amount: 3500, method: 'WhatsApp', status: 'Cancelled', date: '2024-01-14', address: '10 Sabo, Yaba' },
  { id: '#ORD-5015', shop: 'Beauty Glow', customer: 'Chioma J.', email: 'chioma@email.com', phone: '+234 815 789 0123', product: 'Shampoo', amount: 6000, method: 'Online', status: 'Completed', date: '2024-01-13', address: '50 Ojuelegba Rd, Surulere' },
  { id: '#ORD-5016', shop: 'Sports Max', customer: 'Bose F.', email: 'bose@email.com', phone: '+234 816 789 0123', product: 'Dumbbells', amount: 20000, method: 'WhatsApp', status: 'Pending', date: '2024-01-13', address: '12 Lawanson, Surulere' },
];

type Order = typeof initialOrders[0];

export default function AdminOrders() {
  const [orders, setOrders] = useState(initialOrders);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewOrder, setViewOrder] = useState<Order | null>(null);
  const [statusOrder, setStatusOrder] = useState<Order | null>(null);
  const [newStatus, setNewStatus] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const filteredOrders = orders.filter(o =>
    o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    o.shop.toLowerCase().includes(searchQuery.toLowerCase()) ||
    o.customer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalRevenue = orders.filter(o => o.status === 'Completed').reduce((sum, o) => sum + o.amount, 0);

  const handleStatusUpdate = () => {
    if (!statusOrder || !newStatus) return;
    setOrders(prev => prev.map(o => o.id === statusOrder.id ? { ...o, status: newStatus } : o));
    setStatusOrder(null);
    setNewStatus('');
    toast.success('Order status updated');
  };

  const statusColor = (s: string) => s === 'Completed' ? 'bg-green-500' : s === 'Pending' ? 'bg-yellow-500' : s === 'Processing' ? 'bg-blue-500' : 'bg-red-500';

  return (
    <div className="space-y-6">
      {/* Header Removed */}

      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" placeholder="Search orders..." />
        </div>
      </div>
      {/* Stats Cards Removed */}

      <Card>
        <CardHeader className="hidden">
        </CardHeader>
        <CardContent>
          <div className="flex justify-center mb-4">
            <Button variant="link" className="text-primary font-normal uppercase tracking-widest text-xs underline decoration-2 underline-offset-4">
              Order Report
            </Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Shop</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="text-primary">{order.id}</TableCell>
                  <TableCell>{order.shop}</TableCell>
                  <TableCell>{order.customer}</TableCell>
                  <TableCell>{order.product}</TableCell>
                  <TableCell>₦{order.amount.toLocaleString()}</TableCell>
                  <TableCell><Badge variant="outline">{order.method}</Badge></TableCell>
                  <TableCell><Badge className={statusColor(order.status)}>{order.status}</Badge></TableCell>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => setViewOrder(order)}><Eye className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => { setStatusOrder(order); setNewStatus(order.status); }}><RefreshCw className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow className="bg-muted/50">
                <TableCell className="text-primary uppercase">Summary</TableCell>
                <TableCell colSpan={3} className="text-right uppercase">Total Volume</TableCell>
                <TableCell className="text-primary text-lg">₦{orders.reduce((sum, o) => sum + o.amount, 0).toLocaleString()}</TableCell>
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
      <Dialog open={!!viewOrder} onOpenChange={() => setViewOrder(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Order Details</DialogTitle></DialogHeader>
          {viewOrder && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><p className="text-muted-foreground">Order ID</p><p className="font-medium">{viewOrder.id}</p></div>
                <div><p className="text-muted-foreground">Date</p><p className="font-medium">{viewOrder.date}</p></div>
                <div><p className="text-muted-foreground">Customer</p><p className="font-medium">{viewOrder.customer}</p></div>
                <div><p className="text-muted-foreground">Email</p><p className="font-medium">{viewOrder.email}</p></div>
                <div><p className="text-muted-foreground">Phone</p><p className="font-medium">{viewOrder.phone}</p></div>
                <div><p className="text-muted-foreground">Shop</p><p className="font-medium">{viewOrder.shop}</p></div>
                <div><p className="text-muted-foreground">Product</p><p className="font-medium">{viewOrder.product}</p></div>
                <div><p className="text-muted-foreground">Amount</p><p className="font-medium">₦{viewOrder.amount.toLocaleString()}</p></div>
                <div><p className="text-muted-foreground">Payment</p><Badge variant="outline">{viewOrder.method}</Badge></div>
                <div><p className="text-muted-foreground">Status</p><Badge className={statusColor(viewOrder.status)}>{viewOrder.status}</Badge></div>
              </div>
              <div><p className="text-muted-foreground">Delivery Address</p><p className="font-medium">{viewOrder.address}</p></div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Update Status */}
      <Dialog open={!!statusOrder} onOpenChange={() => setStatusOrder(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Update Order Status</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Order: {statusOrder?.id}</p>
            <Select value={newStatus} onValueChange={setNewStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Processing">Processing</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
                <SelectItem value="Cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setStatusOrder(null)}>Cancel</Button>
              <Button onClick={handleStatusUpdate}>Update</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
