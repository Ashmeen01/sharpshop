import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, FileText, ShoppingCart, Phone, Mail, MapPin, 
  CreditCard, UserCheck, Calendar, Wallet, Receipt, Loader2, Eye, Truck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface SupplierDetailData {
  id: number;
  supplier_code: string;
  first_name: string;
  last_name: string;
  full_name: string;
  business_name: string;
  phone: string;
  email: string;
  address: string;
  balance: number;
  status: string;
  created_at: string;
  total_purchases_amount: number;
  total_payments_amount: number;
  recent_purchases: any[];
  recent_payments: any[];
}

export default function SupplierDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<SupplierDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const result = await apiCall(`/suppliers/list/${id}/`, 'GET');
        setData(result);
      } catch (err) {
        toast.error('Failed to load supplier details');
        navigate('/dashboard/suppliers');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, navigate]);

  const handleSupplierReport = async () => {
    if (!data) return;
    setReportLoading(true);
    try {
      const token = sessionStorage.getItem('access_token');
      const response = await fetch(`/api/suppliers/list/${data.id}/statement/`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error('Failed to generate statement');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch {
      toast.error('Failed to generate supplier statement');
    } finally {
      setReportLoading(false);
    }
  };


  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => navigate('/dashboard/suppliers')}
            className="rounded-full hover:bg-slate-100"
          >
            <ArrowLeft className="h-5 w-5 text-slate-500" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{data.full_name}</h1>
            <p className="text-xs font-mono text-slate-400 uppercase tracking-widest">{data.business_name || data.supplier_code}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            id="supplier-report-btn"
            variant="outline"
            size="sm"
            onClick={handleSupplierReport}
            disabled={reportLoading}
            className="h-9 px-4 font-semibold text-slate-600 border-slate-200 hover:bg-slate-50 gap-2"
          >
            {reportLoading
              ? <Loader2 className="h-4 w-4 animate-spin" />
              : <FileText className="h-4 w-4" />}
            {reportLoading ? 'Generating…' : 'Statement Report'}
          </Button>

          <Button 
            onClick={() => navigate(`/dashboard/purchases/new?supplier=${data.id}`)}
            size="sm" 
            className="h-9 px-4 font-semibold bg-primary hover:bg-primary/90 text-white gap-2"
          >
            <Truck className="h-4 w-4" /> New Purchase
          </Button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-none shadow-sm bg-slate-50">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total Purchases</p>
            <h3 className="text-2xl font-black text-slate-900">₦{data.total_purchases_amount.toLocaleString()}</h3>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-emerald-50">
          <CardContent className="p-6">
            <p className="text-[10px] font-bold text-emerald-600/70 uppercase tracking-widest mb-1">Total Paid</p>
            <h3 className="text-2xl font-black text-emerald-600">₦{data.total_payments_amount.toLocaleString()}</h3>
          </CardContent>
        </Card>
        <Card className={`border-none shadow-sm ${data.balance > 0 ? 'bg-red-50' : 'bg-slate-900 text-white'}`}>
          <CardContent className="p-6">
            <p className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${data.balance > 0 ? 'text-red-400' : 'text-slate-400'}`}>Current Debt</p>
            <h3 className="text-2xl font-black">
              ₦{Math.abs(data.balance).toLocaleString()}
            </h3>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar Info */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="border border-slate-100 shadow-sm overflow-hidden">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3">
              <CardTitle className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Business Information</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="flex items-start gap-3">
                <div className="h-8 w-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100">
                  <Phone className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-medium uppercase">Phone Number</p>
                  <p className="text-sm font-semibold text-slate-700">{data.phone || 'No phone provided'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="h-8 w-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-medium uppercase">Email Address</p>
                  <p className="text-sm font-semibold text-slate-700">{data.email || 'No email provided'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="h-8 w-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-medium uppercase">Office Address</p>
                  <p className="text-sm font-semibold text-slate-700 leading-relaxed">{data.address || 'No address provided'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-100 shadow-sm overflow-hidden">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3">
              <CardTitle className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Supplier Status</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-slate-400" />
                  <span className="text-xs text-slate-500 font-medium uppercase tracking-tight">Status</span>
                </div>
                <Badge className={data.status === 'Active' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-slate-50 text-slate-600 border-slate-100'}>
                  {data.status}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span className="text-xs text-slate-500 font-medium uppercase tracking-tight">Registered</span>
                </div>
                <span className="text-sm font-semibold text-slate-700">{format(new Date(data.created_at), 'MMM dd, yyyy')}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Area */}
        <div className="lg:col-span-8 space-y-6">
          {/* Purchase History */}
          <Card className="border border-slate-100 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between py-4 border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-700">Purchase History</CardTitle>
              <Badge variant="outline" className="text-[10px] border-slate-200 text-slate-500">{data.recent_purchases.length} Purchases</Badge>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto overflow-y-auto max-h-[400px]">
              <Table className="min-w-[600px]">
                <TableHeader className="bg-slate-50/50">
                  <TableRow className="border-b border-slate-100">
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-slate-500 h-10 px-4">Ref No</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-slate-500 h-10 px-4">Amount</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-slate-500 h-10 px-4">Status</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-slate-500 h-10 px-4">Date</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-slate-500 h-10 px-4 text-right">View</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recent_purchases.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center text-slate-400 text-xs italic">No purchases found.</TableCell>
                    </TableRow>
                  ) : (
                    data.recent_purchases.map((purchase) => (
                      <TableRow key={purchase.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <TableCell className="px-4 py-3 font-mono text-[11px] font-bold text-slate-500">{purchase.purchase_no}</TableCell>
                        <TableCell className="px-4 py-3 text-xs font-bold text-slate-900">₦{parseFloat(purchase.total_amount).toLocaleString()}</TableCell>
                        <TableCell className="px-4 py-3">
                          <Badge variant="outline" className={`text-[10px] px-2 h-5 font-bold uppercase tracking-widest ${purchase.status === 'Completed' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                            {purchase.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-xs text-slate-500 font-medium">{format(new Date(purchase.created_at), 'MMM dd, yyyy')}</TableCell>
                        <TableCell className="px-4 py-3 text-right">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-7 w-7 text-slate-400 hover:text-primary"
                            onClick={() => navigate(`/dashboard/purchases`)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Recent Payments to Supplier */}
          <Card className="border border-slate-100 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between py-4 border-b border-slate-100">
              <CardTitle className="text-sm font-bold text-slate-700">Recent Payments</CardTitle>
              <Badge variant="outline" className="text-[10px] border-slate-200 text-slate-500">{data.recent_payments.length} Payments</Badge>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto overflow-y-auto max-h-[400px]">
              <Table className="min-w-[600px]">
                <TableHeader className="bg-slate-50/50">
                  <TableRow className="border-b border-slate-100">
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-slate-500 h-10 px-4">Account / Bank</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-slate-500 h-10 px-4">Amount</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-slate-500 h-10 px-4">Ref No</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider text-slate-500 h-10 px-4 text-right">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recent_payments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center text-slate-400 text-xs italic">No payments found.</TableCell>
                    </TableRow>
                  ) : (
                    data.recent_payments.map((payment) => (
                      <TableRow key={payment.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <TableCell className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Wallet className="h-3 w-3 text-slate-400" />
                            <span className="text-xs font-semibold text-slate-700">{payment.account_name || 'Cash'}</span>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-xs font-bold text-emerald-600">₦{parseFloat(payment.amount).toLocaleString()}</TableCell>
                        <TableCell className="px-4 py-3 text-[10px] font-mono text-slate-400 uppercase tracking-widest">{payment.reference_no || 'PAY-' + payment.id}</TableCell>
                        <TableCell className="px-4 py-3 text-right text-xs text-slate-500 font-medium">{format(new Date(payment.created_at), 'MMM dd, yyyy')}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
