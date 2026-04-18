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

interface DashboardStats {
  total_revenue: number;
  total_orders: number;
  total_products: number;
  recent_orders: any[];
  low_stock_products: any[];
  vendors?: any[];
}

const COLORS = ['#042D54', '#211', '#0ea5e9', '#f59e0b', '#10b981'];

const mockChartData = [
  { name: 'Mon', revenue: 4000 },
  { name: 'Tue', revenue: 3000 },
  { name: 'Wed', revenue: 2000 },
  { name: 'Thu', revenue: 2780 },
  { name: 'Fri', revenue: 1890 },
  { name: 'Sat', revenue: 2390 },
  { name: 'Sun', revenue: 3490 },
];

export default function Overview() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [vendorDashboardData, setVendorDashboardData] = useState<any>(null);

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

  const statCards = [
    {
      title: isStaff ? 'PLATFORM REVENUE' : 'REVENUE (DAILY)',
      value: `₦${stats?.total_revenue?.toLocaleString() || '0'}`,
      icon: DollarSign,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      title: isStaff ? 'TOTAL ORDERS' : 'ORDERS (DAILY)',
      value: stats?.total_orders || '0',
      icon: ShoppingCart,
      color: 'text-blue-500',
      bg: 'bg-blue-50',
    },
    {
      title: 'PRODUCTS (TOTAL)',
      value: stats?.total_products || '0',
      icon: Package,
      color: 'text-emerald-500',
      bg: 'bg-emerald-50',
    },
    {
      title: isStaff ? 'TOTAL VENDORS' : (vendorDashboardData?.subscription_type === 'Free Trial' ? 'TRIAL DAYS LEFT' : 'SUBSCRIPTION DAYS'),
      value: isStaff ? (stats?.vendors?.length || '0') : `${vendorDashboardData?.days_remaining || 0} Days`,
      icon: isStaff ? Users : Zap,
      color: !isStaff && vendorDashboardData?.days_remaining <= 7 ? 'text-red-500' : 'text-orange-500',
      bg: !isStaff && vendorDashboardData?.days_remaining <= 7 ? 'bg-red-50' : 'bg-orange-50',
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
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{stat.title}</p>
                <p className="text-2xl font-black text-primary tracking-tight">{stat.value}</p>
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
              <CardTitle className="text-lg font-black text-primary">{isStaff ? 'Platform Growth Trends' : 'Store Revenue Trends'}</CardTitle>
              <CardDescription>Visual performance representation.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[350px] pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mockChartData}>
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
                 <CardTitle className="text-sm font-black uppercase tracking-widest text-primary flex items-center gap-2">
                   <VerifiedIcon className="h-4 w-4" /> Vendor Status
                 </CardTitle>
               </CardHeader>
               <CardContent className="space-y-4">
                 <div className="grid grid-cols-2 gap-2">
                   <div className="bg-slate-50 p-3 rounded-xl text-center">
                     <p className="text-[10px] font-bold text-muted-foreground uppercase">Verified</p>
                     <p className="text-xl font-black text-emerald-600">{stats?.vendors?.filter(v => v.is_verified).length || 0}</p>
                   </div>
                   <div className="bg-slate-50 p-3 rounded-xl text-center">
                     <p className="text-[10px] font-bold text-muted-foreground uppercase">Pending</p>
                     <p className="text-xl font-black text-amber-500">{stats?.vendors?.filter(v => !v.is_verified).length || 0}</p>
                   </div>
                 </div>
                 <Button className="w-full font-bold h-10" onClick={() => navigate('/dashboard/vendors')}>
                   Manage All Vendors
                 </Button>
               </CardContent>
             </Card>

             <Card className="border border-border/50 shadow-sm bg-white">
               <CardHeader className="pb-2">
                 <CardTitle className="text-sm font-black uppercase tracking-widest text-primary flex items-center gap-2">
                   <ShieldAlert className="h-4 w-4" /> Security Summary
                 </CardTitle>
               </CardHeader>
               <CardContent className="space-y-3">
                 <div className="flex justify-between items-center text-xs font-bold">
                   <span className="text-muted-foreground">Admin Staff</span>
                   <span className="bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-full">Active</span>
                 </div>
                 <div className="flex justify-between items-center text-xs font-bold">
                   <span className="text-muted-foreground">User Management</span>
                   <span className="text-primary cursor-pointer hover:underline" onClick={() => navigate('/dashboard/users')}>Manage Users</span>
                 </div>
               </CardContent>
             </Card>
          </div>
        ) : (
          <Card className="border border-border/50 shadow-sm bg-white overflow-hidden flex flex-col">
            <CardHeader className="bg-slate-50/50 border-b border-border/50">
              <CardTitle className="text-lg font-black text-primary">Subscription Status</CardTitle>
              <CardDescription>Current plan details.</CardDescription>
            </CardHeader>
            <CardContent className="p-6 flex-1 flex flex-col justify-center items-center text-center space-y-4">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center ${vendorDashboardData?.has_subscription ? 'bg-green-100' : 'bg-amber-100'}`}>
                <Zap className={`h-10 w-10 ${vendorDashboardData?.has_subscription ? 'text-green-600' : 'text-amber-600'}`} />
              </div>
              <div>
                <p className="text-xl font-black text-primary uppercase">{vendorDashboardData?.subscription_type || 'FREE TRIAL'}</p>
                <p className="text-sm font-bold text-muted-foreground">{vendorDashboardData?.has_subscription ? 'Active Premium Plan' : 'Standard Access'}</p>
              </div>
              <div className="w-full bg-slate-50 rounded-2xl p-4 space-y-2">
                <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
                  <span className="text-muted-foreground">Days Remaining</span>
                  <span className={vendorDashboardData?.days_remaining <= 7 ? 'text-red-600' : 'text-primary'}>{vendorDashboardData?.days_remaining} / 30</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className={`h-full ${vendorDashboardData?.days_remaining <= 7 ? 'bg-red-500' : 'bg-primary'}`} style={{ width: `${(vendorDashboardData?.days_remaining / 30) * 100}%` }} />
                </div>
              </div>
              <Button className="w-full bg-primary font-black h-12 shadow-lg" onClick={() => navigate('/dashboard/subscriptions')}>Manage Plan</Button>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* RECENT ORDERS - FOR BOTH */}
        <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 bg-slate-50/50">
            <CardTitle className="text-lg font-black text-primary">{isStaff ? 'Latest Platform Orders' : 'Recent Sales'}</CardTitle>
            <Button variant="link" size="sm" className="text-primary font-bold" onClick={() => navigate('/dashboard/orders')}>
              View All Orders
            </Button>
          </CardHeader>
          <CardContent className="p-4">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50">
                  <TableHead className="font-bold text-slate-500 uppercase text-[10px]">Customer</TableHead>
                  <TableHead className="font-bold text-slate-500 uppercase text-[10px]">Amount</TableHead>
                  <TableHead className="text-center font-bold text-slate-500 uppercase text-[10px]">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats?.recent_orders?.length === 0 ? (
                  <TableRow><TableCell colSpan={3} className="py-20 text-center text-muted-foreground italic border-0">No recent activity.</TableCell></TableRow>
                ) : (
                  stats?.recent_orders?.map((order) => (
                    <TableRow key={order.id} className="hover:bg-slate-50/30 transition-colors">
                      <TableCell className="font-bold text-primary">{order.customer_name}</TableCell>
                      <TableCell className="font-black">₦{Number(order.total_amount).toLocaleString()}</TableCell>
                      <TableCell className="text-center">
                        <Badge className={`font-bold capitalize ${order.status === 'Delivered' ? 'bg-emerald-500' : order.status === 'Pending' ? 'bg-amber-500' : 'bg-slate-400'}`}>
                          {order.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* ADMIN VENDOR LIST OR VENDOR CHAT */}
        {isStaff ? (
          <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 bg-slate-50/50">
              <CardTitle className="text-lg font-black text-primary">Vendor Management</CardTitle>
              <Button variant="link" size="sm" className="text-primary font-bold" onClick={() => navigate('/dashboard/vendors')}>
                Manage Vendors
              </Button>
            </CardHeader>
            <CardContent className="p-4">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50">
                    <TableHead className="font-bold text-slate-500 uppercase text-[10px]">Business Name</TableHead>
                    <TableHead className="font-bold text-slate-500 uppercase text-[10px]">Plan</TableHead>
                    <TableHead className="text-center font-bold text-slate-500 uppercase text-[10px]">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats?.vendors?.slice(0, 5).map((vendor) => (
                    <TableRow key={vendor.id} className="hover:bg-slate-50/30">
                      <TableCell className="font-bold text-primary">{vendor.business_name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px] uppercase font-bold">
                          {vendor.subscription_type === 'Free Trial' || !vendor.has_subscription ? 'FREE' : 'PAID'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={`font-bold ${vendor.is_verified ? 'bg-blue-500' : 'bg-amber-500'}`}>
                          {vendor.is_verified ? 'Verified' : 'Pending'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ) : (
          <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 bg-slate-50/50">
              <CardTitle className="text-lg font-black text-primary">Customer Support Chat</CardTitle>
              <Button variant="ghost" size="icon" className="text-primary">
                <MessageSquare className="w-5 h-5" />
              </Button>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-start gap-4 p-3 rounded-2xl hover:bg-slate-50 transition-colors cursor-pointer group">
                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center shrink-0 border border-border">
                      <Users className="w-6 h-6 text-slate-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-bold text-primary">Customer #{1024 + i}</p>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">12m ago</span>
                      </div>
                      <p className="text-sm text-muted-foreground truncate font-medium">
                        Hello, I would like to inquire about my order #ORD-00{i}...
                      </p>
                    </div>
                  </div>
                ))}
                <Button className="w-full bg-primary hover:bg-primary/90 font-black h-12" onClick={() => navigate('/dashboard/chats')}>
                  GO TO CHAT CENTER
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
