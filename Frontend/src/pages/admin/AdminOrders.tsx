import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, MoreHorizontal, Eye, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

const initialOrders = [
  { id: '#ORD-5001', shop: 'TechZone Store', customer: 'John D.', email: 'john@email.com', phone: '+234 801 234 5678', product: 'Wireless Headphones', amount: 45000, method: 'Online', status: 'Completed', date: '2024-01-20', address: '12 Broad St, Victoria Island' },
  { id: '#ORD-5002', shop: 'Fashion Hub', customer: 'Sarah M.', email: 'sarah@email.com', phone: '+234 802 345 6789', product: 'Premium Bag', amount: 32000, method: 'WhatsApp', status: 'Pending', date: '2024-01-20', address: '45 Allen Ave, Ikeja' },
  { id: '#ORD-5003', shop: 'Home Essentials', customer: 'Mike O.', email: 'mike@email.com', phone: '+234 803 456 7890', product: 'Coffee Maker', amount: 55000, method: 'Online', status: 'Completed', date: '2024-01-19', address: '8 Adeola Odeku, VI' },
  { id: '#ORD-5004', shop: 'GadgetWorld', customer: 'Ada N.', email: 'ada@email.com', phone: '+234 804 567 8901', product: 'Power Bank', amount: 15000, method: 'WhatsApp', status: 'Processing', date: '2024-01-19', address: '23 Bode Thomas, Surulere' },
  { id: '#ORD-5005', shop: 'Beauty Glow', customer: 'Grace E.', email: 'grace@email.com', phone: '+234 805 678 9012', product: 'Face Cream Set', amount: 28000, method: 'Online', status: 'Completed', date: '2024-01-18', address: '67 Ogunlana Dr, Surulere' },
  { id: '#ORD-5006', shop: 'Sports Max', customer: 'Chidi O.', email: 'chidi@email.com', phone: '+234 806 789 0123', product: 'Running Shoes', amount: 35000, method: 'WhatsApp', status: 'Cancelled', date: '2024-01-18', address: '90 Awolowo Rd, Ikoyi' },
];

type Order = typeof initialOrders[0];

export default function AdminOrders() {
  const [orders, setOrders] = useState(initialOrders);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewOrder, setViewOrder] = useState<Order | null>(null);
  const [statusOrder, setStatusOrder] = useState<Order | null>(null);
  const [newStatus, setNewStatus] = useState('');

  const filteredOrders = orders.filter(o =>
    o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    o.shop.toLowerCase().includes(searchQuery.toLowerCase()) ||
    o.customer.toLowerCase().includes(searchQuery.toLowerCase())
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
      <div>
        <h2 className="text-2xl font-bold">Orders Management</h2>
        <p className="text-muted-foreground">Track all orders across the platform.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{orders.length}</p><p className="text-sm text-muted-foreground">Total Orders</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{orders.filter(o => o.status === 'Completed').length}</p><p className="text-sm text-muted-foreground">Completed</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">{orders.filter(o => o.status === 'Pending' || o.status === 'Processing').length}</p><p className="text-sm text-muted-foreground">In Progress</p></CardContent></Card>
        <Card><CardContent className="pt-6"><p className="text-2xl font-bold">₦{totalRevenue.toLocaleString()}</p><p className="text-sm text-muted-foreground">Total Revenue</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div><CardTitle>All Orders</CardTitle><CardDescription>View and track platform orders</CardDescription></div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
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
              {filteredOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">{order.id}</TableCell>
                  <TableCell>{order.shop}</TableCell>
                  <TableCell>{order.customer}</TableCell>
                  <TableCell>{order.product}</TableCell>
                  <TableCell>₦{order.amount.toLocaleString()}</TableCell>
                  <TableCell><Badge variant="outline">{order.method}</Badge></TableCell>
                  <TableCell><Badge className={statusColor(order.status)}>{order.status}</Badge></TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setViewOrder(order)}><Eye className="h-4 w-4 mr-2" />View Details</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => { setStatusOrder(order); setNewStatus(order.status); }}><RefreshCw className="h-4 w-4 mr-2" />Update Status</DropdownMenuItem>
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
