import { useState, useEffect } from 'react';
import { Search, Calendar, CreditCard, Wallet, Receipt, Loader2, User, Plus, Printer, Phone, Hash, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent } from '@/components/ui/card';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Payment {
  id: number;
  customer_name: string;
  customer_phone: string;
  amount: string;
  account_name: string;
  account_number: string;
  reference_no: string;
  staff_name: string;
  date_formatted: string;
  created_at: string;
  description: string;
}

interface Customer {
  id: number;
  name: string;
  phone_no: string;
  balance: string;
}

interface AccountType {
  id: number;
  name: string;
  account_number: string;
}

export default function ShopPayments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [accountTypes, setAccountTypes] = useState<AccountType[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  
  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    customer: '',
    amount: '',
    account_type: '',
    description: ''
  });

  const selectedCustomerData = customers.find(c => c.id.toString() === paymentForm.customer);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [paymentsData, customersData, accountsData] = await Promise.all([
        apiCall('/customers/payments/', 'GET'),
        apiCall('/customers/list/', 'GET'),
        apiCall('/customers/account-types/', 'GET')
      ]);
      setPayments(paymentsData);
      setCustomers(customersData);
      setAccountTypes(accountsData);
    } catch (err) {
      toast.error('Failed to load payment data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentForm.customer || !paymentForm.amount || !paymentForm.account_type) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiCall('/customers/payments/', 'POST', {
        customer: parseInt(paymentForm.customer),
        amount: parseFloat(paymentForm.amount),
        account_type: parseInt(paymentForm.account_type),
        description: paymentForm.description
      });
      toast.success('Payment recorded successfully');
      setIsAddModalOpen(false);
      setPaymentForm({ customer: '', amount: '', account_type: '', description: '' });
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to record payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredPayments = payments.filter(p => {
    const matchesSearch = 
      p.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.reference_no.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.staff_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.account_name && p.account_name.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const paymentDate = new Date(p.created_at);
    const matchesFromDate = fromDate ? paymentDate >= new Date(fromDate) : true;
    const matchesToDate = toDate ? paymentDate <= new Date(toDate) : true;

    return matchesSearch && matchesFromDate && matchesToDate;
  });

  return (
    <div className="space-y-6">
      {/* Filters Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end bg-white p-4 rounded-sm shadow-sm border border-slate-100">
        <div className="space-y-1.5">
          <Label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">FROM DATE:</Label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              type="date" 
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="pl-9 h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">TO DATE:</Label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              type="date" 
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="pl-9 h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20"
            />
          </div>
        </div>
        <div className="md:col-span-2 space-y-1.5">
          <div className="flex items-center justify-between mb-0.5">
            <div className="w-1"></div>
            <Button 
              onClick={() => setIsAddModalOpen(true)}
              className="bg-primary hover:bg-primary/90 text-white font-medium h-9 px-4 rounded-sm transition-all shadow-sm"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Payment
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search by name, phone, reference, staff..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20"
            />
          </div>
        </div>
      </div>

      <Card className="border border-slate-100 shadow-sm overflow-hidden rounded-sm">
        <CardContent className="p-0">
          <div className="bg-white">
            {loading ? (
              <div className="p-20 text-center space-y-4">
                <Loader2 className="h-10 w-10 text-primary animate-spin mx-auto" />
                <p className="text-xs font-medium uppercase tracking-widest text-slate-400">Fetching Ledger...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-[#fcfdfd] border-b border-slate-100">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11 px-6">SN</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11">AMOUNT</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11">METHOD</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11">CUSTOMER</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11">PHONE</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11">REF.</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11">DATE</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11">STAFF</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11 text-center">RECEIPT</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPayments.map((payment, index) => (
                      <TableRow key={payment.id} className="group hover:bg-slate-50/50 transition-colors border-b border-slate-50 last:border-0">
                        <TableCell className="px-6 py-3 text-slate-400 font-medium">{index + 1}</TableCell>
                        <TableCell className="py-3 text-slate-700">
                          ₦{parseFloat(payment.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="py-3">
                          <span className="text-slate-600 font-medium">{payment.account_number || payment.account_name || 'Cash'}</span>
                        </TableCell>
                        <TableCell className="py-3 text-slate-700">
                          {payment.customer_name}
                        </TableCell>
                        <TableCell className="py-3 text-slate-500 font-medium">
                          {payment.customer_phone || '---'}
                        </TableCell>
                        <TableCell className="py-3 text-slate-500 font-medium">
                          {payment.id}
                        </TableCell>
                        <TableCell className="py-3 text-slate-500 font-medium whitespace-nowrap">
                          {payment.date_formatted}
                        </TableCell>
                        <TableCell className="py-3 text-slate-500 font-medium">
                          {payment.staff_name}
                        </TableCell>
                        <TableCell className="py-3 text-center">
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="h-8 px-3 rounded-sm border-slate-200 text-slate-700 hover:bg-primary hover:text-white transition-all text-[10px] font-semibold uppercase tracking-tight flex items-center gap-1.5 active:scale-95"
                            onClick={() => window.print()}
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Receipt
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredPayments.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={9} className="h-64 text-center">
                          <div className="flex flex-col items-center gap-3 text-slate-300">
                            <Receipt className="h-10 w-10 text-slate-200" />
                            <p className="font-semibold uppercase tracking-widest text-[10px]">No payments matching filters</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-[450px] rounded-sm border-none shadow-xl">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-xl font-semibold text-slate-900 tracking-tight flex items-center gap-2">
              <Wallet className="h-5 w-5 text-[#0f4c3a]" /> Add Payment
            </DialogTitle>
            <p className="text-xs text-slate-500">Record a customer payment into an account.</p>
          </DialogHeader>
          
          <form onSubmit={handleAddPayment} className="space-y-4 py-3">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">SELECT CUSTOMER</Label>
              <Select 
                value={paymentForm.customer} 
                onValueChange={(val) => setPaymentForm({...paymentForm, customer: val})}
              >
                <SelectTrigger className="h-10 bg-slate-50 border-slate-100 rounded-sm">
                  <SelectValue placeholder="Choose a customer..." />
                </SelectTrigger>
                <SelectContent className="rounded-sm border-slate-100 shadow-lg">
                  {customers.map(c => (
                    <SelectItem key={c.id} value={c.id.toString()} className="rounded-sm">
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedCustomerData && (
                <div className="flex items-center gap-2 px-1 mt-1">
                   <span className="text-[10px] font-medium text-slate-400 uppercase tracking-tighter">Current Balance:</span>
                   <span className={`text-[11px] font-bold ${(-parseFloat(selectedCustomerData.balance)) > 0 ? 'text-slate-900' : (-parseFloat(selectedCustomerData.balance)) < 0 ? 'text-emerald-600' : 'text-slate-500'}`}>
                     {(-parseFloat(selectedCustomerData.balance)) >= 0 ? `₦${(-parseFloat(selectedCustomerData.balance)).toLocaleString()}` : `-₦${Math.abs(-parseFloat(selectedCustomerData.balance)).toLocaleString()}`}
                   </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">AMOUNT (₦)</Label>
                <Input 
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={paymentForm.amount}
                  onChange={e => setPaymentForm({...paymentForm, amount: e.target.value})}
                  className="h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-primary/20 font-medium"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">ACCOUNT</Label>
                <Select 
                  value={paymentForm.account_type} 
                  onValueChange={(val) => setPaymentForm({...paymentForm, account_type: val})}
                >
                  <SelectTrigger className="h-10 bg-slate-50 border-slate-100 rounded-sm">
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent className="rounded-sm border-slate-100 shadow-lg">
                    {accountTypes.map(acc => (
                      <SelectItem key={acc.id} value={acc.id.toString()} className="rounded-sm">
                        {acc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">DESCRIPTION</Label>
              <Input 
                placeholder="Details..."
                value={paymentForm.description}
                onChange={e => setPaymentForm({...paymentForm, description: e.target.value})}
                className="h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-primary/20"
              />
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsAddModalOpen(false)}
                className="flex-1 h-10 rounded-sm font-medium text-slate-500 border-slate-100"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting}
                className="flex-1 h-10 rounded-sm font-medium bg-primary hover:bg-primary/90 text-white transition-all active:scale-[0.98]"
              >
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Record Payment'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
