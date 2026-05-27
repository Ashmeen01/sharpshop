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
  Building2,
  ShoppingCart
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';

interface PurchaseItem {
  id: number;
  item_name: string;
  quantity: string;
  unit_cost: string;
  subtotal: string;
}

interface Purchase {
  id: number;
  purchase_no: string;
  supplier_name: string;
  supplier_phone: string;
  staff_name: string;
  total_amount: string;
  status: string;
  created_at: string;
  store_name?: string;
  supplier_invoice_no?: string;
  staff_full_name?: string;
  supplier_business_name?: string;
  items: PurchaseItem[];
}

export default function PurchaseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [purchase, setPurchase] = useState<Purchase | null>(null);
  const [loading, setLoading] = useState(true);
  const [voiding, setVoiding] = useState(false);

  useEffect(() => {
    const fetchPurchase = async () => {
      try {
        const data = await apiCall(`/suppliers/purchases/${id}/`, 'GET');
        setPurchase(data);
      } catch (err) {
        console.error('Failed to fetch purchase:', err);
        toast.error('Failed to load purchase details');
        navigate('/dashboard/purchases');
      } finally {
        setLoading(false);
      }
    };
    fetchPurchase();
  }, [id, navigate]);

  const handleVoid = async () => {
    if (!window.confirm('Are you sure you want to void this purchase? This will reverse inventory stock.')) return;
    
    setVoiding(true);
    try {
      await apiCall(`/inventory/supplier-purchase/${id}/void/`, 'POST');
      toast.success('Purchase voided successfully');
      // Refresh data
      const data = await apiCall(`/suppliers/purchases/${id}/`, 'GET');
      setPurchase(data);
    } catch (err) {
      console.error('Failed to void purchase:', err);
      toast.error('Failed to void purchase');
    } finally {
      setVoiding(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      const token = sessionStorage.getItem('access_token');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/suppliers/purchases/${id}/pdf/`, {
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
      toast.error('Could not load purchase PDF');
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!purchase) return null;

  const netTotal = parseFloat(purchase.total_amount);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500 max-w-[1200px] mx-auto pb-10">
      {/* Header Navigation */}
      <button 
        onClick={() => navigate('/dashboard/purchases')}
        className="flex items-center gap-2 text-slate-500 hover:text-[#001f3f] transition-colors text-xs font-medium group"
      >
        <ArrowLeft className="h-3.5 w-3.5 group-hover:-translate-x-0.5 transition-transform" />
        Back to Records
      </button>

      {/* Main Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold text-slate-900 tracking-tight">Purchase #{purchase.id}</h1>
            <Badge className={`uppercase text-[9px] px-2 py-0.5 font-medium ${
              purchase.status === 'Completed' ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-50' : 
              purchase.status === 'Cancelled' ? 'bg-rose-50 text-rose-600 hover:bg-rose-50' : 
              'bg-slate-100 text-slate-600 hover:bg-slate-100'
            }`}>
              {purchase.status}
            </Badge>
          </div>
          <p className="text-slate-500 text-xs flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-slate-400" />
            Voucher: <span className="font-normal text-slate-700">{purchase.purchase_no}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button onClick={handleExportPDF} variant="outline" className="h-8 px-3 text-[10px] font-medium border-slate-200 gap-2 text-slate-600">
            <Printer className="h-3.5 w-3.5" />
            Export PDF
          </Button>
          <Button variant="outline" onClick={() => window.print()} className="h-8 px-3 text-[10px] font-medium border-slate-200 gap-2 text-slate-600">
            <Printer className="h-3.5 w-3.5" />
            Print Receipt
          </Button>
          {purchase.status !== 'Cancelled' && (
            <Button 
              onClick={handleVoid}
              disabled={voiding}
              variant="destructive" 
              className="h-8 px-3 text-[10px] font-medium gap-2 bg-rose-600 hover:bg-rose-700"
            >
              {voiding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <XCircle className="h-3.5 w-3.5" />}
              Void Purchase
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Purchase Information */}
        <Card className="border-slate-200/60 shadow-sm overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-2.5 px-5">
            <CardTitle className="text-xs font-semibold text-slate-800 flex items-center gap-2 uppercase tracking-wider">
              <ShoppingCart className="h-3.5 w-3.5 text-[#001f3f]" />
              Purchase Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-y-6">
            <div className="space-y-1">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Date Recorded</p>
              <div className="flex items-center gap-2 text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-slate-300" />
                <span className="text-xs font-normal">
                  {new Date(purchase.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  <br />
                  <span className="text-[10px] text-slate-400 font-normal">
                    {new Date(purchase.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                  </span>
                </span>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Recorded By</p>
              <div className="flex items-center gap-2 text-slate-700">
                <UserCheck className="h-3.5 w-3.5 text-slate-300" />
                <span className="text-xs font-normal capitalize">{purchase.staff_full_name || purchase.staff_name || 'Admin'}</span>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Grand Total</p>
              <p className="text-base font-medium text-[#001f3f]">₦{parseFloat(purchase.total_amount).toLocaleString()}</p>
            </div>
            <div className="space-y-1">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Warehouse</p>
              <div className="flex items-center gap-2 text-slate-700">
                <Globe className="h-3.5 w-3.5 text-slate-300" />
                <span className="text-xs font-normal">{purchase.supplier_business_name || purchase.store_name || 'Main Warehouse'}</span>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Supplier Invoice No.</p>
              <div className="flex items-center gap-2 text-slate-700">
                <FileText className="h-3.5 w-3.5 text-slate-300" />
                <span className="text-xs font-normal">{purchase.supplier_invoice_no || 'N/A'}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Supplier Details */}
        <Card className="border-slate-200/60 shadow-sm overflow-hidden">
          <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-2.5 px-5">
            <CardTitle className="text-xs font-semibold text-slate-800 flex items-center gap-2 uppercase tracking-wider">
              <Building2 className="h-3.5 w-3.5 text-[#001f3f]" />
              Supplier Details
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-[#001f3f] text-sm font-medium border border-slate-200">
              {purchase.supplier_name?.[0] || 'S'}
            </div>
            <div className="space-y-0.5">
              <h3 className="text-sm font-medium text-slate-900 capitalize">{purchase.supplier_name}</h3>
              <p className="text-[10px] text-slate-500 font-normal">{purchase.supplier_phone || 'No phone provided'}</p>
              <p className="text-[9px] text-slate-400 font-normal uppercase tracking-wider">SUPPLIER RECORD</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Purchase Items */}
      <Card className="border-slate-200/60 shadow-sm overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-2.5 px-5">
          <CardTitle className="text-xs font-semibold text-slate-800 flex items-center gap-2 uppercase tracking-wider">
            <Package className="h-3.5 w-3.5 text-[#001f3f]" />
            Purchase Items
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-auto max-h-[400px]">
          <div className="overflow-x-auto w-full">
<Table>
            <TableHeader className="bg-slate-50">
              <TableRow className="border-b border-slate-100">
                <TableHead className="w-12 text-center text-[9px] font-bold text-slate-400 uppercase h-10">#</TableHead>
                <TableHead className="text-[9px] font-bold text-slate-400 uppercase h-10">Item Description</TableHead>
                <TableHead className="text-[9px] font-bold text-slate-400 uppercase h-10">Unit Cost</TableHead>
                <TableHead className="text-[9px] font-bold text-slate-400 uppercase h-10">Quantity</TableHead>
                <TableHead className="text-[9px] font-bold text-slate-400 uppercase h-10 text-right pr-6">Subtotal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchase.items?.map((item, index) => (
                <TableRow key={item.id} className="border-b border-slate-50">
                  <TableCell className="text-center text-[10px] text-slate-400">{index + 1}</TableCell>
                  <TableCell className="text-xs font-normal text-slate-700">{item.item_name}</TableCell>
                  <TableCell className="text-xs font-medium text-slate-900">₦{parseFloat(item.unit_cost).toLocaleString()}</TableCell>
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
              <TableRow className="hover:bg-transparent bg-slate-50/50">
                <TableCell colSpan={4} className="py-5 px-6 text-[10px] font-bold text-primary uppercase tracking-[0.2em] text-right">Grand Total Amount:</TableCell>
                <TableCell className="py-5 px-6 text-right text-xl font-black text-[#001f3f] tracking-tight border-l border-slate-100 pr-6">
                  ₦{netTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
</div>
        </CardContent>
      </Card>
    </div>
  );
}
