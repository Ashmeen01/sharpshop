import { useState, useEffect } from 'react';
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
import { apiCall } from '@/lib/api';

interface OrderItem {
  product_name: string;
  quantity: number;
  price: string;
  size?: string;
  color?: string;
}

interface Order {
  id: number;
  customer_name: string;
  customer: string;
  shop: string;
  product: string;
  amount: number;
  total_amount: string;
  method: string;
  status: string;
  created_at: string;
  email: string;
  phone: string;
  address: string;
  items: OrderItem[];
}

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewOrder, setViewOrder] = useState<Order | null>(null);
  const [statusOrder, setStatusOrder] = useState<Order | null>(null);
  const [newStatus, setNewStatus] = useState('');

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const data = await apiCall('/orders/vendor/', 'GET'); // Staff sees all here
        setOrders(data);
      } catch (error) {
        toast.error('Failed to load orders');
      }
    };
    fetchOrders();
  }, []);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const filteredOrders = (Array.isArray(orders) ? orders : []).filter(o =>
    o.id?.toString().includes(searchQuery.toLowerCase()) ||
    (o.customer_name?.toLowerCase() || '').includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalRevenue = orders.filter(o => o.status === 'Completed').reduce((sum, o) => sum + parseFloat(o.total_amount), 0);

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
                  <TableCell>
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
                <TableCell className="text-primary text-lg">₦{orders.reduce((sum, o) => sum + parseFloat(o.total_amount || '0'), 0).toLocaleString()}</TableCell>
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
                <div><p className="text-muted-foreground">Order ID</p><p className="font-medium">#{viewOrder.id}</p></div>
                <div><p className="text-muted-foreground">Date</p><p className="font-medium">{new Date(viewOrder.created_at).toLocaleDateString()}</p></div>
                <div><p className="text-muted-foreground">Customer</p><p className="font-medium">{viewOrder.customer_name}</p></div>
                <div><p className="text-muted-foreground">Email</p><p className="font-medium">{viewOrder.email}</p></div>
                <div><p className="text-muted-foreground">Phone</p><p className="font-medium">{viewOrder.phone}</p></div>
                <div className="col-span-2">
                  <p className="text-muted-foreground mb-1">Products</p>
                  <div className="space-y-2 bg-secondary/10 p-2 rounded">
                    {viewOrder.items?.map((item, i) => (
                      <div key={i} className="flex justify-between items-center border-b border-border last:border-0 pb-1">
                        <div>
                          <p className="font-medium">{item.product_name}</p>
                          <p className="text-xs text-muted-foreground">Qty: {item.quantity} {item.size && `| Size: ${item.size}`} {item.color && `| Color: ${item.color}`}</p>
                        </div>
                        <p className="font-medium">₦{parseFloat(item.price).toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div><p className="text-muted-foreground">Amount</p><p className="font-medium">₦{parseFloat(viewOrder.total_amount).toLocaleString()}</p></div>
                <div><p className="text-muted-foreground">Status</p><Badge className={statusColor(viewOrder.status)}>{viewOrder.status}</Badge></div>
              </div>
              <div><p className="text-muted-foreground mt-4">Delivery Address</p><p className="font-medium">{viewOrder.address}</p></div>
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
