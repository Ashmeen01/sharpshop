import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Printer, 
  XCircle, 
  FileText, 
  User, 
  Package, 
  Calendar, 
  UserCheck, 
  Globe,
  Loader2,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  Receipt,
  Plus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { 
  Pagination, 
  PaginationContent, 
  PaginationItem, 
  PaginationLink, 
  PaginationNext, 
  PaginationPrevious 
} from '@/components/ui/pagination';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';

interface SaleItem {
  id: number;
  product_name: string;
  quantity: number;
  unit_price: string;
  subtotal: string;
}

interface Payment {
  id: number;
  amount: string;
  account_name: string;
  account_number: string;
  reference_no: string;
  payment_method: string;
  created_at: string;
  date_formatted: string;
  staff_name?: string;
}

interface Sale {
  id: number;
  invoice_no: string;
  customer_name: string;
  customer_phone: string;
  customer_code: string;
  total_amount: string;
  status: string;
  created_at: string;
  store_name: string;
  staff_name: string;
  discount?: string;
  account_type_name?: string;
  items: SaleItem[];
  payments: Payment[];
}

export default function SaleDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [sale, setSale] = useState<Sale | null>(null);
  const [loading, setLoading] = useState(true);
  const [voiding, setVoiding] = useState(false);
  const [paymentPage, setPaymentPage] = useState(1);
  const paymentsPerPage = 10;

  useEffect(() => {
    const fetchSale = async () => {
      try {
        const data = await apiCall(`/customers/sales/${id}/`, 'GET');
        setSale(data);
      } catch (err) {
        console.error('Failed to fetch sale:', err);
        toast.error('Failed to load sale details');
        navigate('/dashboard/billing');
      } finally {
        setLoading(false);
      }
    };
    fetchSale();
  }, [id, navigate]);

  const handleVoid = async () => {
    if (!window.confirm('Are you sure you want to void this sale? This will reverse all payments and stock movements.')) return;
    
    setVoiding(true);
    try {
      await apiCall(`/customers/sales/${id}/void/`, 'POST');
      toast.success('Sale voided successfully');
      // Refresh data
      const data = await apiCall(`/customers/sales/${id}/`, 'GET');
      setSale(data);
    } catch (err) {
      console.error('Failed to void sale:', err);
      toast.error('Failed to void sale');
    } finally {
      setVoiding(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      const token = sessionStorage.getItem('access_token');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/customers/sales/${id}/pdf/`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Failed to generate PDF');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
      
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error('Could not load order PDF');
    }
  };

  const handlePrintInvoice = async () => {
    try {
      const token = sessionStorage.getItem('access_token');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/customers/sales/${id}/receipt/`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Failed to generate invoice');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
      
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error('Could not load invoice PDF');
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!sale) return null;

  // Pagination logic for payments
  const totalPaymentPages = Math.ceil((sale.payments?.length || 0) / paymentsPerPage);
  const totalPaid = (sale.payments || []).reduce((acc: number, p: any) => acc + parseFloat(p.amount || '0'), 0);
  const netTotal = parseFloat(sale.total_amount) - parseFloat(sale.discount || '0');
  const isFullyPaid = totalPaid >= netTotal;
  const paymentStatus = isFullyPaid ? 'PAID' : 'PART-PAYMENT';
  
  const paginatedPayments = (sale.payments || []).slice(
    (paymentPage - 1) * paymentsPerPage,
    paymentPage * paymentsPerPage
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500 max-w-[1200px] mx-auto pb-10">
      {/* Header Navigation */}
      <button 
        onClick={() => navigate('/dashboard/billing')}
        className="flex items-center gap-2 text-slate-500 hover:text-[#001f3f] transition-colors text-xs font-medium group"
      >
        <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-0.5 transition-transform" />
        Back to Orders
      </button>

      {/* Main Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold text-slate-900 tracking-tight">Order #{sale.id}</h1>
            <Badge className={`uppercase text-[9px] px-2 py-0.5 font-medium ${
              sale.status === 'Confirmed' ? 'bg-blue-50 text-blue-600 hover:bg-blue-50' : 
              sale.status === 'Voided' ? 'bg-rose-50 text-rose-600 hover:bg-rose-50' : 
              'bg-slate-100 text-slate-600 hover:bg-slate-100'
            }`}>
              {sale.status}
            </Badge>
          </div>
          <p className="text-slate-500 text-xs flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-slate-400" />
            Invoice: <span className="font-normal text-slate-700">{sale.invoice_no}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button onClick={handleExportPDF} variant="outline" className="h-8 px-3 text-[10px] font-medium border-slate-200 gap-2 text-slate-600">
            <Printer className="h-3.5 w-3.5" />
            Export PDF
          </Button>
          <Button onClick={handlePrintInvoice} variant="outline" className="h-8 px-3 text-[10px] font-medium border-slate-200 gap-2 text-slate-600">
            <Receipt className="h-3.5 w-3.5" />
            Print Invoice
          </Button>
          {sale.status !== 'Voided' && (
            <Button 
              onClick={handleVoid}
              disabled={voiding}
              variant="destructive" 
              className="h-8 px-3 text-[10px] font-medium gap-2 bg-rose-600 hover:bg-rose-700"
            >
              {voiding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <XCircle className="h-3.5 w-3.5" />}
              Cancel Order
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Order Information */}
        <Card className="border-slate-200/60 shadow-sm overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-2.5 px-5">
            <CardTitle className="text-xs font-semibold text-slate-800 flex items-center gap-2 uppercase tracking-wider">
              <FileText className="h-3.5 w-3.5 text-[#001f3f]" />
              Order Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-y-6">
            <div className="space-y-1">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Date Created</p>
              <div className="flex items-center gap-2 text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-slate-300" />
                <span className="text-xs font-normal">
                  {new Date(sale.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  <br />
                  <span className="text-[10px] text-slate-400 font-normal">
                    {new Date(sale.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                  </span>
                </span>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Sales Staff</p>
              <div className="flex items-center gap-2 text-slate-700">
                <UserCheck className="h-3.5 w-3.5 text-slate-300" />
                <span className="text-xs font-normal">{sale.staff_name || 'System'}</span>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Total Amount</p>
              <p className="text-base font-medium text-[#001f3f]">₦{parseFloat(sale.total_amount).toLocaleString()}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Platform</p>
              <div className="flex items-center gap-2 text-slate-700">
                <Globe className="h-3.5 w-3.5 text-slate-300" />
                <span className="text-xs font-normal">{sale.store_name || 'Retail Store'}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Customer Details */}
        <Card className="border-slate-200/60 shadow-sm overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-2.5 px-5">
            <CardTitle className="text-xs font-semibold text-slate-800 flex items-center gap-2 uppercase tracking-wider">
              <User className="h-3.5 w-3.5 text-[#001f3f]" />
              Customer Details
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-[#001f3f] text-sm font-medium border border-slate-200">
              {sale.customer_name?.[0] || 'W'}
            </div>
            <div className="space-y-0.5">
              <h3 className="text-sm font-medium text-slate-900">{sale.customer_name || 'Walk-in Customer'}</h3>
              <p className="text-[10px] text-slate-500 font-normal">{sale.customer_phone || 'No phone provided'}</p>
              <p className="text-[9px] text-slate-400 font-normal uppercase tracking-wider">{sale.customer_code || 'WALK-IN'}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Order Items */}
      <Card className="border-slate-200/60 shadow-sm overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-2.5 px-5">
          <CardTitle className="text-xs font-semibold text-slate-800 flex items-center gap-2 uppercase tracking-wider">
            <Package className="h-3.5 w-3.5 text-[#001f3f]" />
            Order Items
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-auto max-h-[400px]">
          <div className="overflow-x-auto w-full">
<Table>
            <TableHeader className="bg-slate-50">
              <TableRow className="border-b border-slate-100">
                <TableHead className="w-12 text-center text-[9px] font-bold text-slate-400 uppercase h-10">#</TableHead>
                <TableHead className="text-[9px] font-bold text-slate-400 uppercase h-10">Product Detail</TableHead>
                <TableHead className="text-[9px] font-bold text-slate-400 uppercase h-10">Unit Price</TableHead>
                <TableHead className="text-[9px] font-bold text-slate-400 uppercase h-10">Quantity</TableHead>
                <TableHead className="text-[9px] font-bold text-slate-400 uppercase h-10 text-right pr-6">Total Price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sale.items?.map((item, index) => (
                <TableRow key={item.id} className="border-b border-slate-50">
                  <TableCell className="text-center text-[10px] text-slate-400">{index + 1}</TableCell>
                  <TableCell className="text-xs font-normal text-slate-700">{item.product_name}</TableCell>
                  <TableCell className="text-xs font-medium text-slate-900">₦{parseFloat(item.unit_price).toLocaleString()}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-slate-100 text-[10px] font-normal text-slate-600">
                      {item.quantity}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs font-medium text-[#001f3f] text-right pr-6">
                    ₦{parseFloat(item.subtotal).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter className="bg-white border-t border-slate-100">
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={4} className="py-3 px-6 text-[10px] font-bold text-slate-500 uppercase text-right">Subtotal:</TableCell>
                <TableCell className="py-3 px-6 text-right text-xs font-semibold text-slate-700 pr-6">
                  ₦{parseFloat(sale.total_amount).toLocaleString()}
                </TableCell>
              </TableRow>
              {parseFloat(sale.discount || '0') > 0 && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={4} className="py-3 px-6 text-[10px] font-bold text-slate-500 uppercase text-right border-none">Discount Applied:</TableCell>
                  <TableCell className="py-3 px-6 text-right text-xs font-bold text-emerald-600 pr-6 border-none">
                    - ₦{parseFloat(sale.discount).toLocaleString()}
                  </TableCell>
                </TableRow>
              )}
              <TableRow className="hover:bg-transparent bg-slate-50/50">
                <TableCell colSpan={4} className="py-3 px-6 text-[10px] font-bold text-slate-500 uppercase text-right border-l-0">Total Amount Paid:</TableCell>
                <TableCell className="py-3 px-6 text-right text-xs font-bold text-slate-700 pr-6 border-l border-slate-100">
                  ₦{totalPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </TableCell>
              </TableRow>
              <TableRow className="hover:bg-transparent bg-slate-50/50">
                <TableCell colSpan={4} className="py-5 px-6 text-[10px] font-bold text-primary uppercase tracking-[0.2em] text-right">Net Total Amount:</TableCell>
                <TableCell className="py-5 px-6 text-right text-xl font-black text-[#001f3f] tracking-tight border-l border-slate-100 pr-6">
                  ₦{netTotal.toLocaleString()}
                </TableCell>
              </TableRow>
              {netTotal - totalPaid > 0 && (
                <TableRow className="hover:bg-transparent bg-red-50/30">
                  <TableCell colSpan={4} className="py-3 px-6 text-[10px] font-bold text-red-600 uppercase tracking-widest text-right">Remaining Balance Due:</TableCell>
                  <TableCell className="py-3 px-6 text-right text-sm font-black text-red-600 pr-6 border-l border-red-100">
                    ₦{(netTotal - totalPaid).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </TableCell>
                </TableRow>
              )}
            </TableFooter>
          </Table>
</div>
        </CardContent>
      </Card>

      {/* Payment History */}
      <Card className="border-slate-200/60 shadow-sm overflow-hidden">
            <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-2.5 px-5">
              <CardTitle className="text-xs font-semibold text-slate-800 flex items-center gap-2 uppercase tracking-wider">
                <CreditCard className="h-3.5 w-3.5 text-[#001f3f]" />
                Payment History
              </CardTitle>
            </CardHeader>
        <CardContent className="p-0 overflow-auto max-h-[400px]">
          <div className="overflow-x-auto w-full">
<Table>
            <TableHeader className="bg-slate-100/50">
              <TableRow className="border-b border-slate-200 hover:bg-transparent">
                <TableHead className="text-[9px] font-bold text-slate-500 uppercase tracking-widest h-10 px-6">Date</TableHead>
                <TableHead className="text-[9px] font-bold text-slate-500 uppercase tracking-widest h-10 px-6">Amount Paid</TableHead>
                <TableHead className="text-[9px] font-bold text-slate-500 uppercase tracking-widest h-10 px-6">Discount</TableHead>
                <TableHead className="text-[9px] font-bold text-slate-500 uppercase tracking-widest h-10 px-6 w-[20%]">Staff</TableHead>
                <TableHead className="text-[9px] font-bold text-slate-500 uppercase tracking-widest h-10 px-6">Account / Bank</TableHead>
                <TableHead className="text-[9px] font-bold text-slate-500 uppercase tracking-widest h-10 px-6 text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* If no payments exist, show a summary row if there's a discount or if it's a new order */}
              {(!sale.payments || sale.payments.length === 0) ? (
                <TableRow className="bg-slate-50/30 border-b border-slate-100/50">
                  <TableCell className="px-6 py-3">
                    <span className="text-[11px] font-medium text-slate-700 uppercase tracking-widest italic">{new Date(sale.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  </TableCell>
                  <TableCell className="px-6 py-3">
                    <span className="text-[11px] font-medium text-slate-400">₦0.00</span>
                  </TableCell>
                  <TableCell className="px-6 py-3">
                    <span className="text-[11px] font-medium text-slate-900">₦{parseFloat(sale.discount || '0').toLocaleString()}</span>
                  </TableCell>
                  <TableCell className="px-6 py-3">
                    <span className="text-[10px] font-normal text-slate-700 tracking-tighter">{sale.staff_name || 'N/A'}</span>
                  </TableCell>
                  <TableCell className="px-6 py-3 text-[10px] font-medium text-slate-500">
                    {sale.account_type_name || 'N/A'}
                  </TableCell>
                  <TableCell className="px-6 py-3 text-right">
                    <Badge className={`text-[8px] font-bold uppercase tracking-wider px-2 py-0.5 border ${
                      isFullyPaid 
                        ? 'bg-emerald-100 text-emerald-700 border-emerald-200' 
                        : 'bg-blue-100 text-blue-700 border-blue-200'
                    }`}>
                      {paymentStatus}
                    </Badge>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedPayments.map((payment, index) => (
                  <TableRow key={payment.id} className="border-b border-slate-50">
                    <TableCell className="px-6 py-3">
                      <span className="text-[11px] font-normal text-slate-700">{new Date(payment.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                      <br />
                      <span className="text-[10px] text-slate-400 font-normal">{new Date(payment.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
                    </TableCell>
                    <TableCell className="px-6 py-3">
                      <span className="text-[11px] font-medium text-slate-900">₦{parseFloat(payment.amount).toLocaleString()}</span>
                    </TableCell>
                    <TableCell className="px-6 py-3">
                      <span className="text-[11px] font-medium text-slate-900">
                        {index === 0 && (paymentPage === 1) ? `₦${parseFloat(sale.discount || '0').toLocaleString()}` : '-'}
                      </span>
                    </TableCell>
                    <TableCell className="px-6 py-3">
                      <span className="text-[10px] font-normal text-slate-700">{payment.staff_name || 'Staff'}</span>
                    </TableCell>
                    <TableCell className="px-6 py-3">
                      <span className="text-[10px] font-medium text-slate-500">{payment.account_name || 'N/A'}</span>
                    </TableCell>
                    <TableCell className="px-6 py-3 text-right">
                      <Badge className={`text-[8px] font-bold uppercase tracking-wider px-2 py-0.5 border ${
                        isFullyPaid 
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                          : 'bg-blue-50 text-blue-600 border-blue-100'
                      }`}>
                        {paymentStatus}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
              {(!sale.payments || sale.payments.length === 0) && (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-slate-400 text-[10px] font-normal">
                    No payment history found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
</div>

          {/* Pagination */}
          {totalPaymentPages > 1 && (
            <div className="p-4 border-t border-slate-100 bg-slate-50/30">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => setPaymentPage(p => Math.max(1, p - 1))}
                      className={`cursor-pointer h-8 text-[10px] uppercase font-bold tracking-wider ${paymentPage === 1 ? 'opacity-50 pointer-events-none' : ''}`}
                    />
                  </PaginationItem>
                  {Array.from({ length: totalPaymentPages }).map((_, i) => (
                    <PaginationItem key={i}>
                      <PaginationLink 
                        onClick={() => setPaymentPage(i + 1)}
                        isActive={paymentPage === i + 1}
                        className="cursor-pointer h-8 w-8 text-xs"
                      >
                        {i + 1}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => setPaymentPage(p => Math.min(totalPaymentPages, p + 1))}
                      className={`cursor-pointer h-8 text-[10px] uppercase font-bold tracking-wider ${paymentPage === totalPaymentPages ? 'opacity-50 pointer-events-none' : ''}`}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
