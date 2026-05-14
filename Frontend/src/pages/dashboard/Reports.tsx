import { useEffect, useState, useCallback } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  ShoppingCart, 
  Package, 
  ArrowUpRight, 
  ArrowDownRight,
  Download,
  Calendar,
  Users,
  PieChart as PieChartIcon,
  BarChart3,
  FileText,
  Wallet,
  Clock,
  AlertCircle,
  AlertTriangle,
  LayoutGrid
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { apiCall } from '@/lib/api';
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
  Legend,
  BarChart,
  Bar
} from 'recharts';

type ReportTab = 'overview' | 'revenue' | 'profit' | 'inventory' | 'suppliers';

const COLORS = [
  '#6366f1', // Indigo
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#ef4444', // Rose
  '#8b5cf6', // Violet
  '#06b6d4', // Cyan
  '#f43f5e', // Rose-vibrant
  '#14b8a6', // Teal
];

const formatCurrency = (amount: number) => {
  const isNegative = amount < 0;
  const absoluteAmount = Math.abs(amount).toLocaleString(undefined, { minimumFractionDigits: 2 });
  return `${isNegative ? '-' : ''}₦${absoluteAmount}`;
};

export default function Reports() {
  const [activeTab, setActiveTab] = useState<ReportTab>('overview');
  const [range, setRange] = useState('30');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  const fetchReportData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await apiCall(`/reports/dashboard/?range=${range}`, 'GET');
      setData(result);
    } catch (error) {
      console.error('Failed to fetch reports:', error);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    fetchReportData();
  }, [fetchReportData]);

  if (loading && !data) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }


  const statsCards = [
    {
      title: 'TOTAL REVENUE',
      value: formatCurrency(Number(data?.revenue?.total_revenue || 0)),
      icon: DollarSign,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      title: 'GROSS PROFIT (MARGIN)',
      value: formatCurrency(Number(data?.profit?.gross_profit || 0)),
      icon: TrendingUp,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      title: 'TOTAL EXPENSES',
      value: formatCurrency(Number(data?.profit?.expenses || 0)),
      icon: Clock,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      title: 'NET PROFIT',
      value: formatCurrency(Number(data?.profit?.net_profit || 0)),
      icon: Wallet,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    }
  ];


  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-[1600px] mx-auto p-4 md:p-0">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-light text-slate-800 tracking-tight">Business Analytics</h1>
          <p className="text-sm text-muted-foreground">Comprehensive performance reporting for your store.</p>
        </div>
        
        <div className="flex items-center gap-3 bg-white p-1 rounded-xl border border-border/50 shadow-sm">
          {['7', '30', '90', 'all'].map((r) => (
            <Button
              key={r}
              variant={range === r ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setRange(r)}
              className={`rounded-lg text-[10px] uppercase font-bold tracking-widest ${range === r ? 'bg-primary text-white' : 'text-slate-400'}`}
            >
              {r === 'all' ? 'All Time' : `${r} Days`}
            </Button>
          ))}
          <Button variant="outline" size="sm" onClick={() => window.print()} className="ml-2 rounded-lg border-slate-200">
            <Download className="h-4 w-4 mr-2" />
            <span className="text-[10px] uppercase font-bold tracking-widest">PDF</span>
          </Button>
        </div>
      </div>

      {/* TOP STATS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsCards.map((stat) => (
          <Card key={stat.title} className="border-none shadow-xl shadow-slate-200/50 bg-white">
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

      {/* SUB-NAVIGATION (TAB SELECTOR) */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border/50 pb-2">
        {(['overview', 'revenue', 'profit', 'inventory', 'suppliers'] as ReportTab[]).map((tab) => (
          <Button
            key={tab}
            variant="ghost"
            onClick={() => setActiveTab(tab)}
            className={`relative h-12 px-6 rounded-none border-b-2 transition-all ${
              activeTab === tab 
                ? 'border-primary text-primary font-bold bg-primary/5' 
                : 'border-transparent text-muted-foreground hover:text-primary hover:bg-transparent'
            }`}
          >
            <span className="text-[11px] uppercase tracking-[0.2em]">{tab}</span>
          </Button>
        ))}
      </div>

      {/* TAB CONTENT */}
      <div className="space-y-8 min-h-[600px]">
        {activeTab === 'overview' && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <Card className="lg:col-span-2 border border-border/50 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="text-lg font-medium text-primary">Store Revenue Trends</CardTitle>
                <CardDescription>Visual performance representation.</CardDescription>
              </CardHeader>
              <CardContent className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data?.revenue?.chart_data || []}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis 
                      dataKey="date" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fill: '#64748B', fontSize: 12}} 
                      dy={10}
                      tickFormatter={(str) => {
                        try {
                          const date = new Date(str);
                          return date.toLocaleDateString('en-US', { weekday: 'short' });
                        } catch {
                          return str;
                        }
                      }}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fill: '#64748B', fontSize: 12}}
                      tickFormatter={(value) => `₦${value/1000}k`}
                    />
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="border border-border/50 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="text-lg font-medium text-primary">Expense Distribution</CardTitle>
                <CardDescription>Breakdown by expense categories.</CardDescription>
              </CardHeader>
              <CardContent className="h-[400px] flex items-center justify-center">
                {data?.profit?.expense_chart?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data?.profit?.expense_chart || []}
                        innerRadius={80}
                        outerRadius={120}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {(data?.profit?.expense_chart || []).map((_: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      <Legend verticalAlign="bottom" height={36}/>
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center space-y-2">
                    <PieChartIcon className="h-12 w-12 text-slate-100 mx-auto" />
                    <p className="text-xs font-medium text-slate-400 uppercase tracking-widest">No expenses recorded</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="border border-border/50 shadow-sm bg-white mt-8">
            <CardHeader className="bg-slate-50/50 border-b border-border/50">
              <div>
                <CardTitle className="text-lg font-medium text-primary">Financial Allocation</CardTitle>
                <CardDescription>Visualizing high-cost areas across Revenue, Purchases, Production, and Profit.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="h-[500px] py-10 flex items-center justify-center">
              {data?.profit?.financial_distribution?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data?.profit?.financial_distribution || []}
                      cx="50%"
                      cy="50%"
                      innerRadius={110}
                      outerRadius={160}
                      paddingAngle={10}
                      dataKey="value"
                      label={({ name, percent }) => `${name}: ${((percent || 0) * 100).toFixed(0)}%`}
                    >
                      {(data?.profit?.financial_distribution || []).map((_: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center space-y-2">
                  <BarChart3 className="h-12 w-12 text-slate-100 mx-auto" />
                  <p className="text-xs font-medium text-slate-400 uppercase tracking-widest">No financial data available for this period</p>
                </div>
              )}
            </CardContent>
          </Card>
          </>
        )}

        {activeTab === 'revenue' && (
          <Card className="border border-border/50 shadow-sm bg-white">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-medium text-primary">Sales Ledger</CardTitle>
                <CardDescription>Detailed transaction history for the selected period.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-xl border border-slate-100 overflow-hidden">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow className="hover:bg-transparent border-b border-slate-100">
                      <TableHead className="text-[10px] font-bold uppercase tracking-widest py-4">Customer</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase tracking-widest py-4">Amount</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase tracking-widest py-4">Method</TableHead>
                      <TableHead className="text-[10px] font-bold uppercase tracking-widest py-4">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(data?.revenue?.sales_list || []).map((sale: any) => (
                      <TableRow key={sale.id} className="hover:bg-slate-50 transition-colors">
                        <TableCell className="font-medium text-slate-700">{sale.customer_name || 'Walk-in'}</TableCell>
                        <TableCell className="font-bold text-primary">{formatCurrency(Number(sale.total_amount || 0))}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="rounded-md bg-slate-50 text-[10px] uppercase font-bold tracking-tighter">
                            {sale.payment_method}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-slate-500 text-xs">
                          {new Date(sale.created_at).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'profit' && (
          <div className="space-y-8">
            <Card className="border border-border/50 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="text-lg font-medium text-primary">Profit Analysis per Product</CardTitle>
                <CardDescription>Detailed breakdown of margins and costs for top items.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-xl border border-slate-100 overflow-hidden">
                  <Table>
                    <TableHeader className="bg-slate-50">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest">Product</TableHead>
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest">Qty Sold</TableHead>
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest">Revenue</TableHead>
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest">Cost</TableHead>
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest">Net Margin</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(data?.profit?.product_margins || []).map((item: any, i: number) => (
                        <TableRow key={i} className="hover:bg-slate-50 transition-colors">
                          <TableCell className="font-medium">{item.product__name}</TableCell>
                          <TableCell className="text-slate-600">{item.qty}</TableCell>
                          <TableCell className="text-slate-900 font-medium text-xs">{formatCurrency(Number(item.revenue || 0))}</TableCell>
                          <TableCell className="text-slate-900 font-medium text-xs">{formatCurrency(Number(item.cost || 0))}</TableCell>
                          <TableCell className="font-bold text-slate-900 text-xs">{formatCurrency(Number(item.margin || 0))}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

          </div>
        )}

        {activeTab === 'inventory' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border border-border/50 shadow-sm bg-white">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="h-10 w-10 rounded-lg bg-red-50 flex items-center justify-center">
                    <AlertCircle className="h-5 w-5 text-red-500" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl font-bold text-slate-800">{data?.inventory?.low_stock_count || 0}</CardTitle>
                    <CardDescription className="text-[10px] font-bold uppercase tracking-widest">Low Stock Items</CardDescription>
                  </div>
                </CardHeader>
              </Card>
              <Card className="border border-border/50 shadow-sm bg-white">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="h-10 w-10 rounded-lg bg-amber-50 flex items-center justify-center">
                    <Clock className="h-5 w-5 text-amber-500" />
                  </div>
                  <div>
                    <CardTitle className="text-2xl font-bold text-slate-800">{data?.inventory?.expired_batches_count || 0}</CardTitle>
                    <CardDescription className="text-[10px] font-bold uppercase tracking-widest">Expired Batches</CardDescription>
                  </div>
                </CardHeader>
              </Card>
            </div>

            <Card className="border border-border/50 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="text-lg font-medium text-primary">Current Stock Health</CardTitle>
                <CardDescription>Global inventory levels and reorder warnings.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-xl border border-slate-100 overflow-hidden">
                  <Table>
                    <TableHeader className="bg-slate-50">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest">Product</TableHead>
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest">Current Qty</TableHead>
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest">Reorder Level</TableHead>
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(data?.inventory?.stock_status || []).map((item: any, i: number) => (
                        <TableRow key={i} className="hover:bg-slate-50 transition-colors">
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell className="font-bold text-primary">{item.quantity}</TableCell>
                          <TableCell className="text-slate-500">{item.reorder_level || 0}</TableCell>
                          <TableCell>
                            {item.quantity <= (item.reorder_level || 0) ? (
                              <Badge className="bg-red-500 text-white border-none text-[9px] uppercase font-bold">Restock Required</Badge>
                            ) : (
                              <Badge variant="outline" className="text-emerald-600 border-emerald-100 bg-emerald-50 text-[9px] uppercase font-bold">Optimal</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'suppliers' && (
          <div className="space-y-8">
            <Card className="border border-border/50 shadow-sm bg-white">
              <CardHeader>
                <CardTitle className="text-lg font-medium text-primary">Recent Procurement Ledger</CardTitle>
                <CardDescription>History of stock purchases and costs.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-xl border border-slate-100 overflow-hidden">
                  <Table>
                    <TableHeader className="bg-slate-50">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest">Purchase #</TableHead>
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest">Supplier</TableHead>
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest">Total Amount</TableHead>
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest">Status</TableHead>
                        <TableHead className="text-[10px] font-bold uppercase tracking-widest">Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(data?.suppliers?.purchase_list || []).map((p: any, i: number) => (
                        <TableRow key={i} className="hover:bg-slate-50 transition-colors">
                          <TableCell className="font-medium text-primary">{p.purchase_no}</TableCell>
                          <TableCell className="text-slate-700">{p.supplier__business_name}</TableCell>
                          <TableCell className="font-bold">{formatCurrency(Number(p.total_amount || 0))}</TableCell>
                          <TableCell>
                            <Badge className="bg-emerald-500 text-white border-none text-[9px] uppercase">{p.status}</Badge>
                          </TableCell>
                          <TableCell className="text-slate-500 text-xs">{new Date(p.created_at).toLocaleDateString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

