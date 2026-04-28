import { useState, useEffect } from 'react';
import { Search, Eye, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';

import { apiCall } from '@/lib/api';

interface OrderItem {
  product_name: string;
  quantity: number;
  price: string;
  size?: string;
  color?: string;
}

interface Order {
  id: string;
  customer_name: string;
  phone: string;
  address: string;
  total_amount: string;
  status: string;
  created_at: string;
  items: OrderItem[];
}


function OrderRow({ order, onStatusChange }: { order: Order, onStatusChange: (id: string, status: string) => void }) {
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const handleWhatsApp = () => {
    const message = `Hi ${order.customer_name}! This is regarding your order #${order.id}.`;
    const phone = order.phone.replace(/\s+/g, '').replace('+', '');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const productNames = order.items?.map((i) => i.product_name).join(', ') || 'Unknown';

  return (
    <TableRow>
      <TableCell className="text-primary">#{order.id}</TableCell>
      <TableCell>
        <div>
          <p className="text-primary">{order.customer_name}</p>
          <p className="text-xs text-muted-foreground">{order.phone}</p>
        </div>
      </TableCell>
      <TableCell className="text-muted-foreground">{productNames}</TableCell>
      <TableCell>₦{parseFloat(order.total_amount).toLocaleString()}</TableCell>
      <TableCell>
        <Badge
          variant={
            order.status === 'Completed' ? 'default' :
            order.status === 'Pending' ? 'secondary' : 'destructive'
          }
        >
          {order.status}
        </Badge>
      </TableCell>
      <TableCell className="text-muted-foreground">{new Date(order.created_at).toLocaleDateString()}</TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" onClick={() => setSelectedOrder(order)}>
                <Eye className="h-4 w-4" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Order #{order.id}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Customer</p>
                    <p className="font-medium">{order.customer_name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Phone</p>
                    <p className="font-medium">{order.phone}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-muted-foreground">Address</p>
                    <p className="font-medium">{order.address}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-muted-foreground">Products</p>
                    <div className="space-y-2 mt-1">
                      {order.items?.map((item, i) => (
                        <div key={i} className="flex justify-between items-center bg-secondary/20 p-2 rounded">
                          <div>
                            <p className="font-medium text-sm">{item.product_name}</p>
                            <p className="text-xs text-muted-foreground">Qty: {item.quantity} {item.size && `| Size: ${item.size}`} {item.color && `| Color: ${item.color}`}</p>
                          </div>
                          <p className="font-medium text-sm">₦{parseFloat(item.price).toLocaleString()}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Amount</p>
                    <p className="font-medium text-lg">₦{parseFloat(order.total_amount).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Date</p>
                    <p className="font-medium">{new Date(order.created_at).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    <Select defaultValue={order.status} onValueChange={(val) => onStatusChange(order.id, val)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Pending">Pending</SelectItem>
                        <SelectItem value="Completed">Completed</SelectItem>
                        <SelectItem value="Cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button variant="whatsapp" className="w-full" onClick={handleWhatsApp}>
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Contact via WhatsApp
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <Button variant="ghost" size="icon" onClick={handleWhatsApp}>
            <MessageCircle className="h-4 w-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

export default function Orders() {
  const [ordersList, setOrdersList] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const data = await apiCall('/orders/vendor/', 'GET');
        setOrdersList(data);
      } catch (error) {
        console.error('Failed to fetch orders', error);
      }
    };
    fetchOrders();
  }, []);

  const handleStatusChange = (id: string, status: string) => {
    // In a real app, you would call an API to update the status here
    setOrdersList(prev => prev.map(o => o.id === id ? { ...o, status } : o));
  };

  const pendingOrders = ordersList.filter(o => o.status === 'Pending');
  const completedOrders = ordersList.filter(o => o.status === 'Completed');

  const filterOrders = (list: Order[]) =>
    (Array.isArray(list) ? list : []).filter(order =>
      (order.customer_name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      (order.id?.toString() || '').includes(searchQuery)
    );

  const getPaginatedData = (list: Order[]) => {
    const filtered = filterOrders(list);
    return {
      data: filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
      totalPages: Math.ceil(filtered.length / itemsPerPage)
    };
  };

  return (
    <div className="space-y-6">
      {/* Header Removed */}

      <div className="flex items-center justify-between gap-4">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search orders..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>
      {/* Stats Cards Removed */}

      <Card>
        <CardHeader className="hidden">
        </CardHeader>
        <CardContent>
          <div className="p-4">
            <div className="flex justify-center mb-4">
              <Button variant="link" className="text-primary font-normal uppercase tracking-widest text-xs underline decoration-2 underline-offset-4">
                Order Report
              </Button>
            </div>
            <Tabs defaultValue="all">
              <TabsList className="mb-4">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="pending">Pending</TabsTrigger>
                <TabsTrigger value="completed">Completed</TabsTrigger>
              </TabsList>
              <TabsContent value="all">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {getPaginatedData(ordersList).data.map(order => (
                      <OrderRow key={order.id} order={order} onStatusChange={handleStatusChange} />
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow className="bg-muted/50">
                      <TableCell colSpan={3} className="text-primary text-right uppercase">Total Amount</TableCell>
                      <TableCell className="text-primary text-lg">₦{filterOrders(ordersList).reduce((sum, o) => sum + parseFloat(o.total_amount), 0).toLocaleString()}</TableCell>
                      <TableCell colSpan={3} />
                    </TableRow>
                  </TableFooter>
                </Table>
                <PaginationSection totalPages={getPaginatedData(ordersList).totalPages} currentPage={currentPage} setCurrentPage={setCurrentPage} />
              </TabsContent>
              <TabsContent value="pending">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {getPaginatedData(pendingOrders).data.map(order => (
                      <OrderRow key={order.id} order={order} onStatusChange={handleStatusChange} />
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow className="bg-muted/50">
                      <TableCell colSpan={3} className="text-primary text-right uppercase">Total Amount</TableCell>
                      <TableCell className="text-primary text-lg">₦{filterOrders(pendingOrders).reduce((sum, o) => sum + parseFloat(o.total_amount), 0).toLocaleString()}</TableCell>
                      <TableCell colSpan={3} />
                    </TableRow>
                  </TableFooter>
                </Table>
                <PaginationSection totalPages={getPaginatedData(pendingOrders).totalPages} currentPage={currentPage} setCurrentPage={setCurrentPage} />
              </TabsContent>
              <TabsContent value="completed">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {getPaginatedData(completedOrders).data.map(order => (
                      <OrderRow key={order.id} order={order} onStatusChange={handleStatusChange} />
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow className="bg-muted/50">
                      <TableCell colSpan={3} className="text-primary text-right uppercase">Total Amount</TableCell>
                      <TableCell className="text-primary text-lg">₦{filterOrders(completedOrders).reduce((sum, o) => sum + parseFloat(o.total_amount), 0).toLocaleString()}</TableCell>
                      <TableCell colSpan={3} />
                    </TableRow>
                  </TableFooter>
                </Table>
                <PaginationSection totalPages={getPaginatedData(completedOrders).totalPages} currentPage={currentPage} setCurrentPage={setCurrentPage} />
              </TabsContent>
            </Tabs>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

interface PaginationSectionProps {
  totalPages: number;
  currentPage: number;
  setCurrentPage: (page: number | ((p: number) => number)) => void;
}

function PaginationSection({ totalPages, currentPage, setCurrentPage }: PaginationSectionProps) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-4">
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious 
              onClick={() => setCurrentPage((p: number) => Math.max(1, p - 1))}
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
              onClick={() => setCurrentPage((p: number) => Math.min(totalPages, p + 1))}
              className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
