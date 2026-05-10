import { useState, useEffect } from 'react';
import { Search, Calendar, DollarSign, Receipt, Loader2, Plus, Printer, Eye, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import { CurrencyInput } from '@/components/CurrencyInput';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface SupplierPayment {
  id: number;
  supplier_name: string;
  account_name: string;
  amount: string;
  payment_method: string;
  reference_no: string;
  created_at: string;
}

interface Supplier {
  id: number;
  full_name: string;
  phone: string;
  balance: number;
}

export default function SupplierPayments() {
  const [payments, setPayments] = useState<SupplierPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  
  const [supplierSearch, setSupplierSearch] = useState('');
  const [form, setForm] = useState({
    supplier: '',
    amount: '',
    account: '',
    method: '',
    description: ''
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [paymentsData, suppliersData, accountsData, methodsData] = await Promise.all([
        apiCall('/suppliers/payments/', 'GET'),
        apiCall('/suppliers/list/', 'GET'),
        apiCall('/customers/account-types/', 'GET'),
        apiCall('/customers/payment-methods/', 'GET')
      ]);
      setPayments(Array.isArray(paymentsData) ? paymentsData : []);
      setSuppliers(Array.isArray(suppliersData) ? suppliersData : []);
      setAccounts(Array.isArray(accountsData) ? accountsData : []);
      setPaymentMethods(Array.isArray(methodsData) ? methodsData : []);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resolveSupplier = (search: string): Supplier | undefined => {
    if (!search) return undefined;
    return suppliers.find(s => {
      const display = `${s.full_name} -- ${s.phone || 'No Phone'} -- -₦${(parseFloat(String(s.balance)) || 0).toLocaleString()}`;
      return display === search;
    });
  };

  const handleSupplierChange = (val: string) => {
    setSupplierSearch(val);
    const resolved = resolveSupplier(val);
    if (resolved) {
      setForm(prev => ({
        ...prev,
        supplier: resolved.id.toString(),
        amount: String(resolved.balance)
      }));
    } else {
      setForm(prev => ({ ...prev, supplier: '', amount: '' }));
    }
  };

  const filteredPayments = payments.filter(p => {
    const matchesSearch = 
      p.supplier_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.reference_no.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.account_name && p.account_name.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const paymentDate = new Date(p.created_at);
    const matchesFromDate = fromDate ? paymentDate >= new Date(fromDate) : true;
    const matchesToDate = toDate ? paymentDate <= new Date(toDate) : true;

    return matchesSearch && matchesFromDate && matchesToDate;
  });

  const ITEMS_PER_PAGE = 20;
  const totalPages = Math.max(1, Math.ceil(filteredPayments.length / ITEMS_PER_PAGE));
  const [currentPage, setCurrentPage] = useState(1);
  const paginated = filteredPayments.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handlePrint = () => window.print();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.supplier || !form.amount || !form.account || !form.method) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiCall('/suppliers/payments/', 'POST', {
        supplier: parseInt(form.supplier),
        amount: parseFloat(form.amount),
        account: parseInt(form.account),
        method: parseInt(form.method),
        description: form.description
      });
      toast.success('Payment recorded successfully');
      setIsModalOpen(false);
      setForm({ supplier: '', amount: '', account: '', method: '', description: '' });
      setSupplierSearch('');
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to record payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-[1400px] mx-auto p-4 md:p-0">
      {/* PROFESSIONAL HEADER SECTION */}
      <div className="flex flex-col items-center justify-center space-y-4 pt-4">
        <a 
          href="#" 
          target="_blank" 
          rel="noopener noreferrer"
          className="group hover:scale-105 transition-all duration-300 text-center cursor-pointer"
        >
          <h1 className="text-3xl font-light text-slate-800 tracking-tight group-hover:text-primary transition-colors">Supplier Payments</h1>
          <p className="text-[10px] font-semibold text-primary/40 uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-all mt-1">Export Disbursement Report</p>
        </a>
        <div className="h-[1px] w-full max-w-[600px] bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
      </div>

      <div className="w-full space-y-4">
        <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
          <CardContent className="p-0">
            
            {/* UNIQUE HORIZONTAL TOOLBAR */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 px-4 md:px-8 py-6 md:py-8 border-b border-slate-100 bg-white">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 w-full lg:w-auto">
                <Button 
                  onClick={() => setIsModalOpen(true)}
                  className="h-11 px-6 bg-primary hover:bg-primary/90 text-white rounded-lg shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto"
                >
                  <Plus className="h-4 w-4" />
                  <span className="text-[11px] font-black uppercase tracking-widest">Record Payment</span>
                </Button>

                <div className="flex flex-col gap-1 border-l-0 sm:border-l sm:pl-6 border-slate-100">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Total Disbursements</span>
                  <span className="text-xl font-light text-primary tracking-tight">
                    ₦{filteredPayments.reduce((acc, curr) => acc + parseFloat(curr.amount || '0'), 0).toLocaleString(undefined, {minimumFractionDigits: 2})}
                  </span>
                </div>
              </div>

              {/* STATS & PAGINATION (STANDARD STYLE) */}
              <div className="flex flex-col items-start lg:items-end gap-3 w-full lg:w-auto">
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === 1}>First</Button>
                  {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
                    const page = i + 1;
                    return (
                      <Button 
                        key={page} 
                        variant={currentPage === page ? 'default' : 'outline'} 
                        size="sm" 
                        className={`h-8 w-8 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`}
                        onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      >
                        {page}
                      </Button>
                    );
                  })}
                  <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === totalPages}>Last</Button>
                </div>
                <p className="text-[10px] font-medium text-slate-400">
                  Visualizing <span className="text-slate-900 font-semibold">{filteredPayments.length}</span> payment records
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex flex-col md:flex-row items-center gap-4 w-full max-w-3xl">
                <div className="relative group w-full">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                  <Input 
                    placeholder="Search by supplier, reference, or staff..." 
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                    className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                  />
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                  <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-10 text-[10px] uppercase font-bold text-slate-400 bg-white border-slate-200 rounded-xl px-4" />
                  <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-10 text-[10px] uppercase font-bold text-slate-400 bg-white border-slate-200 rounded-xl px-4" />
                </div>
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Procurement Audit Active</span>
                </div>
              </div>
            </div>
            
            <div className="w-full overflow-x-auto">
              <Table className="border-none min-w-[1000px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-b border-slate-200 hover:bg-transparent">
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 w-[50px] text-center border-r border-slate-100 uppercase">#</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Amount</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Method</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Supplier</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Reference</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Date</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Staff</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 text-center uppercase">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-20">
                        <div className="flex flex-col items-center gap-3">
                          <Loader2 className="h-6 w-6 animate-spin text-primary opacity-50" />
                          <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Loading ledger...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : paginated.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <Receipt className="h-10 w-10 text-slate-100" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">No payments found</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginated.map((payment, index) => {
                      const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                      return (
                        <TableRow key={payment.id} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                          <TableCell className="px-3 py-3 text-slate-400 text-xs text-center border-r border-slate-100 font-normal">{rowNum}</TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-900 text-xs border-r border-slate-100">
                            ₦{parseFloat(payment.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-600 text-xs border-r border-slate-100">
                            {payment.payment_method || 'Cash'}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-700 text-xs border-r border-slate-100 truncate max-w-[150px]">
                            {payment.supplier_name}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-400 text-xs border-r border-slate-100 truncate max-w-[100px] font-mono">
                            {payment.reference_no || `PAY-${payment.id.toString().padStart(4, '0')}`}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-500 text-xs border-r border-slate-100 italic">
                            {new Date(payment.created_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-600 text-xs border-r border-slate-100">
                            {payment.staff_name || 'Admin'}
                          </TableCell>
                          <TableCell className="px-3 py-3 text-center">
                            <Button variant="outline" size="sm" className="h-7 w-7 p-0 border-slate-100 text-slate-400 hover:bg-slate-50 hover:text-primary transition-all rounded-sm">
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
                {!loading && filteredPayments.length > 0 && (
                  <tfoot className="bg-slate-50/80 border-t-2 border-slate-200">
                    <TableRow>
                      <TableCell colSpan={1} className="px-4 py-4 text-[10px] text-slate-500 font-semibold uppercase text-right border-r border-slate-100">Totals</TableCell>
                      <TableCell className="px-3 py-4 text-xs font-normal text-slate-900 border-r border-slate-100">
                        ₦{filteredPayments.reduce((acc, curr) => acc + parseFloat(curr.amount || '0'), 0).toLocaleString(undefined, {minimumFractionDigits: 2})}
                      </TableCell>
                      <TableCell colSpan={6}></TableCell>
                    </TableRow>
                  </tfoot>
                )}
              </Table>
            </div>

            {/* FOOTER PAGINATION */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <div className="hidden sm:block text-[10px] text-slate-400 font-semibold uppercase tracking-widest">
                Showing {paginated.length} of {filteredPayments.length} records
              </div>
              <div className="flex items-center gap-1 ml-auto">
                <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500" onClick={() => { setCurrentPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === 1}>First</Button>
                {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
                  const page = i + 1;
                  return (
                    <Button 
                      key={page} 
                      variant={currentPage === page ? 'default' : 'outline'} 
                      size="sm" 
                      className={`h-8 w-8 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500'}`}
                      onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    >
                      {page}
                    </Button>
                  );
                })}
                <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500" onClick={() => { setCurrentPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === totalPages}>Last</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Record Payment Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[450px] rounded-[2rem] p-8 border-none shadow-2xl overflow-hidden">
          <DialogHeader className="space-y-3 text-center">
            <div className="w-16 h-16 bg-primary/5 rounded-3xl flex items-center justify-center mx-auto">
              <User className="w-8 h-8 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-2xl font-light text-primary tracking-tight">Record Supplier Payment</DialogTitle>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Authorize Procurement Settlement</p>
            </div>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Supplier (Search Name or Phone)</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  list="supplier-payment-list"
                  placeholder="Select Supplier"
                  value={supplierSearch}
                  onChange={e => handleSupplierChange(e.target.value)}
                  className="pl-9 h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20 text-xs"
                />
                <datalist id="supplier-payment-list">
                  {suppliers.map(s => (
                    <option key={s.id} value={`${s.full_name} -- ${s.phone || 'No Phone'} -- -₦${(parseFloat(String(s.balance)) || 0).toLocaleString()}`} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Method</Label>
                <Select 
                  value={form.method} 
                  onValueChange={(val) => setForm({...form, method: val})}
                >
                  <SelectTrigger className="h-10 bg-slate-50 border-slate-100 rounded-sm">
                    <SelectValue placeholder="Select Method" />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentMethods.map(m => (
                      <SelectItem key={m.id} value={m.id.toString()}>{m.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Account</Label>
                <Select 
                  value={form.account} 
                  onValueChange={(val) => setForm({...form, account: val})}
                >
                  <SelectTrigger className="h-10 bg-slate-50 border-slate-100 rounded-sm">
                    <SelectValue placeholder="Select Account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map(acc => (
                      <SelectItem key={acc.id} value={acc.id.toString()}>{acc.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Amount to Pay (₦)</Label>
              <CurrencyInput 
                required
                placeholder="0.00"
                value={form.amount}
                onValueChange={val => setForm({...form, amount: val})}
                className="h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20 font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Description / Reference</Label>
              <Input 
                placeholder="Details..."
                value={form.description}
                onChange={e => setForm({...form, description: e.target.value})}
                className="h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20 text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="h-10 rounded-sm font-bold text-xs uppercase border-slate-200">Cancel</Button>
              <Button type="submit" disabled={isSubmitting} className="h-10 px-8 rounded-sm font-bold text-xs uppercase bg-primary hover:bg-primary/90 text-white shadow-sm">
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Record Payment'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
