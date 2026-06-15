import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Activity, DollarSign, ShoppingCart, Wallet, RefreshCw } from 'lucide-react';
import { apiCall } from '@/lib/api';

type Period = 'today' | 'week' | 'month' | 'year' | 'all';

const PERIOD_LABELS: Record<Period, string> = {
  today: "Today",
  week: "This Week",
  month: "This Month",
  year: "This Year",
  all: "All Time",
};

export default function AdminAnalytics() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>('today');

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await apiCall(`/vendors/dashboard/history/?time_filter=${period}`, 'GET');
      setData(res);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [period]);

  const fmt = (n: number) => `₦${(n || 0).toLocaleString()}`;

  if (loading && !data) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm font-medium text-muted-foreground animate-pulse tracking-widest uppercase">Loading Analytics...</p>
        </div>
      </div>
    );
  }

  const summary = data?.summary || { revenue: 0, orders: 0, payments: 0 };
  const breakdown = data?.vendor_breakdown || [];

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-primary tracking-tight flex items-center gap-2">
            <Activity className="h-6 w-6" />
            Historical Analytics
          </h1>
          <p className="text-sm text-muted-foreground mt-1 font-medium">
            Platform performance records and vendor analysis.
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-primary/5">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <DollarSign className="h-5 w-5 text-primary" />
            </div>
            <p className="text-3xl font-medium">{fmt(summary.revenue)}</p>
            <p className="text-sm text-muted-foreground">Total Revenue ({PERIOD_LABELS[period]})</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <ShoppingCart className="h-5 w-5 text-blue-500" />
            </div>
            <p className="text-3xl font-medium">{summary.orders}</p>
            <p className="text-sm text-muted-foreground">Total Orders ({PERIOD_LABELS[period]})</p>
          </CardContent>
        </Card>
        <Card className="bg-emerald-50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <Wallet className="h-5 w-5 text-emerald-500" />
            </div>
            <p className="text-3xl font-medium">{fmt(summary.payments)}</p>
            <p className="text-sm text-muted-foreground">Total Payments ({PERIOD_LABELS[period]})</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Vendor Market Analysis</CardTitle>
          <CardDescription>Breakdown of revenue, orders, and payments per vendor for the selected period.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="pl-6">Vendor Name</TableHead>
                <TableHead className="text-right">Revenue Generated</TableHead>
                <TableHead className="text-right">Orders Completed</TableHead>
                <TableHead className="text-right pr-6">Payments Collected</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {breakdown.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                    No records found for this period.
                  </TableCell>
                </TableRow>
              ) : (
                breakdown.map((vendor: any) => (
                  <TableRow key={vendor.id}>
                    <TableCell className="pl-6 font-medium">{vendor.vendor_name}</TableCell>
                    <TableCell className="text-right text-primary font-semibold">{fmt(vendor.revenue)}</TableCell>
                    <TableCell className="text-right">{vendor.orders}</TableCell>
                    <TableCell className="text-right text-emerald-600 font-medium pr-6">{fmt(vendor.payments)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
