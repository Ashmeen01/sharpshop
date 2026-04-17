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
  Users
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { apiCall } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';

interface DashboardStats {
  total_revenue: number;
  total_orders: number;
  total_products: number;
  recent_orders: any[];
  low_stock_products: any[];
  vendors?: any[];
}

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

  const statCards = [
    {
      title: 'Total Revenue',
      value: `₦${stats?.total_revenue?.toLocaleString() || '0'}`,
      icon: DollarSign,
      color: 'text-success',
      bg: 'bg-success/10',
    },
    {
      title: 'Orders',
      value: stats?.total_orders || '0',
      icon: ShoppingCart,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      title: 'Products',
      value: stats?.total_products || '0',
      icon: Package,
      color: 'text-warning',
      bg: 'bg-warning/10',
    },
    {
      title: 'Active Trial',
      value: vendorDashboardData?.trial_info?.on_trial ? `${vendorDashboardData.trial_info.days_left} Days` : 'N/A',
      icon: Clock,
      color: 'text-info',
      bg: 'bg-info/10',
      hidden: !vendorDashboardData?.trial_info?.on_trial
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Welcome back, {user?.full_name?.split(' ')?.[0] || 'User'}!</h2>
          <p className="text-muted-foreground mt-1">Here's a premium look at your {user?.is_staff ? 'Master' : ''} Dashboard.</p>
        </div>
        {!user?.is_staff && vendorDashboardData?.trial_info?.on_trial && (
          <div className="px-4 py-2 bg-gradient-to-r from-primary/20 to-primary/5 border border-primary/20 rounded-xl flex items-center gap-3 shadow-sm">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
            </span>
            <span className="text-sm font-bold text-primary italic">Free Trial: {vendorDashboardData.trial_info.days_left} days remaining</span>
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.filter(s => !s.hidden).map((stat) => (
          <Card key={stat.title} className="border-none shadow-md hover:shadow-xl transition-all duration-300 group overflow-hidden relative">
            <div className="absolute top-0 right-0 w-24 h-24 -mr-8 -mt-8 bg-primary/5 rounded-full group-hover:scale-150 transition-transform duration-500" />
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className={`w-12 h-12 rounded-2xl ${stat.bg} flex items-center justify-center transition-transform group-hover:rotate-12`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-3xl font-extrabold tracking-tighter">{stat.value}</p>
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">{stat.title}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Orders Table */}
        <Card className="lg:col-span-2 border-none shadow-md overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/30 pb-4">
            <CardTitle className="text-lg font-bold">Recent Orders</CardTitle>
            <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/5 font-bold" onClick={() => navigate('/dashboard/orders')}>
              View All <ArrowUpRight className="ml-1 w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/10">
                    <th className="text-left py-4 px-6 font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Order ID</th>
                    <th className="text-left py-4 px-6 font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Customer</th>
                    <th className="text-left py-4 px-6 font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Amount</th>
                    <th className="text-center py-4 px-6 font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.recent_orders?.length === 0 ? (
                    <tr><td colSpan={4} className="py-20 text-center text-muted-foreground italic">No orders yet.</td></tr>
                  ) : (
                    stats?.recent_orders?.map((order) => (
                      <tr key={order.id} className="border-b last:border-0 hover:bg-muted/5 transition-colors">
                        <td className="py-4 px-6 font-mono font-bold text-xs text-primary">#ORD-{order.id}</td>
                        <td className="py-4 px-6 font-medium">{order.customer_name}</td>
                        <td className="py-4 px-6 font-extrabold">₦{Number(order.total_amount).toLocaleString()}</td>
                        <td className="py-4 px-6 text-center">
                          <Badge variant="outline" className={`font-bold capitalize shadow-sm ${
                            order.status === 'Delivered' ? 'bg-success/10 text-success border-success/20' : 
                            order.status === 'Pending' ? 'bg-warning/10 text-warning border-warning/20' : 'bg-muted'
                          }`}>
                            {order.status}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Master Admin: Vendor Status List */}
        {user?.is_staff && stats?.vendors && (
          <Card className="lg:col-span-3 border-none shadow-md overflow-hidden mt-8">
            <CardHeader className="bg-muted/30 border-b pb-4">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" /> Vendor Management
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/10">
                      <th className="text-left py-4 px-6 font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Business Name</th>
                      <th className="text-center py-4 px-6 font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Subscription</th>
                      <th className="text-center py-4 px-6 font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Trial Status</th>
                      <th className="text-center py-4 px-6 font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Verification</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.vendors.map((v) => (
                      <tr key={v.id} className="border-b last:border-0 hover:bg-muted/5 transition-colors">
                        <td className="py-4 px-6 font-bold">{v.business_name}</td>
                        <td className="py-4 px-6 text-center">
                          <Badge variant={v.has_subscription ? 'default' : 'secondary'} className={v.has_subscription ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'}>
                            {v.has_subscription ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <Badge variant="outline" className={v.on_trial ? 'text-primary border-primary/20' : 'text-muted-foreground'}>
                            {v.on_trial ? 'On Trial' : 'N/A'}
                          </Badge>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <Badge className={v.is_verified ? 'bg-primary' : 'bg-warning text-warning-foreground'}>
                            {v.is_verified ? 'Verified' : 'Pending'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Sidebar Widgets */}
        <div className="space-y-6">
          <Card className="border-none shadow-md">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-warning" /> Low Stock Alerts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
              {stats?.low_stock_products?.length === 0 ? (
                <p className="text-xs text-muted-foreground italic px-1 text-center py-6">Inventory is well stocked.</p>
              ) : (
                stats?.low_stock_products?.map((product) => (
                  <div key={product.id} className="flex items-center justify-between p-3 rounded-xl bg-orange-50 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/30">
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{product.name}</p>
                      <p className="text-[10px] text-orange-600 dark:text-orange-400 font-bold uppercase tracking-widest">{product.product_code}</p>
                    </div>
                    <Badge variant="destructive" className="h-6 px-2 text-[10px] font-bold rounded-lg shadow-sm">
                      {product.stock_quantity} Left
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-primary to-primary/80 border-none text-primary-foreground shadow-xl overflow-hidden relative">
            <div className="absolute inset-0 bg-white/10 opacity-20 pointer-events-none"></div>
            <CardContent className="p-8 text-center space-y-4">
              <div className="h-12 w-12 bg-white/20 rounded-2xl flex items-center justify-center mx-auto shadow-inner translate-y-[-4px]">
                <BarChart3 className="h-6 w-6" />
              </div>
              <div className="space-y-2">
                <p className="font-extrabold text-xl tracking-tight">Need deep analysis?</p>
                <p className="text-xs text-primary-foreground/80 leading-relaxed">
                  Export full reports to view branch-wise performance and identify seasonal trends.
                </p>
              </div>
              <Button size="sm" variant="secondary" className="w-full font-bold shadow-lg" onClick={() => navigate('/dashboard/reports')}>
                Go to Reports
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
