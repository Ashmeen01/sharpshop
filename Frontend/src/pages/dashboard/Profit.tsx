import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { DollarSign, TrendingUp, Activity } from 'lucide-react';

interface AnalyticsData {
  total_revenue: number;
  total_profit: number;
}

export default function Profit() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const result = await apiCall('/inventory/analytics/', 'GET');
        setData(result);
      } catch (error) {
        toast.error('Failed to load profit analytics');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  return (
    <div className="space-y-6">
      <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-border/50 py-6">
          <CardTitle className="text-lg font-medium text-primary tracking-tight flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            Financial Profitability
          </CardTitle>
          <CardDescription className="mt-1 text-xs">Overview of your gross revenue vs simulated expenses.</CardDescription>
        </CardHeader>
        
        <CardContent className="p-8">
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Revenue */}
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-8 flex flex-col items-center justify-center text-center">
                <div className="h-14 w-14 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4">
                  <DollarSign className="h-7 w-7" />
                </div>
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-2">Total Gross Revenue</h3>
                <p className="text-4xl font-black text-slate-800">
                  ₦{(data?.total_revenue || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                </p>
                <p className="text-xs font-medium text-slate-400 mt-3">From all confirmed sales</p>
              </div>

              {/* Profit */}
              <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-8 flex flex-col items-center justify-center text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <TrendingUp className="h-32 w-32 text-emerald-600" />
                </div>
                <div className="relative z-10 flex flex-col items-center">
                  <div className="h-14 w-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4 shadow-sm">
                    <TrendingUp className="h-7 w-7" />
                  </div>
                  <h3 className="text-sm font-bold text-emerald-700/70 uppercase tracking-widest mb-2">Estimated Net Profit</h3>
                  <p className="text-4xl font-black text-emerald-700">
                    ₦{(data?.total_profit || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-xs font-medium text-emerald-600/60 mt-3">Revenue minus operational expenses</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
