import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Search, Eye, MessageCircle, FileText, Clock, CheckCircle2,
  XCircle, Truck, ShieldCheck, Loader2, ChevronRight, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiCall } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface OrderItem {
  product_name: string;
  quantity: number;
  price: string;
}

interface Order {
  id: number;
  customer_name: string;
  vendor_name?: string;
  full_name: string;
  phone: string;
  address: string;
  total_amount: string;
  status: string;
  created_at: string;
  items: OrderItem[];
}

interface Subscription {
  id: number;
  vendor_name: string;
  plan_name: string;
  payment_status: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
}

const STATUS_STYLES: Record<string, string> = {
  Pending:   'text-amber-700 bg-amber-50 border-amber-200',
  Confirmed: 'text-blue-700 bg-blue-50 border-blue-200',
  Shipped:   'text-violet-700 bg-violet-50 border-violet-200',
  Delivered: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  Cancelled: 'text-red-700 bg-red-50 border-red-200',
};

const SUB_STATUS_STYLES: Record<string, string> = {
  pending:   'text-amber-700 bg-amber-50 border-amber-200',
  confirmed: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  rejected:  'text-red-700 bg-red-50 border-red-200',
};

function formatOrderId(id: number) {
  return `ORD-${String(id).padStart(5, '0')}`;
}

function formatSubId(id: number) {
  return `SUB-${String(id).padStart(5, '0')}`;
}

const ITEMS_PER_PAGE = 20;

function OrdersTable({
  orders,
  isStaff,
  onStatusChange,
  onViewDetail,
}: {
  orders: Order[];
  isStaff: boolean;
  onStatusChange: (id: number, status: string) => void;
  onViewDetail: (id: number) => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const filtered = orders.filter((o) => {
    const q = searchQuery.toLowerCase();
    return (
      (o.full_name || '').toLowerCase().includes(q) ||
      (o.customer_name || '').toLowerCase().includes(q) ||
      formatOrderId(o.id).toLowerCase().includes(q) ||
      (o.phone || '').includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  return (
    <div>
      {/* Search bar */}
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/30">
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
          <Input
            placeholder="Search by name, phone, or order ID..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            className="pl-10 bg-white border-slate-200 h-9 text-xs rounded-xl"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table className="min-w-[900px]">
          <TableHeader>
            <TableRow className="bg-slate-50 hover:bg-slate-50">
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-4 w-[120px]">Order ID</TableHead>
              {isStaff && <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-3">Vendor</TableHead>}
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-3">Customer</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-3">Items</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-3">Total</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-3">Status</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-3">Date</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-4 text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.length === 0 ? (
              <TableRow>
                <TableCell colSpan={isStaff ? 8 : 7} className="py-20 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <Clock className="h-10 w-10 text-slate-100" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">
                      {searchQuery ? 'No orders match your search' : 'No orders in this category'}
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              paginated.map((order, idx) => (
                <TableRow
                  key={order.id}
                  className={`border-b border-slate-100 hover:bg-primary/5 transition-colors cursor-pointer group ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}
                  onClick={() => onViewDetail(order.id)}
                >
                  <TableCell className="px-4 py-3">
                    <span className="text-xs font-black text-primary tracking-wider">{formatOrderId(order.id)}</span>
                  </TableCell>

                  {isStaff && (
                    <TableCell className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-black text-primary uppercase shrink-0">
                          {(order.vendor_name || 'V')[0]}
                        </div>
                        <span className="text-xs font-medium text-slate-700 truncate max-w-[100px]">{order.vendor_name || '—'}</span>
                      </div>
                    </TableCell>
                  )}

                  <TableCell className="px-3 py-3">
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold text-slate-800">{order.full_name || order.customer_name}</span>
                      <span className="text-[10px] text-slate-400 font-medium">{order.phone}</span>
                    </div>
                  </TableCell>

                  <TableCell className="px-3 py-3">
                    <span className="text-xs text-slate-500 italic line-clamp-1 max-w-[160px]">
                      {order.items?.map(i => i.product_name).join(', ') || '—'}
                    </span>
                  </TableCell>

                  <TableCell className="px-3 py-3">
                    <span className="text-sm font-black text-slate-900">₦{parseFloat(order.total_amount).toLocaleString()}</span>
                  </TableCell>

                  <TableCell className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                    <Select onValueChange={(val) => { onStatusChange(order.id, val); }} value={order.status}>
                      <SelectTrigger
                        className={`h-7 text-[10px] font-black uppercase tracking-widest border rounded-lg px-2.5 w-[110px] focus:ring-0 shadow-none ${STATUS_STYLES[order.status] || 'text-slate-600 bg-slate-50 border-slate-200'}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-100 shadow-xl z-50">
                        {['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].map(s => (
                          <SelectItem key={s} value={s} className="text-xs font-semibold">{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>

                  <TableCell className="px-3 py-3">
                    <span className="text-[10px] text-slate-400 italic font-medium">
                      {new Date(order.created_at).toLocaleDateString()}
                    </span>
                  </TableCell>

                  <TableCell className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-slate-400 hover:text-primary transition-colors"
                        onClick={(e) => { e.stopPropagation(); onViewDetail(order.id); }}
                        title="View details"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-slate-400 hover:text-green-500 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          const msg = `Hi ${order.full_name || order.customer_name}! This is regarding your order ${formatOrderId(order.id)}.`;
                          const phone = order.phone.replace(/\s+/g, '').replace('+', '');
                          window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, '_blank');
                        }}
                        title="WhatsApp"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
          {paginated.length > 0 && (
            <tfoot className="bg-slate-50/80 border-t-2 border-slate-200">
              <TableRow>
                <TableCell colSpan={isStaff ? 4 : 3} className="px-4 py-3 text-[10px] text-slate-500 font-black uppercase tracking-widest text-right">
                  Tab Total
                </TableCell>
                <TableCell className="px-3 py-3 text-sm font-black text-primary">
                  ₦{filtered.reduce((sum, o) => sum + parseFloat(o.total_amount), 0).toLocaleString()}
                </TableCell>
                <TableCell colSpan={3} />
              </TableRow>
            </tfoot>
          )}
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-white">
          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-widest">
            {paginated.length} of {filtered.length} orders
          </span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-7 px-2 text-[10px] rounded-sm border-slate-200 text-slate-500" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>First</Button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(page => (
              <Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-7 w-7 p-0 text-xs rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white' : 'text-slate-500'}`} onClick={() => setCurrentPage(page)}>
                {page}
              </Button>
            ))}
            <Button variant="outline" size="sm" className="h-7 px-2 text-[10px] rounded-sm border-slate-200 text-slate-500" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>Last</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function SubscriptionsTable({ subscriptions }: { subscriptions: Subscription[] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const filtered = subscriptions.filter(s => {
    const q = searchQuery.toLowerCase();
    return (s.vendor_name || '').toLowerCase().includes(q) || (s.plan_name || '').toLowerCase().includes(q);
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  return (
    <div>
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/30">
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
          <Input
            placeholder="Search by vendor or plan..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            className="pl-10 bg-white border-slate-200 h-9 text-xs rounded-xl"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table className="min-w-[700px]">
          <TableHeader>
            <TableRow className="bg-slate-50 hover:bg-slate-50">
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-4 w-[120px]">Sub ID</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-3">Vendor</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-3">Plan</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-3">Payment Status</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-3">Active</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-3">Start Date</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-500 h-10 px-4">Expires</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-20 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <FileText className="h-10 w-10 text-slate-100" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">
                      {searchQuery ? 'No subscriptions match your search' : 'No subscriptions found'}
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              paginated.map((sub, idx) => (
                <TableRow key={sub.id} className={`border-b border-slate-100 hover:bg-slate-50/50 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                  <TableCell className="px-4 py-3">
                    <span className="text-xs font-black text-violet-600 tracking-wider">{formatSubId(sub.id)}</span>
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-violet-100 flex items-center justify-center text-[10px] font-black text-violet-600 uppercase shrink-0">
                        {(sub.vendor_name || 'V')[0]}
                      </div>
                      <span className="text-xs font-medium text-slate-700 truncate max-w-[120px]">{sub.vendor_name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <span className="text-xs font-bold text-slate-700">{sub.plan_name || '—'}</span>
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <Badge className={`text-[9px] font-black uppercase tracking-wider border ${SUB_STATUS_STYLES[sub.payment_status] || 'text-slate-600 bg-slate-50 border-slate-200'}`}>
                      {sub.payment_status}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <div className={`h-2 w-2 rounded-full ${sub.is_active ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                  </TableCell>
                  <TableCell className="px-3 py-3">
                    <span className="text-[10px] text-slate-400 italic">{new Date(sub.start_date).toLocaleDateString()}</span>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <span className="text-[10px] text-slate-400 italic">
                      {sub.end_date ? new Date(sub.end_date).toLocaleDateString() : '—'}
                    </span>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-white">
          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-widest">{filtered.length} subscriptions</span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-7 px-2 text-[10px] rounded-sm border-slate-200 text-slate-500" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>First</Button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(page => (
              <Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-7 w-7 p-0 text-xs rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white' : 'text-slate-500'}`} onClick={() => setCurrentPage(page)}>
                {page}
              </Button>
            ))}
            <Button variant="outline" size="sm" className="h-7 px-2 text-[10px] rounded-sm border-slate-200 text-slate-500" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>Last</Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Orders() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const isStaff = user?.role === 'admin' || user?.is_staff;

  const [ordersList, setOrdersList] = useState<Order[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [subLoading, setSubLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('all');

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiCall('/orders/all/', 'GET');
      setOrdersList(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch orders', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSubscriptions = useCallback(async () => {
    if (!isStaff) return;
    setSubLoading(true);
    try {
      const data = await apiCall('/subscriptions/admin/list/', 'GET');
      setSubscriptions(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to fetch subscriptions', error);
    } finally {
      setSubLoading(false);
    }
  }, [isStaff]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders, location.key]);

  useEffect(() => {
    if (activeTab === 'subscriptions') {
      fetchSubscriptions();
    }
  }, [activeTab, fetchSubscriptions]);

  const handleStatusChange = async (orderId: number, status: string) => {
    try {
      await apiCall(`/orders/${orderId}/status/`, 'PATCH', { status });
      setOrdersList(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
      toast.success(`Order ${formatOrderId(orderId)} → ${status}`);
    } catch (error) {
      toast.error('Failed to update order status');
    }
  };

  const handleViewDetail = (orderId: number) => {
    navigate(`/dashboard/orders/${orderId}`);
  };

  const pendingOrders = ordersList.filter(o => ['Pending', 'Confirmed'].includes(o.status));
  const activeOrders = ordersList.filter(o => ['Shipped', 'Delivered'].includes(o.status));
  const totalRevenue = ordersList.reduce((sum, o) => sum + parseFloat(o.total_amount), 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-[1400px] mx-auto p-4 md:p-0">
      {/* HEADER */}
      <div className="flex flex-col items-center justify-center space-y-3 pt-4">
        <h1 className="text-3xl font-light text-slate-800 tracking-tight">Order Fulfilment</h1>
        <div className="h-[1px] w-full max-w-[600px] bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
      </div>

      {/* STATS ROW */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Orders', value: ordersList.length, color: 'text-primary' },
          { label: 'Pending', value: pendingOrders.length, color: 'text-amber-600' },
          { label: 'Active', value: activeOrders.length, color: 'text-emerald-600' },
          { label: 'Revenue', value: `₦${totalRevenue.toLocaleString()}`, color: 'text-primary', small: true },
        ].map(stat => (
          <Card key={stat.label} className="border-slate-200 shadow-sm">
            <CardContent className="p-4">
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">{stat.label}</p>
              <p className={`${stat.small ? 'text-lg' : 'text-2xl'} font-light ${stat.color} tracking-tight`}>{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* MAIN TABLE CARD */}
      <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
        <CardContent className="p-0">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            {/* Tab bar */}
            <div className="px-5 pt-5 border-b border-slate-100">
              <div className="flex items-center justify-between mb-4">
                <TabsList className="bg-slate-100/50 p-1 rounded-lg h-9">
                  <TabsTrigger value="all" className="rounded-md text-[10px] font-black uppercase tracking-widest px-4 h-7 data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm">
                    All Orders
                  </TabsTrigger>
                  <TabsTrigger value="pending" className="rounded-md text-[10px] font-black uppercase tracking-widest px-4 h-7 data-[state=active]:bg-white data-[state=active]:text-amber-600 data-[state=active]:shadow-sm">
                    Pending
                  </TabsTrigger>
                  <TabsTrigger value="active" className="rounded-md text-[10px] font-black uppercase tracking-widest px-4 h-7 data-[state=active]:bg-white data-[state=active]:text-emerald-600 data-[state=active]:shadow-sm">
                    Active
                  </TabsTrigger>
                  {isStaff && (
                    <TabsTrigger value="subscriptions" className="rounded-md text-[10px] font-black uppercase tracking-widest px-4 h-7 data-[state=active]:bg-white data-[state=active]:text-violet-600 data-[state=active]:shadow-sm">
                      Subscriptions
                    </TabsTrigger>
                  )}
                </TabsList>

                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-slate-400 hover:text-primary rounded-lg"
                  onClick={activeTab === 'subscriptions' ? fetchSubscriptions : fetchOrders}
                  title="Refresh"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            {/* Orders tabs */}
            {['all', 'pending', 'active'].map(tab => {
              const data = tab === 'all' ? ordersList : tab === 'pending' ? pendingOrders : activeOrders;
              return (
                <TabsContent key={tab} value={tab} className="mt-0">
                  {loading ? (
                    <div className="flex items-center justify-center py-20">
                      <Loader2 className="h-6 w-6 animate-spin text-primary opacity-40" />
                    </div>
                  ) : (
                    <OrdersTable
                      orders={data}
                      isStaff={!!isStaff}
                      onStatusChange={handleStatusChange}
                      onViewDetail={handleViewDetail}
                    />
                  )}
                </TabsContent>
              );
            })}

            {/* Subscriptions tab */}
            {isStaff && (
              <TabsContent value="subscriptions" className="mt-0">
                {subLoading ? (
                  <div className="flex items-center justify-center py-20">
                    <Loader2 className="h-6 w-6 animate-spin text-primary opacity-40" />
                  </div>
                ) : (
                  <SubscriptionsTable subscriptions={subscriptions} />
                )}
              </TabsContent>
            )}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
