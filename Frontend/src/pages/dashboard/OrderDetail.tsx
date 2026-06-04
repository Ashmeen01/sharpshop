import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Download, MessageCircle, User, Package, MapPin,
  Phone, Mail, Calendar, CheckCircle2, Clock, Truck, ShieldCheck,
  XCircle, Loader2, FileText, ChevronRight, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

interface OrderItem {
  id: number;
  product: number;
  product_name: string;
  product_image: string | null;
  quantity: number;
  price: string;
  size?: string;
  color?: string;
}

interface Order {
  id: number;
  vendor_name: string;
  customer_name: string;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  total_amount: string;
  status: string;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: React.ElementType; step: number }> = {
  Pending:   { label: 'Pending',   color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200',    icon: Clock,         step: 1 },
  Confirmed: { label: 'Confirmed', color: 'text-blue-600',  bg: 'bg-blue-50 border-blue-200',       icon: CheckCircle2,  step: 2 },
  Shipped:   { label: 'Shipped',   color: 'text-violet-600',bg: 'bg-violet-50 border-violet-200',   icon: Truck,         step: 3 },
  Delivered: { label: 'Delivered', color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200', icon: ShieldCheck, step: 4 },
  Cancelled: { label: 'Cancelled', color: 'text-red-600',   bg: 'bg-red-50 border-red-200',         icon: XCircle,       step: 0 },
};

const STATUS_STEPS = ['Pending', 'Confirmed', 'Shipped', 'Delivered'];

function StatusProgressBar({ status }: { status: string }) {
  const currentStep = STATUS_CONFIG[status]?.step ?? 0;
  const isCancelled = status === 'Cancelled';

  return (
    <div className="w-full px-2">
      <div className="flex items-center justify-between relative">
        {/* Connector line */}
        <div className="absolute left-0 right-0 top-4 h-0.5 bg-slate-200 z-0" />
        <div
          className="absolute left-0 top-4 h-0.5 bg-primary z-0 transition-all duration-700"
          style={{ width: isCancelled ? '0%' : `${((currentStep - 1) / (STATUS_STEPS.length - 1)) * 100}%` }}
        />
        {STATUS_STEPS.map((s, i) => {
          const cfg = STATUS_CONFIG[s];
          const isActive = cfg.step <= currentStep && !isCancelled;
          const isCurrent = s === status;
          const Icon = cfg.icon;
          return (
            <div key={s} className="flex flex-col items-center z-10 gap-1.5">
              <div className={`h-8 w-8 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${
                isActive
                  ? 'bg-primary border-primary text-white shadow-md shadow-primary/20'
                  : 'bg-white border-slate-200 text-slate-400'
              } ${isCurrent ? 'ring-4 ring-primary/20 scale-110' : ''}`}>
                <Icon className="h-3.5 w-3.5" />
              </div>
              <span className={`text-[9px] font-bold uppercase tracking-wider ${isActive ? 'text-primary' : 'text-slate-400'}`}>
                {cfg.label}
              </span>
            </div>
          );
        })}
      </div>
      {isCancelled && (
        <div className="mt-3 flex items-center justify-center gap-1.5">
          <XCircle className="h-4 w-4 text-red-500" />
          <span className="text-xs font-bold text-red-500 uppercase tracking-wider">Order Cancelled</span>
        </div>
      )}
    </div>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const isStaff = user?.is_staff;
  const isVendor = user?.is_vendor;
  const canManage = isStaff || isVendor;

  const fetchOrder = async () => {
    try {
      const data = await apiCall(`/orders/${id}/`, 'GET');
      setOrder(data);
    } catch (err) {
      toast.error('Failed to load order details');
      navigate('/dashboard/orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchOrder();
  }, [id]);

  const handleStatusChange = async (newStatus: string) => {
    if (!order) return;
    setUpdatingStatus(true);
    try {
      await apiCall(`/orders/${order.id}/status/`, 'PATCH', { status: newStatus });
      toast.success(`Order status updated to ${newStatus}`);
      fetchOrder();
    } catch (err) {
      toast.error('Failed to update order status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleWhatsApp = () => {
    if (!order) return;
    const message = `Hi ${order.full_name}! Your order ${formatOrderId(order.id)} is now ${order.status}. Thank you for shopping with us!`;
    const phone = order.phone.replace(/\s+/g, '').replace('+', '');
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleDownloadReceipt = async () => {
    if (!order) return;
    setDownloadingPdf(true);
    try {
      const token = sessionStorage.getItem('access_token');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/orders/${order.id}/receipt/`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to generate receipt');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `receipt-ORD-${String(order.id).padStart(5, '0')}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('Receipt downloaded!');
    } catch (error) {
      toast.error('Could not download receipt');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const formatOrderId = (id: number) => `ORD-${String(id).padStart(5, '0')}`;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary opacity-40" />
      </div>
    );
  }

  if (!order) return null;

  const statusCfg = STATUS_CONFIG[order.status] || STATUS_CONFIG['Pending'];
  const StatusIcon = statusCfg.icon;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-[1200px] mx-auto p-4 md:p-0">
      {/* HEADER */}
      <div className="flex flex-col items-center justify-center space-y-3 pt-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/dashboard/orders')}
            className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-500 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-3xl font-light text-slate-800 tracking-tight">
            Order <span className="text-primary font-medium">{formatOrderId(order.id)}</span>
          </h1>
        </div>
        <div className="h-[1px] w-full max-w-[600px] bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
      </div>

      {/* STATUS PROGRESS CARD */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className={`h-10 w-10 rounded-full flex items-center justify-center border ${statusCfg.bg}`}>
                <StatusIcon className={`h-5 w-5 ${statusCfg.color}`} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Current Status</p>
                <p className={`text-sm font-bold ${statusCfg.color}`}>{order.status}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest hidden sm:block">Placed:</span>
              <span className="text-xs font-medium text-slate-600">{new Date(order.created_at).toLocaleString()}</span>
            </div>
          </div>

          <StatusProgressBar status={order.status} />
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: Items + Actions */}
        <div className="lg:col-span-2 space-y-6">
          {/* ORDER ITEMS */}
          <Card className="border-slate-200 shadow-sm overflow-hidden">
            <CardHeader className="pb-3 border-b border-slate-100 px-5 pt-5">
              <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-600 flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" />
                Order Items ({order.items?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 hover:bg-slate-50">
                    <TableHead className="text-[10px] uppercase font-bold text-slate-500 px-5 py-3">Product</TableHead>
                    <TableHead className="text-[10px] uppercase font-bold text-slate-500 px-3 py-3 text-center">Qty</TableHead>
                    <TableHead className="text-[10px] uppercase font-bold text-slate-500 px-3 py-3 text-right">Unit Price</TableHead>
                    <TableHead className="text-[10px] uppercase font-bold text-slate-500 px-5 py-3 text-right">Subtotal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.items?.map((item) => (
                    <TableRow key={item.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                      <TableCell className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {item.product_image ? (
                            <img
                              src={item.product_image}
                              alt={item.product_name}
                              className="h-10 w-10 rounded-lg object-cover border border-slate-100 shrink-0"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                              <Package className="h-4 w-4 text-slate-400" />
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-semibold text-slate-800">{item.product_name}</p>
                            {(item.size || item.color) && (
                              <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                                {[item.size, item.color].filter(Boolean).join(' · ')}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="px-3 py-3.5 text-center">
                        <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded-md">
                          ×{item.quantity}
                        </span>
                      </TableCell>
                      <TableCell className="px-3 py-3.5 text-right text-xs font-medium text-slate-600">
                        ₦{parseFloat(item.price).toLocaleString()}
                      </TableCell>
                      <TableCell className="px-5 py-3.5 text-right font-bold text-sm text-slate-900">
                        ₦{(parseFloat(item.price) * item.quantity).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow className="bg-primary/5">
                    <TableCell colSpan={3} className="px-5 py-4 text-[10px] font-black uppercase tracking-widest text-primary text-right">
                      Order Total
                    </TableCell>
                    <TableCell className="px-5 py-4 text-right font-black text-lg text-primary">
                      ₦{parseFloat(order.total_amount).toLocaleString()}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </CardContent>
          </Card>

          {/* ACTIONS */}
          {canManage && (
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="pb-3 border-b border-slate-100 px-5 pt-5">
                <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-600">
                  Order Management
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="flex-1 space-y-1.5 w-full">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Update Status</label>
                    <Select
                      value={order.status}
                      onValueChange={handleStatusChange}
                      disabled={updatingStatus}
                    >
                      <SelectTrigger className="h-11 rounded-xl border-slate-200 bg-white text-sm font-bold text-slate-700">
                        {updatingStatus ? (
                          <span className="flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" /> Updating...
                          </span>
                        ) : (
                          <SelectValue />
                        )}
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-slate-100 shadow-xl">
                        {Object.keys(STATUS_CONFIG).map(s => (
                          <SelectItem key={s} value={s} className="text-sm font-semibold">
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex gap-3 w-full sm:w-auto pt-5">
                    <Button
                      variant="outline"
                      className="flex-1 sm:flex-none h-11 rounded-xl border-green-200 text-green-700 hover:bg-green-50 font-bold text-xs uppercase tracking-wider"
                      onClick={handleWhatsApp}
                    >
                      <MessageCircle className="h-4 w-4 mr-2 text-green-500" />
                      WhatsApp
                    </Button>
                    <Button
                      className="flex-1 sm:flex-none h-11 rounded-xl bg-primary hover:bg-primary/90 font-bold text-xs uppercase tracking-wider shadow-lg shadow-primary/20"
                      onClick={handleDownloadReceipt}
                      disabled={downloadingPdf}
                    >
                      {downloadingPdf ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Download className="h-4 w-4 mr-2" />
                      )}
                      Receipt PDF
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* RIGHT COLUMN: Customer + Order Info */}
        <div className="space-y-6">
          {/* CUSTOMER INFO */}
          <Card className="border-slate-200 shadow-sm overflow-hidden">
            <CardHeader className="pb-3 border-b border-slate-100 px-5 pt-5">
              <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-600 flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Customer
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-black text-lg shrink-0">
                  {(order.full_name || order.customer_name || '?')[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="font-bold text-slate-900">{order.full_name || order.customer_name}</p>
                  <p className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">Customer</p>
                </div>
              </div>

              <div className="space-y-2.5">
                {order.email && (
                  <div className="flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                      <Mail className="h-3.5 w-3.5 text-slate-500" />
                    </div>
                    <span className="text-xs text-slate-600 truncate">{order.email}</span>
                  </div>
                )}
                {order.phone && (
                  <div className="flex items-center gap-2.5">
                    <div className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                      <Phone className="h-3.5 w-3.5 text-slate-500" />
                    </div>
                    <span className="text-xs text-slate-600">{order.phone}</span>
                  </div>
                )}
                {order.address && (
                  <div className="flex items-start gap-2.5">
                    <div className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-500" />
                    </div>
                    <span className="text-xs text-slate-600 leading-relaxed">{order.address}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* ORDER SUMMARY */}
          <Card className="border-slate-200 shadow-sm overflow-hidden">
            <CardHeader className="pb-3 border-b border-slate-100 px-5 pt-5">
              <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-600 flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Order Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-3">
              {[
                { label: 'Order ID', value: formatOrderId(order.id) },
                { label: 'Vendor', value: order.vendor_name || 'N/A' },
                { label: 'Items', value: `${order.items?.length || 0} product(s)` },
                { label: 'Created', value: new Date(order.created_at).toLocaleDateString() },
                { label: 'Last Updated', value: new Date(order.updated_at).toLocaleDateString() },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between items-center py-1.5 border-b border-slate-50 last:border-0">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</span>
                  <span className="text-xs font-semibold text-slate-700">{value}</span>
                </div>
              ))}

              <div className="pt-2">
                <div className={`flex items-center justify-between p-3 rounded-xl border ${statusCfg.bg}`}>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Status</span>
                  <Badge className={`text-[10px] font-black uppercase tracking-wider border-0 ${statusCfg.bg} ${statusCfg.color}`}>
                    {order.status}
                  </Badge>
                </div>
              </div>

              <div className="pt-1">
                <div className="flex items-center justify-between p-3 rounded-xl bg-primary/5 border border-primary/10">
                  <span className="text-[10px] font-black uppercase tracking-widest text-primary">Total</span>
                  <span className="text-lg font-black text-primary">₦{parseFloat(order.total_amount).toLocaleString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Download for non-managers */}
          {!canManage && (
            <Button
              className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 font-bold text-xs uppercase tracking-wider shadow-lg shadow-primary/20"
              onClick={handleDownloadReceipt}
              disabled={downloadingPdf}
            >
              {downloadingPdf ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Download className="h-4 w-4 mr-2" />
              )}
              Download Receipt
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
