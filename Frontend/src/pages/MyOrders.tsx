import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  Search, Package, Star, User, Ticket, Wallet, Store, 
  History, MapPin, ShieldCheck, Key, Bell, ChevronRight, 
  ChevronDown, MessageSquare, LayoutDashboard, ShoppingBag,
  Filter, ArrowUpDown, Calendar, ExternalLink
} from 'lucide-react';
import { apiCall } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { ReviewModal } from '@/components/products/ReviewModal';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface OrderItem {
  product: number;
  product_name: string;
  product_image: string;
  quantity: number;
  price: string;
  size?: string;
  color?: string;
}

interface Order {
  id: string | number;
  status: string;
  created_at: string;
  total_amount: string;
  items: OrderItem[];
}

const sidebarItems = [
  { id: 'orders', label: 'My Orders', icon: ShoppingBag, active: true },
  { id: 'reviews', label: 'My Reviews', icon: Star },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'coupons', label: 'Offers', icon: Ticket },
  { id: 'credit', label: 'Wallet', icon: Wallet },
  { id: 'history', label: 'History', icon: History },
  { id: 'addresses', label: 'Addresses', icon: MapPin },
  { id: 'security', label: 'Security', icon: ShieldCheck },
  { id: 'notifications', label: 'Inbox', icon: Bell },
];

export default function MyOrders() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('All');
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviewedProductIds, setReviewedProductIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(10);
  
  // Review Modal State
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [productToReview, setProductToReview] = useState<{ id: number; name: string } | null>(null);

  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setVisibleCount(10);
  }, [activeTab, searchQuery]);

  const fetchOrders = useCallback(async () => {
    try {
      const [ordersData, reviewedData] = await Promise.all([
        apiCall('/orders/my-orders/', 'GET'),
        apiCall('/products/reviews/my-reviews/', 'GET')
      ]);
      setOrders(ordersData);
      setReviewedProductIds(reviewedData);
    } catch (error) {
      console.error('Failed to fetch orders or reviews', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return; // Wait for auth to finish loading
    if (user === null) {
      setLoading(false);
      navigate('/signin');
    } else {
      fetchOrders();
    }
  }, [user, authLoading, fetchOrders, navigate]);

  const handleOpenReview = useCallback((product: { id: number; name: string }) => {
    setProductToReview(product);
    setReviewModalOpen(true);
  }, []);

  // Refactored useEffect to handle auto-review
  useEffect(() => {
    if (user && orders.length > 0 && reviewedProductIds.length >= 0) {
       const params = new URLSearchParams(window.location.search);
       if (params.get('review') === 'true') {
         // Find first product that hasn't been reviewed
         for (const order of orders) {
           for (const item of order.items) {
             if (!reviewedProductIds.includes(item.product)) {
               handleOpenReview({ id: item.product, name: item.product_name });
               // Remove param to avoid re-opening
               navigate(window.location.pathname, { replace: true });
               return;
             }
           }
         }
       }
    }
  }, [user, orders, reviewedProductIds, navigate, handleOpenReview]);

  const filteredOrders = (Array.isArray(orders) ? orders : [])
    .filter(o => {
      if (activeTab === 'All') return true;
      if (activeTab === 'Collected') return o.status === 'Processing' || o.status === 'Shipped' || o.status === 'Collected';
      if (activeTab === 'Delivered') return o.status === 'Delivered';
      return o.status === activeTab;
    })
    .filter(o =>
      (o.id?.toString() || '').includes(searchQuery.toLowerCase()) ||
      o.items?.some((i) => (i.product_name?.toLowerCase() || '').includes(searchQuery.toLowerCase()))
    );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Delivered':
        return <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none font-medium px-3 py-1 rounded-full text-[10px] uppercase tracking-wider">Delivered</Badge>;
      case 'Shipped':
      case 'Collected':
      case 'Processing':
        return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-none font-medium px-3 py-1 rounded-full text-[10px] uppercase tracking-wider">Collected</Badge>;
      case 'Pending':
        return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-none font-medium px-3 py-1 rounded-full text-[10px] uppercase tracking-wider">Pending</Badge>;
      default:
        return <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100 border-none font-medium px-3 py-1 rounded-full text-[10px] uppercase tracking-wider">{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-outfit bg-white selection:bg-primary/10">
      <MasterNavbar />
      
      <main className="flex-1">
        {/* Hero Header */}
        <div className="bg-slate-50 border-b border-slate-100">
            <div className="container-main py-12">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="space-y-1">
                        <h1 className="text-4xl font-medium text-slate-900 tracking-tight">Order Ledger</h1>
                        <p className="text-slate-500 font-medium text-lg">Detailed history of your marketplace interactions.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="bg-white px-4 py-2 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-2">
                            <ShoppingBag className="h-4 w-4 text-primary" />
                            <span className="text-sm font-medium text-slate-900">{orders.length} Total</span>
                        </div>
                        <div className="bg-white px-4 py-2 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-slate-400" />
                            <span className="text-sm font-medium text-slate-900">2026 Archive</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div className="container-main py-10">
          <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-12">
            {/* Minimalist Sidebar */}
            <aside className="hidden lg:block space-y-1">
              <p className="text-[10px] font-medium text-slate-400 uppercase tracking-[0.2em] mb-4 ml-4">Personal Hub</p>
              {sidebarItems.map((item) => (
                <div 
                  key={item.id}
                  className={cn(
                    "flex items-center gap-4 px-4 py-3 rounded-2xl transition-all cursor-pointer group",
                    item.active 
                      ? "bg-primary text-white shadow-lg shadow-primary/20" 
                      : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                  )}
                >
                  <item.icon className={cn(
                    "h-5 w-5",
                    item.active ? "text-white" : "text-slate-400 group-hover:text-primary transition-colors"
                  )} />
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
              ))}
            </aside>

            {/* Premium Table Content */}
            <div className="space-y-8">
              {/* Controls */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-50/50 p-4 rounded-[2rem] border border-slate-100">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-auto">
                  <TabsList className="bg-white rounded-2xl p-1 shadow-sm border border-slate-100">
                    {['All', 'Collected', 'Delivered'].map(tab => (
                      <TabsTrigger 
                        key={tab} 
                        value={tab}
                        className="rounded-xl px-6 py-2 text-xs font-medium uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-white transition-all"
                      >
                        {tab}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>

                <div className="relative w-full md:w-80">
                  <Input 
                    placeholder="Search by Order ID or Product Name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-12 pr-4 h-12 bg-white border-none rounded-2xl text-sm font-medium focus-visible:ring-primary/20 shadow-sm"
                  />
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300" />
                </div>
              </div>

              {/* Table Visualization */}
              <div className="bg-white rounded-[2rem] border border-slate-100 overflow-hidden shadow-xl shadow-slate-100">
                <Table>
                  <TableHeader className="bg-slate-50/50">
                    <TableRow className="hover:bg-transparent border-none">
                      <TableHead className="w-[120px] font-medium text-[10px] uppercase tracking-widest text-slate-400 pl-8">Order ID</TableHead>
                      <TableHead className="font-medium text-[10px] uppercase tracking-widest text-slate-400">Inventory & Details</TableHead>
                      <TableHead className="font-medium text-[10px] uppercase tracking-widest text-slate-400">Timeline</TableHead>
                      <TableHead className="font-medium text-[10px] uppercase tracking-widest text-slate-400">Fulfillment</TableHead>
                      <TableHead className="font-medium text-[10px] uppercase tracking-widest text-slate-400 text-right pr-8">Valuation</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="h-64 text-center">
                          <div className="flex flex-col items-center gap-4">
                            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                            <p className="text-slate-400 font-medium uppercase tracking-widest text-[10px]">Synchronizing Ledger...</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : filteredOrders.length > 0 ? (
                      filteredOrders.slice(0, visibleCount).map((order) => (
                        <TableRow key={order.id} className="group hover:bg-slate-50/30 transition-colors border-slate-50">
                          <TableCell className="pl-8">
                            <span className="text-xs font-medium text-slate-400 tabular-nums">#ORD-{order.id}</span>
                          </TableCell>
                          <TableCell className="py-6">
                            <div className="flex items-center gap-4">
                              <div className="flex -space-x-4">
                                {order.items.slice(0, 3).map((item, i) => (
                                  <div key={i} className="w-12 h-12 rounded-xl border-2 border-white overflow-hidden shadow-sm bg-white">
                                    <img src={item.product_image || '/placeholder.png'} className="w-full h-full object-cover" alt="" />
                                  </div>
                                ))}
                                {order.items.length > 3 && (
                                  <div className="w-12 h-12 rounded-xl border-2 border-white bg-slate-900 flex items-center justify-center shadow-sm">
                                    <span className="text-[10px] font-medium text-white">+{order.items.length - 3}</span>
                                  </div>
                                )}
                              </div>
                              <div className="space-y-0.5">
                                <p className="text-sm font-medium text-slate-900 truncate max-w-[200px]">{order.items[0].product_name}</p>
                                <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">{order.items.length} Product{order.items.length > 1 ? 's' : ''}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                                <span className="text-xs font-medium text-slate-700">{new Date(order.created_at).toLocaleDateString('en-US', { day: '2-digit', month: 'short' })}</span>
                                <span className="text-[10px] font-medium text-slate-400">{new Date(order.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(order.status)}
                          </TableCell>
                          <TableCell className="text-right pr-8">
                            <div className="flex flex-col items-end gap-2">
                                <span className="text-sm font-medium text-slate-900 tabular-nums">₦{parseFloat(order.total_amount).toLocaleString()}</span>
                                <div className="flex gap-2">
                                  {order.items.map((item) => (
                                    !reviewedProductIds.includes(item.product) && (
                                      <Button 
                                        key={item.product}
                                        variant="outline" 
                                        size="sm" 
                                        className="h-8 rounded-lg text-[10px] font-medium uppercase tracking-widest text-amber-600 border-amber-200 hover:bg-amber-50 hover:text-amber-700 px-3 flex items-center gap-2"
                                        onClick={() => handleOpenReview({ id: item.product, name: item.product_name })}
                                      >
                                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" /> 
                                          Review {order.items.length > 1 ? `(${item.product_name.slice(0, 10)}...)` : ''}
                                      </Button>
                                    )
                                  ))}
                                  <Button variant="ghost" size="sm" className="h-8 rounded-lg text-[10px] font-medium uppercase tracking-widest text-primary hover:text-primary hover:bg-primary/10 px-3">
                                      Track <ExternalLink className="ml-2 h-3 w-3" />
                                  </Button>
                                </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="h-64 text-center">
                            <div className="flex flex-col items-center gap-4">
                                <ShoppingBag className="h-12 w-12 text-slate-200" />
                                <div>
                                    <p className="text-slate-900 font-medium">No Records Found</p>
                                    <p className="text-slate-400 text-xs font-medium">Your order ledger is currently empty for this filter.</p>
                                </div>
                                <Button onClick={() => navigate('/')} className="rounded-xl h-10 px-6 font-medium text-xs uppercase tracking-widest mt-2">Start Shopping</Button>
                            </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Load More Visualizer */}
              {filteredOrders.length > visibleCount && (
                <div className="flex justify-center pt-4">
                  <Button 
                    onClick={() => setVisibleCount(prev => prev + 10)}
                    className="group relative h-14 px-12 bg-white text-slate-900 border-2 border-slate-100 rounded-3xl font-medium uppercase tracking-[0.2em] text-[10px] hover:bg-primary hover:text-white hover:border-primary transition-all shadow-xl shadow-slate-200/50"
                  >
                    Load More Entries
                    <ChevronDown className="ml-3 h-4 w-4 transition-transform group-hover:translate-y-1" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Review Modal */}
      {productToReview && (
        <ReviewModal
          product={productToReview}
          isOpen={reviewModalOpen}
          onClose={() => setReviewModalOpen(false)}
          onSuccess={fetchOrders}
        />
      )}

      {/* Modern Floating Support */}
      <div className="fixed right-8 bottom-8 flex flex-col gap-4 z-50">
        <div className="bg-white p-2 rounded-[2rem] shadow-2xl border border-slate-100 flex flex-col gap-2">
            <Button size="icon" className="h-14 w-14 rounded-full bg-slate-50 text-slate-600 hover:bg-primary hover:text-white transition-all shadow-sm">
                <MessageSquare className="h-6 w-6" />
            </Button>
            <Button size="icon" className="h-14 w-14 rounded-full bg-slate-50 text-slate-600 hover:bg-emerald-500 hover:text-white transition-all shadow-sm">
                <LayoutDashboard className="h-6 w-6" />
            </Button>
        </div>
      </div>

      <Footer />
    </div>
  );
}
