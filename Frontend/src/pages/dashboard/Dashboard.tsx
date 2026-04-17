import { useEffect, useState, useCallback } from "react";
import api, { type DashboardStats } from "@/services/api";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ShoppingCart, Users, Package, FileText, TrendingUp, AlertTriangle,
  Activity, Truck, CreditCard, Clock,
  CheckCircle2, DollarSign, BarChart3, Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCompany } from "@/context/CompanyContext";

const PIE_COLORS = [
  "hsl(38, 92%, 50%)",  // amber/pending
  "hsl(210, 70%, 50%)", // blue/confirmed
  "hsl(145, 55%, 38%)", // green/delivered
  "hsl(0, 72%, 51%)",   // red/cancelled
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { isStaff } = useAuth();
  const { settings } = useCompany();
  
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<DashboardStats>('/dashboard/stats/');
      setStats(data);
    } catch (err) {
      console.error("Dashboard stats error", err);
    }
    setLoading(false);
  }, []);

  useEffect(() => { 
    if (isStaff) {
      fetchStats();
    }
  }, [fetchStats, isStaff]);

  const statusColors: Record<string, string> = {
    Pending: "bg-warning/10 text-warning",
    Confirmed: "bg-success/10 text-success",
    Cancelled: "bg-destructive/10 text-destructive",
    Draft: "bg-muted text-muted-foreground",
  };

  if (!isStaff) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] text-center space-y-6 animate-fade-in">
        <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center">
          <Package className="h-10 w-10 text-primary" />
        </div>
        <div>
          <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
            You are logged into the {settings?.name || "lmd-fertilizer"} Customer Portal. 
            From here you can track your orders and manage your account.
          </p>
        </div>
        <div className="flex gap-3">
          <Button onClick={() => navigate("/orders")}>View My Orders</Button>
          <Button variant="outline" onClick={() => navigate("/orders/new")}>New Sale Request</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">


      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Revenue (Daily)</p>
              <p className="text-2xl font-semibold mt-1">₦{stats?.total_revenue?.toLocaleString() || '0'}</p>
            </div>
            <div className="p-2 bg-warning/10 rounded-lg"><DollarSign className="h-5 w-5 text-warning" /></div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Orders (Daily)</p>
              <p className="text-2xl font-semibold mt-1">{stats?.total_orders || '0'}</p>
            </div>
            <div className="p-2 bg-info/10 rounded-lg"><ShoppingCart className="h-5 w-5 text-info" /></div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Payments (Daily)</p>
              <p className="text-2xl font-semibold mt-1">₦{stats?.total_payments?.toLocaleString() || '0'}</p>
            </div>
            <div className="p-2 bg-primary/10 rounded-lg"><CreditCard className="h-5 w-5 text-primary" /></div>
          </CardContent>
        </Card>
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Expenses (Daily)</p>
              <p className="text-2xl font-semibold mt-1">₦{stats?.total_expenses?.toLocaleString() || '0'}</p>
            </div>
            <div className="p-2 bg-muted rounded-lg"><Wallet className="h-5 w-5 text-muted-foreground" /></div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2 border-b">
            <CardTitle className="text-base font-bold">Recent Sales</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate("/orders")} className="text-xs text-primary">View All</Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="p-3 text-left text-[10px] font-bold uppercase text-muted-foreground">Invoice</th>
                    <th className="p-3 text-left text-[10px] font-bold uppercase text-muted-foreground">Customer</th>
                    <th className="p-3 text-left text-[10px] font-bold uppercase text-muted-foreground">Amount</th>
                    <th className="p-3 text-center text-[10px] font-bold uppercase text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {!stats?.recent_orders?.length ? (
                    <tr><td colSpan={4} className="p-12 text-center text-muted-foreground italic">No recent sales data</td></tr>
                  ) : (
                    stats.recent_orders.map((o) => (
                      <tr key={o.id} className="border-b last:border-0 hover:bg-muted/10 transition-colors">
                        <td className="p-3 font-mono text-xs">{o.invoice_no}</td>
                        <td className="p-3 font-medium">{o.customer_name || 'Guest'}</td>
                        <td className="p-3 text-left font-bold">₦{Number(o.total_amount).toLocaleString()}</td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusColors[o.status] || 'bg-muted'}`}>
                            {o.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-warning" /> Low Stock Alerts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 mt-2">
              {!stats?.low_stock_products?.length ? (
                <p className="text-xs text-muted-foreground italic px-1">All products are within optimal levels.</p>
              ) : (
                stats.low_stock_products.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-2 rounded-lg bg-warning/10 border border-warning/20">
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{p.name}</p>
                      <p className="text-[10px] text-warning font-medium">{p.product_code}</p>
                    </div>
                    <Badge variant="destructive" className="h-5 px-1.5 text-[10px]">
                      {p.stock_quantity} left
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="bg-primary/5 border-primary/10 border-dashed">
            <CardContent className="p-6 text-center space-y-3">
              <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <p className="font-bold text-sm">Need deep analysis?</p>
                <p className="text-xs text-muted-foreground mt-1">Export full reports to view branch-wise performance and trends.</p>
              </div>
              <Button size="sm" className="w-full" onClick={() => navigate("/reports")}>Go to Reports</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
