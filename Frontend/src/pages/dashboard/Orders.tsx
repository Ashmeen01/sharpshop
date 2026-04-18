import { useState } from 'react';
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

const initialOrders = [
  { id: '#1234', customer: 'John Doe', phone: '+234 812 345 6789', product: 'Wireless Headphones', amount: 45000, status: 'Pending', date: '2024-01-15' },
  { id: '#1235', customer: 'Sarah Malik', phone: '+234 803 456 7890', product: 'Smart Watch', amount: 85000, status: 'Completed', date: '2024-01-14' },
  { id: '#1236', customer: 'Mike Okonkwo', phone: '+234 701 567 8901', product: 'Laptop Bag', amount: 32000, status: 'Completed', date: '2024-01-14' },
  { id: '#1237', customer: 'Ada Nnamdi', phone: '+234 809 678 9012', product: 'Power Bank', amount: 15000, status: 'Pending', date: '2024-01-13' },
  { id: '#1238', customer: 'Emeka Chukwu', phone: '+234 802 789 0123', product: 'Desk Lamp', amount: 18500, status: 'Cancelled', date: '2024-01-12' },
  { id: '#1239', customer: 'Fatima Bala', phone: '+234 806 789 0123', product: 'Wireless Mouse', amount: 8000, status: 'Pending', date: '2024-01-12' },
  { id: '#1240', customer: 'Olamide B.', phone: '+234 807 789 0123', product: 'Gaming Chair', amount: 125000, status: 'Completed', date: '2024-01-11' },
  { id: '#1241', customer: 'Ibrahim K.', phone: '+234 808 789 0123', product: 'Webcam', amount: 22000, status: 'Pending', date: '2024-01-11' },
  { id: '#1242', customer: 'Chioma A.', phone: '+234 809 789 0123', product: 'Bluetooth Speaker', amount: 14000, status: 'Completed', date: '2024-01-10' },
  { id: '#1243', customer: 'Segun T.', phone: '+234 810 789 0123', product: 'USB Hub', amount: 7500, status: 'Cancelled', date: '2024-01-10' },
  { id: '#1244', customer: 'Ngozi P.', phone: '+234 811 789 0123', product: 'Desk Lamp', amount: 18500, status: 'Pending', date: '2024-01-09' },
  { id: '#1245', customer: 'Ahmed U.', phone: '+234 812 789 0123', product: 'Monitor', amount: 95000, status: 'Completed', date: '2024-01-09' },
  { id: '#1246', customer: 'Tunde W.', phone: '+234 813 789 0123', product: 'Keyboard', amount: 25000, status: 'Pending', date: '2024-01-08' },
  { id: '#1247', customer: 'Bose S.', phone: '+234 814 789 0123', product: 'Mouse Pad', amount: 4500, status: 'Completed', date: '2024-01-08' },
  { id: '#1248', customer: 'Kelechi O.', phone: '+234 815 789 0123', product: 'Hard Drive', amount: 45000, status: 'Pending', date: '2024-01-07' },
  { id: '#1249', customer: 'Zainab L.', phone: '+234 816 789 0123', product: 'Earbuds', amount: 12000, status: 'Completed', date: '2024-01-07' },
];

function OrderRow({ order, onStatusChange }: { order: typeof initialOrders[0], onStatusChange: (id: string, status: string) => void }) {
  const [selectedOrder, setSelectedOrder] = useState<typeof order | null>(null);

  const handleWhatsApp = () => {
    const message = `Hi ${order.customer}! This is regarding your order ${order.id} for ${order.product}.`;
    const phone = order.phone.replace(/\s+/g, '').replace('+', '');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <TableRow>
      <TableCell className="text-primary">{order.id}</TableCell>
      <TableCell>
        <div>
          <p className="text-primary">{order.customer}</p>
          <p className="text-xs text-muted-foreground">{order.phone}</p>
        </div>
      </TableCell>
      <TableCell className="text-muted-foreground">{order.product}</TableCell>
      <TableCell>₦{order.amount.toLocaleString()}</TableCell>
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
      <TableCell className="text-muted-foreground">{order.date}</TableCell>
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
                <DialogTitle>Order {order.id}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Customer</p>
                    <p className="font-medium">{order.customer}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Phone</p>
                    <p className="font-medium">{order.phone}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Product</p>
                    <p className="font-medium">{order.product}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Amount</p>
                    <p className="font-medium">₦{order.amount.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Date</p>
                    <p className="font-medium">{order.date}</p>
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
  const [ordersList, setOrdersList] = useState(initialOrders);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const handleStatusChange = (id: string, status: string) => {
    setOrdersList(prev => prev.map(o => o.id === id ? { ...o, status } : o));
  };

  const pendingOrders = ordersList.filter(o => o.status === 'Pending');
  const completedOrders = ordersList.filter(o => o.status === 'Completed');

  const filterOrders = (list: typeof initialOrders) =>
    list.filter(order =>
      order.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.id.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const getPaginatedData = (list: typeof initialOrders) => {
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
                      <TableCell className="text-primary text-lg">₦{filterOrders(ordersList).reduce((sum, o) => sum + o.amount, 0).toLocaleString()}</TableCell>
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
                      <TableCell className="text-primary text-lg">₦{filterOrders(pendingOrders).reduce((sum, o) => sum + o.amount, 0).toLocaleString()}</TableCell>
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
                      <TableCell className="text-primary text-lg">₦{filterOrders(completedOrders).reduce((sum, o) => sum + o.amount, 0).toLocaleString()}</TableCell>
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

function PaginationSection({ totalPages, currentPage, setCurrentPage }: any) {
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
