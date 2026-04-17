import { useState } from 'react';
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

const statusConfig = {
  Pending: { icon: Clock, color: 'bg-yellow-500', text: 'text-yellow-600' },
  Processing: { icon: Package, color: 'bg-blue-500', text: 'text-blue-600' },
  Shipped: { icon: Truck, color: 'bg-purple-500', text: 'text-purple-600' },
  Delivered: { icon: CheckCircle, color: 'bg-green-500', text: 'text-green-600' },
  Cancelled: { icon: XCircle, color: 'bg-red-500', text: 'text-red-600' },
};

const statusFlow = ['Pending', 'Processing', 'Shipped', 'Delivered'];

const myOrders = [
  { id: '#ORD-7001', items: [{ name: 'Wireless Headphones Pro', qty: 1, price: 38250, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=100&h=100&fit=crop' }], total: 38250, status: 'Delivered', date: '2026-03-20', deliveryDate: '2026-03-25' },
  { id: '#ORD-7002', items: [{ name: 'Smart Watch Series 5', qty: 1, price: 85000, image: 'https://images.unsplash.com/photo-1546868871-af0de0ae72be?w=100&h=100&fit=crop' }, { name: 'USB-C Charger', qty: 2, price: 5000, image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=100&h=100&fit=crop' }], total: 95000, status: 'Shipped', date: '2026-04-05', deliveryDate: '2026-04-10' },
  { id: '#ORD-7003', items: [{ name: 'Premium Leather Bag', qty: 1, price: 32000, image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=100&h=100&fit=crop' }], total: 32000, status: 'Processing', date: '2026-04-08', deliveryDate: '' },
  { id: '#ORD-7004', items: [{ name: 'Running Shoes Elite', qty: 1, price: 28000, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100&h=100&fit=crop' }], total: 28000, status: 'Cancelled', date: '2026-04-01', deliveryDate: '' },
  { id: '#ORD-7005', items: [{ name: 'Bluetooth Speaker Mini', qty: 1, price: 18000, image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=100&h=100&fit=crop' }], total: 18000, status: 'Pending', date: '2026-04-09', deliveryDate: '' },
];

export default function MyOrders() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<typeof myOrders[0] | null>(null);

  const filteredOrders = myOrders.filter(o =>
    o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    o.items.some(i => i.name.toLowerCase().includes(searchQuery.toLowerCase()))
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
              const count = myOrders.filter(o => o.status === status).length;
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
                  {filteredOrders.map(order => {
                    const cfg = statusConfig[order.status as keyof typeof statusConfig];
                    return (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium">{order.id}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <img src={order.items[0].image} alt="" className="w-8 h-8 rounded object-cover" />
                            <div>
                              <p className="text-sm">{order.items[0].name}</p>
                              {order.items.length > 1 && <p className="text-xs text-muted-foreground">+{order.items.length - 1} more</p>}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>₦{order.total.toLocaleString()}</TableCell>
                        <TableCell>
                          <Badge className={cfg.color}>{order.status}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">{order.date}</TableCell>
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
                {selectedOrder.items.map((item, i) => (
                  <div key={i} className="flex items-center gap-3 p-2 bg-secondary/50 rounded-lg">
                    <img src={item.image} alt="" className="w-12 h-12 rounded object-cover" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">Qty: {item.qty}</p>
                    </div>
                    <p className="text-sm font-medium">₦{item.price.toLocaleString()}</p>
                  </div>
                ))}
              </div>

              <div className="flex justify-between font-bold text-lg border-t border-border pt-3">
                <span>Total</span>
                <span>₦{selectedOrder.total.toLocaleString()}</span>
              </div>

              {selectedOrder.status === 'Delivered' && (
                <Link to={`/product/${selectedOrder.items[0].name}`}>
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
