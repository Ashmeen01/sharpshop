import { useEffect, useState } from 'react';
import {
  TrendingUp,
  Users,
  ShoppingCart,
  DollarSign,
  Eye,
  BarChart3,
  RefreshCw,
  ArrowUpRight,
  Award,
  Activity,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiCall } from '@/lib/api';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

interface TimeMetric {
  today: number;
  week: number;
  month: number;
  total: number;
}

interface BestSeller {
  name: string;
  type: string;
  qty: number;
  revenue: number;
}

interface ChartPoint {
  name: string;
  visitors: number;
  orders: number;
  online_orders: number;
  shop_orders: number;
  date: string;
}

interface AnalyticsData {
  revenue: TimeMetric;
  orders: TimeMetric;
  visitors: TimeMetric;
  conversion_rate: TimeMetric;
  best_sellers_qty: BestSeller[];
  best_sellers_revenue: BestSeller[];
  chart_data: ChartPoint[];
}

type Period = 'today' | 'week' | 'month' | 'total';

const PERIOD_LABELS: Record<Period, string> = {
  today: "Today",
  week: "This Week",
  month: "This Month",
  total: "All Time",
};

export default function VendorAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>('week');

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await apiCall('/vendors/dashboard/analytics/', 'GET');
      setData(res);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm font-medium text-muted-foreground animate-pulse tracking-widest uppercase">Loading Analytics...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="h-[60vh] flex items-center justify-center text-center">
        <div className="space-y-4">
          <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto" />
          <p className="text-muted-foreground font-medium">Unable to load analytics data.</p>
          <Button onClick={fetchData} variant="outline">Retry</Button>
        </div>
      </div>
    );
  }

  const fmt = (n: number) => `₦${n.toLocaleString()}`;
  const fmtPct = (n: number) => `${n.toFixed(1)}%`;

  const statCards = [
    {
      title: 'Revenue',
      value: fmt(data.revenue[period]),
      icon: DollarSign,
      color: 'text-primary',
      bg: 'bg-primary/10',
      gradient: 'from-primary/5 to-transparent',
    },
    {
      title: 'Orders',
      value: data.orders[period].toLocaleString(),
      icon: ShoppingCart,
      color: 'text-blue-500',
      bg: 'bg-blue-50',
      gradient: 'from-blue-50/50 to-transparent',
    },
    {
      title: 'Visitors',
      value: data.visitors[period].toLocaleString(),
      icon: Eye,
      color: 'text-violet-500',
      bg: 'bg-violet-50',
      gradient: 'from-violet-50/50 to-transparent',
    },
    {
      title: 'Conversion Rate',
      value: fmtPct(data.conversion_rate[period]),
      icon: TrendingUp,
      color: 'text-emerald-500',
      bg: 'bg-emerald-50',
      gradient: 'from-emerald-50/50 to-transparent',
    },
  ];

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-primary tracking-tight flex items-center gap-2">
            <Activity className="h-6 w-6" />
            Business Analytics
          </h1>
          <p className="text-sm text-muted-foreground mt-1 font-medium">
            Insights into your store's performance across all channels.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Period Selector */}
          <div className="flex bg-slate-100 rounded-xl p-1 gap-1">
            {(Object.keys(PERIOD_LABELS) as Period[]).map(p => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 ${
                  period === p
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
          <Button variant="outline" size="icon" onClick={fetchData} className="h-9 w-9">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((stat) => (
          <Card
            key={stat.title}
            className={`border border-border/50 shadow-sm bg-gradient-to-br ${stat.gradient} bg-white hover:shadow-lg transition-all duration-300 group`}
          >
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-11 h-11 rounded-xl ${stat.bg} flex items-center justify-center shrink-0`}>
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground/30 group-hover:text-primary transition-colors" />
              </div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{stat.title}</p>
              <p className="text-2xl font-semibold text-primary tracking-tight mt-1">{stat.value}</p>
              <p className="text-[10px] text-muted-foreground mt-1">{PERIOD_LABELS[period]}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity Chart */}
        <Card className="lg:col-span-2 border border-border/50 shadow-sm bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-base font-semibold text-primary">Traffic & Orders</CardTitle>
              <CardDescription className="text-xs">Last 7 days — visitors vs orders</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[300px] pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.chart_data} margin={{ top: 5, right: 20, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradVisitors" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradOrders" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} dy={8} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '12px' }} />
                <Area type="monotone" dataKey="visitors" name="Visitors" stroke="#7c3aed" strokeWidth={2} fill="url(#gradVisitors)" dot={false} />
                <Area type="monotone" dataKey="orders" name="Orders" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#gradOrders)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Order Split */}
        <Card className="border border-border/50 shadow-sm bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold text-primary">Order Channels</CardTitle>
            <CardDescription className="text-xs">Online vs In-Shop last 7 days</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px] pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.chart_data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} dy={8} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '12px' }} />
                <Bar dataKey="online_orders" name="E-Shop" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="shop_orders" name="In-Shop" fill="#7c3aed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Best Sellers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top by Quantity */}
        <Card className="border border-border/50 shadow-sm bg-white">
          <CardHeader className="flex flex-row items-center gap-2 pb-3">
            <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
              <Award className="h-4 w-4 text-primary" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold text-primary">Top by Units Sold</CardTitle>
              <CardDescription className="text-xs">Best sellers ranked by quantity</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/70 hover:bg-slate-50/70">
                  <TableHead className="pl-6 text-xs font-semibold uppercase text-muted-foreground">#</TableHead>
                  <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Product</TableHead>
                  <TableHead className="text-xs font-semibold uppercase text-muted-foreground text-center">Type</TableHead>
                  <TableHead className="text-xs font-semibold uppercase text-muted-foreground text-right pr-6">Units</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.best_sellers_qty.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground text-sm">
                      No sales data available yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.best_sellers_qty.map((item, idx) => (
                    <TableRow key={idx} className="hover:bg-slate-50/50">
                      <TableCell className="pl-6 font-bold text-muted-foreground text-sm w-8">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}`}
                      </TableCell>
                      <TableCell className="font-medium text-sm text-foreground max-w-[160px] truncate">{item.name}</TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="secondary"
                          className={`text-[10px] font-medium ${item.type === 'Online Product' ? 'bg-primary/10 text-primary' : 'bg-violet-100 text-violet-700'}`}
                        >
                          {item.type === 'Online Product' ? 'Online' : 'In-Shop'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right pr-6 font-semibold text-sm text-primary">{item.qty.toLocaleString()}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Top by Revenue */}
        <Card className="border border-border/50 shadow-sm bg-white">
          <CardHeader className="flex flex-row items-center gap-2 pb-3">
            <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
              <DollarSign className="h-4 w-4 text-emerald-600" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold text-primary">Top by Revenue</CardTitle>
              <CardDescription className="text-xs">Best sellers ranked by earnings</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/70 hover:bg-slate-50/70">
                  <TableHead className="pl-6 text-xs font-semibold uppercase text-muted-foreground">#</TableHead>
                  <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Product</TableHead>
                  <TableHead className="text-xs font-semibold uppercase text-muted-foreground text-center">Type</TableHead>
                  <TableHead className="text-xs font-semibold uppercase text-muted-foreground text-right pr-6">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.best_sellers_revenue.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground text-sm">
                      No revenue data available yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  data.best_sellers_revenue.map((item, idx) => (
                    <TableRow key={idx} className="hover:bg-slate-50/50">
                      <TableCell className="pl-6 font-bold text-muted-foreground text-sm w-8">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}`}
                      </TableCell>
                      <TableCell className="font-medium text-sm text-foreground max-w-[160px] truncate">{item.name}</TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="secondary"
                          className={`text-[10px] font-medium ${item.type === 'Online Product' ? 'bg-primary/10 text-primary' : 'bg-violet-100 text-violet-700'}`}
                        >
                          {item.type === 'Online Product' ? 'Online' : 'In-Shop'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right pr-6 font-semibold text-sm text-emerald-600">{fmt(item.revenue)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Conversion Rate Breakdown */}
      <Card className="border border-border/50 shadow-sm bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users className="h-4 w-4 text-blue-600" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold text-primary">Conversion Rate Breakdown</CardTitle>
              <CardDescription className="text-xs">Percentage of visitors who placed an order</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {(Object.keys(PERIOD_LABELS) as Period[]).map(p => {
              const rate = data.conversion_rate[p];
              const isSelected = p === period;
              return (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`p-4 rounded-2xl text-left transition-all duration-200 border-2 ${
                    isSelected
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-transparent bg-slate-50 hover:border-primary/30'
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{PERIOD_LABELS[p]}</p>
                  <p className={`text-2xl font-semibold mt-1 ${isSelected ? 'text-primary' : 'text-foreground'}`}>
                    {fmtPct(rate)}
                  </p>
                  <div className="mt-2 w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${isSelected ? 'bg-primary' : 'bg-slate-400'}`}
                      style={{ width: `${Math.min(rate * 5, 100)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
