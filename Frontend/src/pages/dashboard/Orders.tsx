import { useState, useEffect } from 'react';
import { Search, Eye, MessageCircle, MoreVertical, FileText, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
import { useAuth } from '@/hooks/useAuth';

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
  vendor_name?: string;
  phone: string;
  address: string;
  total_amount: string;
  status: string;
  created_at: string;
  items: OrderItem[];
}


function OrderRow({ order, onStatusChange, isStaff }: { order: Order, onStatusChange: (id: string, status: string) => void, isStaff: boolean }) {
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const handleWhatsApp = () => {
    const message = `Hi ${order.customer_name}! This is regarding your order #${order.id}.`;
    const phone = order.phone.replace(/\s+/g, '').replace('+', '');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const productNames = order.items?.map((i) => i.product_name).join(', ') || 'Unknown';

  return (
    <tr className="border-b border-border/30 hover:bg-slate-50/60 transition-colors">
      <td className="px-3 py-3.5 text-xs text-slate-500 font-medium border-r border-border/20 whitespace-nowrap">#{order.id}</td>
      
      {isStaff && (
        <td className="px-3 py-3.5 border-r border-border/20 overflow-hidden">
          <div className="flex items-center gap-1.5">
            <div className="h-5 w-5 shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-[9px] font-bold text-primary">
              {order.vendor_name?.charAt(0) || 'V'}
            </div>
            <span className="text-xs font-medium text-slate-700 truncate">{order.vendor_name || 'N/A'}</span>
          </div>
        </td>
      )}

      <td className="px-3 py-3.5 border-r border-border/20 overflow-hidden">
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-primary truncate">{order.customer_name}</span>
          <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">{order.phone}</span>
        </div>
      </td>

      <td className="px-3 py-3.5 border-r border-border/20 overflow-hidden">
        <span className="block truncate text-[11px] text-slate-600">{productNames}</span>
      </td>

      <td className="px-3 py-3.5 border-r border-border/20 whitespace-nowrap">
        <span className="text-xs font-bold text-slate-900 tracking-tight">₦{parseFloat(order.total_amount).toLocaleString()}</span>
      </td>

      <td className="px-3 py-3.5 border-r border-border/20">
        <div className="flex items-center">
          <Badge variant="outline" className={`text-[9px] h-4 px-1.5 font-bold uppercase tracking-tighter ${
            order.status === 'Completed' ? 'border-green-500 text-green-600 bg-green-50' : 
            order.status === 'Pending' ? 'border-amber-500 text-amber-600 bg-amber-50' : 'border-red-500 text-red-600 bg-red-50'
          }`}>
            {order.status}
          </Badge>
        </div>
      </td>

      <td className="px-3 py-3.5 text-[10px] text-slate-400 font-medium italic border-r border-border/20 whitespace-nowrap">
        {new Date(order.created_at).toLocaleDateString()}
      </td>

      <td className="px-4 py-3.5 text-center">
        <div className="flex items-center justify-center gap-1">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-primary transition-colors" onClick={() => setSelectedOrder(order)}>
                <Eye className="h-3.5 w-3.5" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md rounded-[2rem] p-8">
              <DialogHeader className="space-y-3">
                <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center">
                  <FileText className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <DialogTitle className="text-3xl font-medium text-primary tracking-tight">Order Invoice</DialogTitle>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Transaction ID: #{order.id}</p>
                </div>
              </DialogHeader>
              
              <div className="space-y-6 mt-6">
                <div className="p-5 bg-slate-50 rounded-2xl border border-border/50 space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-border/30">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Client Identity</span>
                    <Badge variant="outline" className="text-[9px] h-4 font-bold uppercase tracking-tighter border-primary text-primary">{order.status}</Badge>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-primary">{order.customer_name}</p>
                    <p className="text-xs font-medium text-slate-500">{order.phone}</p>
                    <p className="text-xs text-slate-400 mt-2 font-medium italic leading-relaxed">{order.address}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Inventory Breakdown</span>
                  <div className="bg-white rounded-2xl border border-border/50 overflow-hidden">
                    <table className="w-full text-xs">
                      <tbody className="divide-y divide-border/30">
                        {order.items?.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-4 py-3.5 font-bold text-primary">
                              {item.product_name}
                              <span className="text-[10px] text-slate-400 block font-medium mt-0.5">Quantity: {item.quantity} units</span>
                            </td>
                            <td className="px-4 py-3.5 text-right font-bold text-slate-900">
                              ₦{(parseFloat(item.price) * item.quantity).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex justify-between items-center px-5 py-4 bg-primary/5 rounded-2xl border border-primary/10">
                  <span className="text-[10px] font-bold text-primary uppercase tracking-widest">Revenue Impact</span>
                  <span className="text-2xl font-medium text-primary tracking-tight">₦{parseFloat(order.total_amount).toLocaleString()}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-8">
                <Button variant="outline" className="h-12 rounded-xl text-[11px] font-bold uppercase tracking-widest border-slate-200 hover:bg-slate-50" onClick={handleWhatsApp}>
                  <MessageCircle className="h-4 w-4 mr-2 text-green-500" />
                  WhatsApp
                </Button>
                <div className="relative">
                  <Select onValueChange={(val) => onStatusChange(order.id, val)} defaultValue={order.status}>
                    <SelectTrigger className="h-12 rounded-xl text-[11px] font-bold uppercase tracking-widest bg-primary text-white border-none shadow-lg shadow-primary/20 ring-offset-0 focus:ring-0">
                      <SelectValue placeholder="STATUS" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-border/50">
                      <SelectItem value="Pending" className="text-xs font-bold uppercase">Pending</SelectItem>
                      <SelectItem value="Confirmed" className="text-xs font-bold uppercase">Confirmed</SelectItem>
                      <SelectItem value="Shipped" className="text-xs font-bold uppercase">Shipped</SelectItem>
                      <SelectItem value="Delivered" className="text-xs font-bold uppercase">Delivered</SelectItem>
                      <SelectItem value="Cancelled" className="text-xs font-bold uppercase">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-green-500 transition-colors" onClick={handleWhatsApp}>
            <MessageCircle className="h-3.5 w-3.5" />
          </Button>
        </div>
      </td>
    </tr>
  );
}

export default function Orders() {
  const { user } = useAuth();
  const isStaff = user?.role === 'admin' || user?.is_staff;
  const [ordersList, setOrdersList] = useState<Order[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  const fetchOrders = async () => {
    try {
      const data = await apiCall('/orders/all/', 'GET');
      setOrdersList(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch orders', error);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleStatusChange = async (orderId: string, status: string) => {
    try {
      await apiCall(`/orders/${orderId}/status/`, 'PATCH', { status });
      fetchOrders();
    } catch (error) {
      console.error('Failed to update status', error);
    }
  };

  const filterOrders = (orders: Order[]) => {
    if (!Array.isArray(orders)) return [];
    return orders.filter((o) => {
      const search = searchQuery.toLowerCase();
      const customerMatch = (o.customer_name || '').toLowerCase().includes(search);
      const idMatch = (o.id || '').toString().includes(search);
      return customerMatch || idMatch;
    });
  };

  const pendingOrders = ordersList.filter((o) => ['Pending', 'Confirmed', 'Processing'].includes(o.status));
  const completedOrders = ordersList.filter((o) => ['Completed', 'Delivered'].includes(o.status));

  const getPaginatedData = (orders: Order[]) => {
    const filtered = filterOrders(orders);
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return {
      data: filtered.slice(start, end),
      totalPages: Math.ceil(filtered.length / itemsPerPage),
      totalCount: filtered.length
    };
  };

  const allStats = getPaginatedData(ordersList);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-[1400px] mx-auto p-4 md:p-0">
      {/* PROFESSIONAL HEADER SECTION */}
      <div className="flex flex-col items-center justify-center space-y-4 pt-4">
        <a 
          href="#" 
          target="_blank" 
          rel="noopener noreferrer"
          className="group hover:scale-105 transition-all duration-300 text-center cursor-pointer"
        >
          <h1 className="text-3xl font-light text-slate-800 tracking-tight group-hover:text-primary transition-colors">Order Fulfilment</h1>
          <p className="text-[10px] font-semibold text-primary/40 uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-all mt-1">Export Transactions Report</p>
        </a>
        <div className="h-[1px] w-full max-w-[600px] bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
      </div>

      <div className="w-full space-y-4">
        <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
          <CardContent className="p-0">
            
            {/* UNIQUE HORIZONTAL TOOLBAR */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 px-4 md:px-8 py-6 md:py-8 border-b border-slate-100 bg-white">
              <div className="flex flex-col gap-2 w-full lg:w-auto">
                <div className="flex items-center gap-2 mb-1">
                  <Clock className="h-4 w-4 text-primary" />
                  <span className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">Total Fulfilment Value</span>
                </div>
                <div className="flex items-center bg-slate-50/50 px-4 py-2 rounded-xl border border-slate-100 shadow-inner">
                  <span className="text-xl font-light text-primary tracking-tight">
                    ₦{ordersList.reduce((sum, o) => sum + parseFloat(o.total_amount), 0).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* STATS & PAGINATION (STANDARD STYLE) */}
              <div className="flex flex-col items-start lg:items-end gap-3 w-full lg:w-auto">
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === 1}>First</Button>
                  {Array.from({ length: Math.min(allStats.totalPages, 3) }, (_, i) => {
                    const page = i + 1;
                    return (
                      <Button 
                        key={page} 
                        variant={currentPage === page ? 'default' : 'outline'} 
                        size="sm" 
                        className={`h-8 w-8 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`}
                        onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      >
                        {page}
                      </Button>
                    );
                  })}
                  <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(allStats.totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === allStats.totalPages || allStats.totalPages === 0}>Last</Button>
                </div>
                <p className="text-[10px] font-medium text-slate-400">
                  Visualizing <span className="text-slate-900 font-semibold">{allStats.totalCount}</span> sales flows
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative group w-full max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Search by ID or Customer name..." 
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                />
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Global Order Status Analysis</span>
                </div>
              </div>
            </div>
            
            <Tabs defaultValue="all" className="w-full">
              <div className="px-4 md:px-8 pt-6">
                <TabsList className="bg-slate-100/50 p-1 rounded-sm h-10 mb-6">
                  <TabsTrigger value="all" className="rounded-sm text-[10px] font-bold uppercase tracking-widest px-6 h-8 data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm">All Orders</TabsTrigger>
                  <TabsTrigger value="pending" className="rounded-sm text-[10px] font-bold uppercase tracking-widest px-6 h-8 data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm">Pending</TabsTrigger>
                  <TabsTrigger value="completed" className="rounded-sm text-[10px] font-bold uppercase tracking-widest px-6 h-8 data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm">Completed</TabsTrigger>
                </TabsList>
              </div>

              {['all', 'pending', 'completed'].map((tab) => {
                const tabData = getPaginatedData(
                  tab === 'all' ? ordersList : 
                  tab === 'pending' ? pendingOrders : completedOrders
                );
                
                return (
                  <TabsContent key={tab} value={tab} className="mt-0">
                    <div className="w-full overflow-x-auto">
                      <Table className="border-none min-w-[1100px]">
                        <TableHeader className="bg-slate-50">
                          <TableRow className="border-b border-slate-200 hover:bg-transparent">
                            <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase w-[100px]">Order ID</TableHead>
                            {isStaff && <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Vendor</TableHead>}
                            <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Customer</TableHead>
                            <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Inventory Items</TableHead>
                            <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Value</TableHead>
                            <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Status</TableHead>
                            <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Date</TableHead>
                            <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 text-center uppercase">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {tabData.data.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={isStaff ? 8 : 7} className="text-center py-20">
                                <div className="flex flex-col items-center gap-2">
                                  <Clock className="h-10 w-10 text-slate-100" />
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">No orders found in this category</span>
                                </div>
                              </TableCell>
                            </TableRow>
                          ) : (
                            tabData.data.map((order, idx) => (
                              <TableRow key={order.id} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                                <TableCell className="px-3 py-3 text-slate-400 text-xs border-r border-slate-100 font-normal">#{order.id}</TableCell>
                                {isStaff && (
                                  <TableCell className="px-3 py-3 border-r border-slate-100">
                                    <div className="flex items-center gap-2">
                                      <div className="h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500 uppercase">
                                        {order.vendor_name?.charAt(0) || 'V'}
                                      </div>
                                      <span className="text-xs font-normal text-slate-600 truncate max-w-[120px]">{order.vendor_name || 'N/A'}</span>
                                    </div>
                                  </TableCell>
                                )}
                                <TableCell className="px-3 py-3 border-r border-slate-100">
                                  <div className="flex flex-col">
                                    <span className="text-xs font-normal text-slate-900">{order.customer_name}</span>
                                    <span className="text-[10px] text-slate-400">{order.phone}</span>
                                  </div>
                                </TableCell>
                                <TableCell className="px-3 py-3 font-normal text-slate-400 text-xs border-r border-slate-100 truncate max-w-[200px] italic">
                                  {order.items?.map((i) => i.product_name).join(', ') || '—'}
                                </TableCell>
                                <TableCell className="px-3 py-3 font-normal text-slate-900 text-xs border-r border-slate-100">
                                  ₦{parseFloat(order.total_amount).toLocaleString()}
                                </TableCell>
                                <TableCell className="px-3 py-3 border-r border-slate-100">
                                  <Badge variant="outline" className={`text-[9px] h-4 px-1.5 font-bold uppercase tracking-widest border-none ${
                                    order.status === 'Completed' || order.status === 'Delivered' ? 'text-green-600 bg-green-50' : 
                                    order.status === 'Pending' || order.status === 'Confirmed' ? 'text-amber-600 bg-amber-50' : 'text-red-600 bg-red-50'
                                  }`}>
                                    {order.status}
                                  </Badge>
                                </TableCell>
                                <TableCell className="px-3 py-3 font-normal text-slate-400 text-xs border-r border-slate-100 italic">
                                  {new Date(order.created_at).toLocaleDateString()}
                                </TableCell>
                                <TableCell className="px-3 py-3 text-center">
                                  <div className="flex items-center justify-center gap-2">
                                    <Dialog>
                                      <DialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-primary transition-colors">
                                          <Eye className="h-3.5 w-3.5" />
                                        </Button>
                                      </DialogTrigger>
                                      <DialogContent className="sm:max-w-md rounded-[2rem] p-8 border-none shadow-2xl">
                                        <DialogHeader className="space-y-3 text-center">
                                          <div className="w-16 h-16 bg-primary/5 rounded-3xl flex items-center justify-center mx-auto">
                                            <FileText className="w-8 h-8 text-primary" />
                                          </div>
                                          <div>
                                            <DialogTitle className="text-2xl font-light text-primary tracking-tight">Order Invoice</DialogTitle>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Ref: #{order.id}</p>
                                          </div>
                                        </DialogHeader>
                                        
                                        <div className="space-y-6 mt-6">
                                          <div className="p-5 bg-slate-50/50 rounded-2xl border border-slate-100 space-y-4 shadow-inner">
                                            <div className="flex justify-between items-center pb-2 border-b border-slate-200/50">
                                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Client Details</span>
                                              <Badge variant="outline" className="text-[9px] h-4 font-bold uppercase tracking-widest border-primary text-primary bg-white">{order.status}</Badge>
                                            </div>
                                            <div className="space-y-1">
                                              <p className="text-sm font-semibold text-slate-900">{order.customer_name}</p>
                                              <p className="text-xs font-normal text-slate-500">{order.phone}</p>
                                              <p className="text-xs text-slate-400 mt-2 font-normal italic leading-relaxed">{order.address}</p>
                                            </div>
                                          </div>

                                          <div className="space-y-3">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Inventory Breakdown</span>
                                            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
                                              <table className="w-full text-xs">
                                                <tbody className="divide-y divide-slate-100">
                                                  {order.items?.map((item, idx) => (
                                                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                                      <td className="px-4 py-3 font-normal text-slate-900">
                                                        {item.product_name}
                                                        <span className="text-[10px] text-slate-400 block font-normal mt-0.5 italic">Qty: {item.quantity}</span>
                                                      </td>
                                                      <td className="px-4 py-3 text-right font-normal text-slate-700">
                                                        ₦{(parseFloat(item.price) * item.quantity).toLocaleString()}
                                                      </td>
                                                    </tr>
                                                  ))}
                                                </tbody>
                                              </table>
                                            </div>
                                          </div>

                                          <div className="flex justify-between items-center px-5 py-4 bg-primary/5 rounded-2xl border border-primary/10 shadow-sm">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-primary">Revenue Impact</span>
                                            <span className="text-2xl font-light text-primary tracking-tight">₦{parseFloat(order.total_amount).toLocaleString()}</span>
                                          </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 mt-8">
                                          <Button 
                                            variant="outline" 
                                            className="h-12 rounded-xl text-[10px] font-black uppercase tracking-widest border-slate-200 hover:bg-slate-50 hover:text-green-600 transition-all active:scale-95" 
                                            onClick={() => {
                                              const message = `Hi ${order.customer_name}! This is regarding your order #${order.id}.`;
                                              const phone = order.phone.replace(/\s+/g, '').replace('+', '');
                                              window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
                                            }}
                                          >
                                            <MessageCircle className="h-4 w-4 mr-2 text-green-500" />
                                            WhatsApp
                                          </Button>
                                          <div className="relative">
                                            <Select onValueChange={(val) => handleStatusChange(order.id, val)} defaultValue={order.status}>
                                              <SelectTrigger className="h-12 rounded-xl text-[10px] font-black uppercase tracking-widest bg-primary text-white border-none shadow-lg shadow-primary/20 ring-offset-0 focus:ring-0 active:scale-95 transition-all">
                                                <SelectValue placeholder="STATUS" />
                                              </SelectTrigger>
                                              <SelectContent className="rounded-xl border-slate-100 shadow-xl">
                                                <SelectItem value="Pending" className="text-xs font-semibold uppercase">Pending</SelectItem>
                                                <SelectItem value="Confirmed" className="text-xs font-semibold uppercase">Confirmed</SelectItem>
                                                <SelectItem value="Shipped" className="text-xs font-semibold uppercase">Shipped</SelectItem>
                                                <SelectItem value="Delivered" className="text-xs font-semibold uppercase">Delivered</SelectItem>
                                                <SelectItem value="Cancelled" className="text-xs font-semibold uppercase">Cancelled</SelectItem>
                                              </SelectContent>
                                            </Select>
                                          </div>
                                        </div>
                                      </DialogContent>
                                    </Dialog>
                                    <button 
                                      onClick={() => {
                                        const message = `Hi ${order.customer_name}! This is regarding your order #${order.id}.`;
                                        const phone = order.phone.replace(/\s+/g, '').replace('+', '');
                                        window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
                                      }}
                                      className="h-7 w-7 flex items-center justify-center text-slate-400 hover:text-green-500 transition-colors p-1.5 hover:bg-green-50 rounded-full"
                                    >
                                      <MessageCircle className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                        {tabData.data.length > 0 && (
                          <tfoot className="bg-slate-50/80 border-t-2 border-slate-200">
                            <TableRow>
                              <TableCell colSpan={isStaff ? 4 : 3} className="px-4 py-4 text-[10px] text-slate-500 font-semibold uppercase text-right border-r border-slate-100">Category Impact Total</TableCell>
                              <TableCell className="px-3 py-4 text-xs font-normal text-primary border-r border-slate-100">
                                ₦{filterOrders(
                                  tab === 'all' ? ordersList : 
                                  tab === 'pending' ? pendingOrders : completedOrders
                                ).reduce((sum, o) => sum + parseFloat(o.total_amount), 0).toLocaleString()}
                              </TableCell>
                              <TableCell colSpan={3}></TableCell>
                            </TableRow>
                          </tfoot>
                        )}
                      </Table>
                    </div>
                    
                    {/* FOOTER PAGINATION */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-white">
                      <div className="hidden sm:block text-[10px] text-slate-400 font-semibold uppercase tracking-widest">
                        Showing {tabData.data.length} of {tabData.totalCount} records
                      </div>
                      <div className="flex items-center gap-1 ml-auto">
                        <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500" onClick={() => { setCurrentPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === 1}>First</Button>
                        {Array.from({ length: Math.min(tabData.totalPages, 3) }, (_, i) => {
                          const page = i + 1;
                          return (
                            <Button 
                              key={page} 
                              variant={currentPage === page ? 'default' : 'outline'} 
                              size="sm" 
                              className={`h-8 w-8 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500'}`}
                              onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                            >
                              {page}
                            </Button>
                          );
                        })}
                        <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500" onClick={() => { setCurrentPage(tabData.totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === tabData.totalPages || tabData.totalPages === 0}>Last</Button>
                      </div>
                    </div>
                  </TabsContent>
                );
              })}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
