import { useEffect, useState, useCallback } from 'react';
import { 
  Package, 
  ShoppingCart, 
  DollarSign, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight,
  AlertTriangle,
  FileText,
  BarChart3,
  Wallet,
  Clock,
  Users,
  MessageSquare,
  Search,
  Zap,
  ShieldCheck,
  AlertCircle,
  ShieldAlert,
  Store,
  UserPlus,
  ShieldCheck as VerifiedIcon
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiCall } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';

interface RecentOrder {
  id: number;
  customer_name: string;
  total_amount: string | number;
  status: string;
}

interface DashboardVendor {
  id: number;
  business_name: string;
  is_verified: boolean;
  subscription_type: string;
  has_subscription: boolean;
}

interface Product {
  id: number;
  name: string;
  quantity: number;
  price: string;
  category_name: string;
  images: string[];
}

interface DashboardStats {
  total_revenue: number;
  total_orders: number;
  total_payments: number;
  total_products: number;
  revenue_chart: { name: string; revenue: number }[];
  recent_orders: RecentOrder[];
  low_stock_products: Product[];
  vendors?: DashboardVendor[];
}

interface VendorDashboardData {
  is_staff: boolean;
  subscription_type: string;
  days_remaining: number;
  has_subscription: boolean;
}

const COLORS = ['#042D54', '#211', '#0ea5e9', '#f59e0b', '#10b981'];

export default function Overview() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [vendorDashboardData, setVendorDashboardData] = useState<VendorDashboardData | null>(null);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, statusData] = await Promise.all([
        apiCall('/vendors/dashboard/stats/', 'GET'),
        apiCall('/vendors/dashboard/', 'GET')
      ]);
      setStats(statsData);
      setVendorDashboardData(statusData);
    } catch (err) {
      console.error("Dashboard data fetch error", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const isStaff = vendorDashboardData?.is_staff;
  const isEshopEnabled = user?.ecommerce_enabled !== false;
  const isInventoryEnabled = user?.inventory_enabled !== false;

  const statCards = [
    {
      title: isStaff ? 'PLATFORM REVENUE (DAILY)' : 'REVENUE (DAILY)',
      value: `₦${stats?.total_revenue?.toLocaleString() || '0'}`,
      icon: DollarSign,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      title: isStaff ? 'TOTAL ORDERS (DAILY)' : (isEshopEnabled ? 'ORDERS (DAILY)' : 'SALES (DAILY)'),
      value: stats?.total_orders || '0',
      icon: ShoppingCart,
      color: 'text-blue-500',
      bg: 'bg-blue-50',
    },
    {
      title: isStaff ? 'PLATFORM PAYMENTS (DAILY)' : 'PAYMENTS (DAILY)',
      value: `₦${stats?.total_payments?.toLocaleString() || '0'}`,
      icon: Wallet,
      color: 'text-emerald-500',
      bg: 'bg-emerald-50',
    },
    {
      title: isStaff ? 'TOTAL VENDORS' : (!isEshopEnabled ? 'PRODUCTS IN STOCK' : (vendorDashboardData?.subscription_type === 'Free Trial' ? 'TRIAL DAYS LEFT' : 'SUBSCRIPTION DAYS')),
      value: isStaff ? (stats?.vendors?.length || '0') : (!isEshopEnabled ? `${stats?.total_products || '0'}` : `${vendorDashboardData?.days_remaining || 0} Days`),
      icon: isStaff ? Users : (!isEshopEnabled ? Package : Zap),
      color: (!isStaff && isEshopEnabled && vendorDashboardData?.days_remaining <= 7) ? 'text-red-500' : 'text-orange-500',
      bg: (!isStaff && isEshopEnabled && vendorDashboardData?.days_remaining <= 7) ? 'bg-red-50' : 'bg-orange-50',
    },
  ];

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat) => (
          <Card key={stat.title} className="border border-border/50 shadow-sm bg-white hover:shadow-md transition-all duration-300">
            <CardContent className="p-6 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest">{stat.title}</p>
                <p className="text-2xl font-medium text-primary tracking-tight">{stat.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Area Chart */}
        <Card className="lg:col-span-2 border border-border/50 shadow-sm bg-white">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg font-medium text-primary">{isStaff ? 'Platform Growth Trends' : 'Store Revenue Trends'}</CardTitle>
              <CardDescription>Visual performance representation.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[350px] pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.revenue_chart || []}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748B', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748B', fontSize: 12}} tickFormatter={(value) => `₦${value/1000}k`} />
                <Tooltip contentStyle={{borderRadius: '12px', border: 'none'}} />
                <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* ADMIN SIDEBAR PREVIEW - VENDORS & USERS */}
        {isStaff ? (
          <div className="space-y-6">
             <Card className="border border-border/50 shadow-sm bg-white">
               <CardHeader className="pb-2">
                 <CardTitle className="text-sm font-medium uppercase tracking-widest text-primary flex items-center gap-2">
                   <VerifiedIcon className="h-4 w-4" /> Vendor Status
                 </CardTitle>
               </CardHeader>
               <CardContent className="space-y-4">
                 <div className="grid grid-cols-2 gap-2">
                   <div className="bg-slate-50 p-3 rounded-xl text-center">
                     <p className="text-[10px] font-medium text-muted-foreground uppercase">Verified</p>
                     <p className="text-xl font-medium text-emerald-600">{stats?.vendors?.filter(v => v.is_verified).length || 0}</p>
                   </div>
                   <div className="bg-slate-50 p-3 rounded-xl text-center">
                     <p className="text-[10px] font-medium text-muted-foreground uppercase">Pending</p>
                     <p className="text-xl font-medium text-amber-500">{stats?.vendors?.filter(v => !v.is_verified).length || 0}</p>
                   </div>
                 </div>
                 <Button className="w-full font-medium h-10" onClick={() => navigate('/dashboard/vendors')}>
                   Manage All Vendors
                 </Button>
               </CardContent>
             </Card>

             <Card className="border border-border/50 shadow-sm bg-white">
               <CardHeader className="pb-2">
                 <CardTitle className="text-sm font-medium uppercase tracking-widest text-primary flex items-center gap-2">
                   <ShieldAlert className="h-4 w-4" /> Security Summary
                 </CardTitle>
               </CardHeader>
               <CardContent className="space-y-3">
                 <div className="flex justify-between items-center text-xs font-medium">
                   <span className="text-muted-foreground">Admin Staff</span>
                   <span className="bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full">Active</span>
                 </div>
                 <div className="flex justify-between items-center text-xs font-medium">
                   <span className="text-muted-foreground">User Management</span>
                   <span className="text-primary cursor-pointer hover:underline" onClick={() => navigate('/dashboard/users')}>Manage Users</span>
                 </div>
               </CardContent>
             </Card>
          </div>
        ) : (
          isEshopEnabled ? (
            <Card className="border border-border/50 shadow-sm bg-white overflow-hidden flex flex-col">
              <CardHeader className="bg-slate-50/50 border-b border-border/50">
                <CardTitle className="text-lg font-medium text-primary">Subscription Status</CardTitle>
                <CardDescription>Current plan details.</CardDescription>
              </CardHeader>
              <CardContent className="p-6 flex-1 flex flex-col justify-center items-center text-center space-y-4">
                <div className={`w-20 h-20 rounded-full flex items-center justify-center ${vendorDashboardData?.has_subscription ? 'bg-green-100' : 'bg-amber-100'}`}>
                  <Zap className={`h-10 w-10 ${vendorDashboardData?.has_subscription ? 'text-green-600' : 'text-amber-600'}`} />
                </div>
                <div>
                  <p className="text-xl font-medium text-primary uppercase">{vendorDashboardData?.subscription_type || 'FREE TRIAL'}</p>
                  <p className="text-sm font-medium text-muted-foreground">{vendorDashboardData?.has_subscription ? 'Active Standard Plan' : 'Standard Access'}</p>
                </div>
                <div className="w-full bg-slate-50 rounded-2xl p-4 space-y-2">
                  <div className="flex justify-between text-xs font-medium uppercase tracking-wider">
                    <span className="text-muted-foreground">Days Remaining</span>
                    <span className={vendorDashboardData?.days_remaining <= 7 ? 'text-red-600' : 'text-primary'}>{vendorDashboardData?.days_remaining} / 30</span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div className={`h-full ${vendorDashboardData?.days_remaining <= 7 ? 'bg-red-500' : 'bg-primary'}`} style={{ width: `${(vendorDashboardData?.days_remaining / 30) * 100}%` }} />
                  </div>
                </div>
                <Button className="w-full bg-primary font-medium h-12 shadow-lg" onClick={() => navigate('/dashboard/subscriptions')}>Manage Plan</Button>
              </CardContent>
            </Card>
          ) : (
            <Card className="border border-border/50 shadow-sm bg-white overflow-hidden flex flex-col">
              <CardHeader className="bg-slate-50/50 border-b border-border/50">
                <CardTitle className="text-lg font-medium text-primary">Inventory Status</CardTitle>
                <CardDescription>Your stock levels.</CardDescription>
              </CardHeader>
              <CardContent className="p-6 flex-1 flex flex-col justify-center items-center text-center space-y-4">
                <div className="w-20 h-20 rounded-full flex items-center justify-center bg-blue-100">
                  <Package className="h-10 w-10 text-blue-600" />
                </div>
                <div>
                  <p className="text-xl font-medium text-primary uppercase">ACTIVE</p>
                  <p className="text-sm font-medium text-muted-foreground">{stats?.total_products || 0} items tracked</p>
                </div>
                <Button className="w-full bg-primary font-medium h-12 shadow-lg" onClick={() => navigate('/dashboard/items')}>Manage Inventory</Button>
              </CardContent>
            </Card>
          )
        )}
      </div>

    </div>
  );
}
