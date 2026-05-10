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
  vendor_name: string;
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

  const handleStatusUpdate = async () => {
    if (!statusOrder || !newStatus) return;
    try {
      await apiCall(`/orders/${statusOrder.id}/status/`, 'PATCH', { status: newStatus });
      setOrders(prev => prev.map(o => o.id === statusOrder.id ? { ...o, status: newStatus } : o));
      setStatusOrder(null);
      setNewStatus('');
      toast.success('Order status updated');
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const statusColor = (s: string) => s === 'Completed' ? 'bg-green-500' : s === 'Pending' ? 'bg-yellow-500' : s === 'Processing' ? 'bg-blue-500' : 'bg-red-500';

  return (
    <div className="space-y-6">
      <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-border/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
          <div>
            <CardTitle className="text-lg font-medium text-primary tracking-tight">Platform Orders</CardTitle>
            <CardDescription className="mt-1 text-xs">All orders across vendors.</CardDescription>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Top Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 border-b border-slate-100">
            <div className="relative max-w-xs flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search orders..." className="pl-9 h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20 text-xs w-full" />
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
              Order Report
            </Button>
          </div>

          {/* Table */}
          <div className="w-full">
            <table className="w-full table-fixed text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-white">
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-8">#</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[8%]">Order ID</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[14%]">Shop</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[16%]">Customer</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[30%]">Product</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[12%]">Amount</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[9%]">Method</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[9%]">Status</th>
                  <th className="text-center px-3 py-3 text-[11px] font-semibold text-slate-600 w-[8%]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedOrders.map((order, index) => {
                  const rowNum = (currentPage - 1) * itemsPerPage + index + 1;
                  return (
                    <tr key={order.id} className="border-b border-border/30 hover:bg-slate-50/60 transition-colors">
                      <td className="px-3 py-2.5 text-xs text-slate-500 font-medium border-r border-border/20">{rowNum}</td>
                      <td className="px-3 py-2.5 text-xs font-medium text-primary border-r border-border/20 whitespace-nowrap">{order.id}</td>
                      <td className="px-3 py-2.5 text-xs text-slate-600 border-r border-border/20 overflow-hidden"><span className="block truncate">{order.vendor_name}</span></td>
                      <td className="px-3 py-2.5 text-xs font-medium text-slate-800 border-r border-border/20 overflow-hidden"><span className="block truncate">{order.customer_name}</span></td>
                      <td className="px-3 py-2.5 text-xs text-slate-600 border-r border-border/20 overflow-hidden"><span className="block truncate">{order.items?.map(i => i.product_name).join(', ') || 'N/A'}</span></td>
                      <td className="px-3 py-2.5 text-xs text-slate-700 border-r border-border/20 whitespace-nowrap">₦{parseFloat(order.total_amount).toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-xs text-slate-600 border-r border-border/20"><Badge variant="outline" className="text-[9px]">Online</Badge></td>
                      <td className="px-3 py-2.5 border-r border-border/20"><Badge className={`text-[9px] ${statusColor(order.status)}`}>{order.status}</Badge></td>
                      <td className="px-3 py-2.5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-primary" onClick={() => setViewOrder(order)}><Eye className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-amber-500" onClick={() => { setStatusOrder(order); setNewStatus(order.status); }}><RefreshCw className="h-3.5 w-3.5" /></Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {paginatedOrders.length === 0 && (
                  <tr><td colSpan={9} className="text-center py-16">
                    <span className="text-sm text-muted-foreground italic">No orders found.</span>
                  </td></tr>
                )}
              </tbody>
              <tfoot>
                <tr className="border-t border-border/50 bg-slate-50/50">
                  <td className="px-4 py-3 text-[10px] font-semibold text-primary uppercase" colSpan={1}>Summary</td>
                  <td className="px-4 py-3 text-right text-[10px] font-medium text-slate-400 uppercase" colSpan={4}>Total Volume</td>
                  <td className="px-4 py-3 text-sm font-medium text-primary">₦{orders.reduce((sum, o) => sum + parseFloat(o.total_amount || '0'), 0).toLocaleString()}</td>
                  <td colSpan={3}></td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Bottom Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 border-t border-slate-100 bg-white">
            <div className="hidden sm:block">
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Showing {paginatedOrders.length} of {filteredOrders.length} orders</p>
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
                <SelectItem value="Confirmed">Confirmed</SelectItem>
                <SelectItem value="Shipped">Shipped</SelectItem>
                <SelectItem value="Delivered">Delivered</SelectItem>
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
