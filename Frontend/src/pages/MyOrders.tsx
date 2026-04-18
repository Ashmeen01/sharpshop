import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Package, Truck, CheckCircle, Clock, XCircle, Eye } from 'lucide-react';
import { apiCall } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';

const statusConfig = {
  Pending: { icon: Clock, color: 'bg-yellow-500', text: 'text-yellow-600' },
  Processing: { icon: Package, color: 'bg-blue-500', text: 'text-blue-600' },
  Shipped: { icon: Truck, color: 'bg-purple-500', text: 'text-purple-600' },
  Delivered: { icon: CheckCircle, color: 'bg-green-500', text: 'text-green-600' },
  Cancelled: { icon: XCircle, color: 'bg-red-500', text: 'text-red-600' },
};

const statusFlow = ['Pending', 'Processing', 'Shipped', 'Delivered'];

export default function MyOrders() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const data = await apiCall('/orders/my-orders/', 'GET');
        setOrders(data);
      } catch (error) {
        console.error('Failed to fetch orders', error);
      } finally {
        setLoading(false);
      }
    };
    if (user) {
      fetchOrders();
    }
  }, [user]);

  const filteredOrders = (Array.isArray(orders) ? orders : []).filter(o =>
    (o.id?.toString() || '').includes(searchQuery.toLowerCase()) ||
    o.items?.some((i: any) => (i.product_name?.toLowerCase() || '').includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="min-h-screen flex flex-col">
      <MasterNavbar />
      <main className="flex-1 bg-secondary/20">
        <div className="container-main py-8">
          <h1 className="text-2xl font-bold mb-2">My Orders</h1>
          <p className="text-muted-foreground mb-6">Track and manage your orders</p>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
            {Object.entries(statusConfig).map(([status, cfg]) => {
              const count = orders.filter(o => o.status === status).length;
              return (
                <Card key={status}>
                  <CardContent className="pt-4 pb-4 flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full ${cfg.color} flex items-center justify-center`}>
                      <cfg.icon className="h-4 w-4 text-white" />
                    </div>
                    <div>
                      <p className="text-lg font-bold">{count}</p>
                      <p className="text-xs text-muted-foreground">{status}</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Search */}
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <CardTitle>Order History</CardTitle>
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-4">Loading...</TableCell></TableRow>
                  ) : filteredOrders.map(order => {
                    const cfg = statusConfig[order.status as keyof typeof statusConfig] || statusConfig['Pending'];
                    return (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium">#ORD-{order.id}</TableCell>
                        <TableCell>
                          {order.items && order.items.length > 0 && (
                            <div className="flex items-center gap-2">
                              <img src={order.items[0].product_image || '/placeholder.png'} alt="" className="w-8 h-8 rounded object-cover" />
                              <div>
                                <p className="text-sm">{order.items[0].product_name}</p>
                                {order.items.length > 1 && <p className="text-xs text-muted-foreground">+{order.items.length - 1} more</p>}
                              </div>
                            </div>
                          )}
                        </TableCell>
                        <TableCell>₦{parseFloat(order.total_amount || 0).toLocaleString()}</TableCell>
                        <TableCell>
                          <Badge className={cfg.color}>{order.status}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">{new Date(order.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => setSelectedOrder(order)}>
                            <Eye className="h-4 w-4 mr-1" />
                            Track
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />

      {/* Order Detail Modal */}
      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Order {selectedOrder?.id}</DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              {/* Progress Tracker */}
              {selectedOrder.status !== 'Cancelled' && (
                <div className="flex items-center justify-between relative">
                  <div className="absolute top-4 left-0 right-0 h-0.5 bg-border" />
                  {statusFlow.map((step, i) => {
                    const currentIdx = statusFlow.indexOf(selectedOrder.status);
                    const done = i <= currentIdx;
                    const cfg = statusConfig[step as keyof typeof statusConfig];
                    return (
                      <div key={step} className="relative flex flex-col items-center gap-1 z-10">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${done ? cfg.color : 'bg-muted'}`}>
                          <cfg.icon className={`h-4 w-4 ${done ? 'text-white' : 'text-muted-foreground'}`} />
                        </div>
                        <span className={`text-[10px] ${done ? 'font-medium' : 'text-muted-foreground'}`}>{step}</span>
                      </div>
                    );
                  })}
                </div>
              )}
              {selectedOrder.status === 'Cancelled' && (
                <div className="text-center py-4">
                  <XCircle className="h-10 w-10 text-destructive mx-auto mb-2" />
                  <p className="font-medium text-destructive">Order Cancelled</p>
                </div>
              )}

              {/* Items */}
              <div className="space-y-2">
                <p className="text-sm font-medium">Items</p>
                {selectedOrder.items.map((item: any, i: number) => (
                  <div key={i} className="flex items-center gap-3 p-2 bg-secondary/50 rounded-lg">
                    <img src={item.product_image || '/placeholder.png'} alt="" className="w-12 h-12 rounded object-cover" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{item.product_name}</p>
                      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground mt-0.5">
                        <span>Qty: {item.quantity}</span>
                        {item.size && <span className="bg-background px-1.5 rounded">Size: {item.size}</span>}
                        {item.color && <span className="bg-background px-1.5 rounded">Color: {item.color}</span>}
                      </div>
                    </div>
                    <p className="text-sm font-medium">₦{parseFloat(item.price).toLocaleString()}</p>
                  </div>
                ))}
              </div>

              <div className="flex justify-between font-bold text-lg border-t border-border pt-3">
                <span>Total</span>
                <span>₦{parseFloat(selectedOrder.total_amount || 0).toLocaleString()}</span>
              </div>

              {selectedOrder.status === 'Delivered' && (
                <Link to={`/product/${selectedOrder.items[0].product}`}>
                  <Button variant="outline" className="w-full">Write a Review</Button>
                </Link>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
