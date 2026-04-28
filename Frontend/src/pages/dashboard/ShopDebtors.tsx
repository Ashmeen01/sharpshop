import { useState, useEffect } from 'react';
import { Search, Wallet, Loader2, ArrowRight, User, AlertCircle, Phone, CreditCard, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Debtor {
  id: number;
  name: string;
  phone: string;
  balance: string;
  total_purchases: number;
}

export default function ShopDebtors() {
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Payment Modal
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedDebtor, setSelectedDebtor] = useState<Debtor | null>(null);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');

  const fetchDebtors = async () => {
    try {
      const data = await apiCall('/inventory/debtors/', 'GET');
      setDebtors(data);
    } catch (err) {
      toast.error('Failed to load debtors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDebtors();
  }, []);

  const handleRecordPayment = async () => {
    if (!selectedDebtor) return;
    
    try {
      await apiCall('/inventory/payments/', 'POST', {
        customer: selectedDebtor.id,
        amount: paymentAmount,
        payment_method: paymentMethod,
        notes: notes
      });
      toast.success('Payment recorded successfully');
      setIsPaymentModalOpen(false);
      fetchDebtors();
      // Reset form
      setPaymentAmount(0);
      setNotes('');
    } catch (err: any) {
      toast.error(err.message || 'Failed to record payment');
    }
  };

  const filteredDebtors = debtors.filter(d => 
    d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.phone.includes(searchQuery)
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-primary tracking-tight italic">Debt Management</h1>
          <p className="text-muted-foreground font-medium flex items-center gap-2 mt-1">
            <AlertCircle className="h-4 w-4 text-red-500" />
            Active accounts with outstanding balances
          </p>
        </div>
        <div className="bg-red-50 px-6 py-3 rounded-2xl border border-red-100 flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-red-500 flex items-center justify-center text-white shadow-lg shadow-red-200">
            <DollarSign className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-red-400 uppercase tracking-widest">Total Exposure</p>
            <p className="text-xl font-black text-red-600">₦{debtors.reduce((acc, d) => acc + parseFloat(d.balance), 0).toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest">Debtors Registry</h3>
          <div className="relative w-full md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search debtors..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-11 bg-slate-50 border-none rounded-xl"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-20 text-center space-y-4">
            <Loader2 className="h-10 w-10 text-primary animate-spin mx-auto" />
            <p className="text-xs font-black uppercase tracking-widest text-slate-400">Scanning Receivables...</p>
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-slate-50/50">
              <TableRow>
                <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-400 pl-8">Customer</TableHead>
                <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-400">Phone</TableHead>
                <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-400">Total Purchases</TableHead>
                <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-400">Balance Owed</TableHead>
                <TableHead className="font-black text-[10px] uppercase tracking-widest text-slate-400 text-right pr-8">Collection</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDebtors.map((debtor) => (
                <TableRow key={debtor.id} className="group hover:bg-red-50/10 transition-colors">
                  <TableCell className="pl-8">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center font-black text-slate-400">
                        {debtor.name.charAt(0)}
                      </div>
                      <span className="font-black text-slate-900">{debtor.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-bold text-slate-500">{debtor.phone}</TableCell>
                  <TableCell className="font-bold text-slate-400">₦{debtor.total_purchases.toLocaleString()}</TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-lg font-black text-red-600">₦{parseFloat(debtor.balance).toLocaleString()}</span>
                      <span className="text-[9px] font-black uppercase text-red-300 tracking-tighter">High Risk</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right pr-8">
                    <Button 
                      onClick={() => { setSelectedDebtor(debtor); setPaymentAmount(parseFloat(debtor.balance)); setIsPaymentModalOpen(true); }}
                      className="bg-primary hover:bg-primary/90 text-white rounded-xl font-black text-[10px] uppercase tracking-widest h-10 px-6 gap-2"
                    >
                      <CreditCard className="h-3 w-3" />
                      Record Payment
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {filteredDebtors.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="h-64 text-center">
                    <div className="flex flex-col items-center gap-4 text-slate-300">
                      <Wallet className="h-12 w-12" />
                      <p className="font-black uppercase tracking-widest text-xs">No outstanding debts found</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Record Payment Modal */}
      <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
        <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] p-8">
          <DialogHeader className="space-y-3">
            <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center">
              <CreditCard className="w-8 h-8 text-primary" />
            </div>
            <DialogTitle className="text-3xl font-black text-primary tracking-tight">Record Payment</DialogTitle>
            <p className="text-slate-500 font-medium">Clear outstanding balance for <span className="text-primary font-bold">{selectedDebtor?.name}</span></p>
          </DialogHeader>

          <div className="space-y-6 py-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Payment Amount (₦)</Label>
              <Input 
                type="number"
                value={paymentAmount}
                onChange={e => setPaymentAmount(parseFloat(e.target.value))}
                className="h-14 rounded-2xl bg-slate-50 border-none text-2xl font-black text-primary"
              />
              <p className="text-[10px] font-bold text-slate-400">Total Owed: ₦{parseFloat(selectedDebtor?.balance || '0').toLocaleString()}</p>
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Payment Method</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger className="h-14 rounded-2xl bg-slate-50 border-none">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Physical Cash</SelectItem>
                  <SelectItem value="transfer">Bank Transfer</SelectItem>
                  <SelectItem value="card">POS / Card</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Internal Notes</Label>
              <Input 
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Reference or receipt number..."
                className="h-14 rounded-2xl bg-slate-50 border-none"
              />
            </div>
          </div>

          <DialogFooter>
            <Button onClick={handleRecordPayment} className="w-full h-14 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl shadow-primary/20">
              Confirm Collection
              <ArrowRight className="h-5 w-5 ml-2" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
