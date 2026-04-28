import { useState, useEffect } from 'react';
import { Search, Calendar, CreditCard, Wallet, Receipt, Loader2, ArrowUpRight, ArrowDownRight, User } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

interface Payment {
  id: number;
  customer_name: string;
  amount: string;
  payment_method: string;
  notes: string;
  created_at: string;
}

export default function ShopPayments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchPayments = async () => {
    try {
      const data = await apiCall('/inventory/payments/', 'GET');
      setPayments(data);
    } catch (err) {
      toast.error('Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const filteredPayments = payments.filter(p => 
    p.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.notes.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.payment_method.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getMethodBadge = (method: string) => {
    switch (method.toLowerCase()) {
      case 'cash':
        return <Badge variant="secondary" className="rounded-full bg-emerald-50 text-emerald-600 border-none font-black text-[10px] uppercase px-3">Cash</Badge>;
      case 'transfer':
        return <Badge variant="secondary" className="rounded-full bg-blue-50 text-blue-600 border-none font-black text-[10px] uppercase px-3">Transfer</Badge>;
      case 'card':
        return <Badge variant="secondary" className="rounded-full bg-purple-50 text-purple-600 border-none font-black text-[10px] uppercase px-3">Card</Badge>;
      default:
        return <Badge variant="secondary" className="rounded-full bg-slate-50 text-slate-600 border-none font-black text-[10px] uppercase px-3">{method}</Badge>;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-primary tracking-tight italic uppercase">Payment Archive</h1>
          <p className="text-muted-foreground font-medium flex items-center gap-2 mt-1">
            <Receipt className="h-4 w-4 text-primary" />
            Audit trail of all in-store revenue collections
          </p>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest">Transaction History</h3>
          <div className="relative w-full md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Filter by customer, method..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-11 bg-slate-50 border-none rounded-xl"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-20 text-center space-y-4">
            <Loader2 className="h-10 w-10 text-primary animate-spin mx-auto" />
            <p className="text-xs font-black uppercase tracking-widest text-slate-400">Verifying Ledger...</p>
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-slate-50/50">
              <TableRow>
                <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-400 pl-8">Ref ID</TableHead>
                <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-400">Customer</TableHead>
                <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-400">Method</TableHead>
                <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-400">Notes / Details</TableHead>
                <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-400">Date</TableHead>
                <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-400 text-right pr-8">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPayments.map((payment) => (
                <TableRow key={payment.id} className="group hover:bg-slate-50/50 transition-colors">
                  <TableCell className="pl-8 font-bold text-slate-400 italic">#{payment.id}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center">
                        <User className="h-3 w-3 text-slate-400" />
                      </div>
                      <span className="font-black text-slate-900">{payment.customer_name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{getMethodBadge(payment.payment_method)}</TableCell>
                  <TableCell className="text-xs font-bold text-slate-500 max-w-[200px] truncate">
                    {payment.notes || <span className="italic opacity-50">No notes</span>}
                  </TableCell>
                  <TableCell className="text-xs font-bold text-slate-400">
                    {format(new Date(payment.created_at), 'MMM dd, yyyy HH:mm')}
                  </TableCell>
                  <TableCell className="text-right pr-8">
                    <div className="flex flex-col items-end">
                      <span className="text-sm font-black text-emerald-600">₦{parseFloat(payment.amount).toLocaleString()}</span>
                      <span className="text-[8px] font-black uppercase text-emerald-400 tracking-tighter">Inward Flow</span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredPayments.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="h-64 text-center">
                    <div className="flex flex-col items-center gap-4 text-slate-300">
                      <Receipt className="h-12 w-12" />
                      <p className="font-black uppercase tracking-widest text-xs">No payments recorded</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
