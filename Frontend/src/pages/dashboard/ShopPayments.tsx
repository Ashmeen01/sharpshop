import { useState, useEffect } from 'react';
import { Search, Calendar, CreditCard, Wallet, Receipt, Loader2, User, Plus, Printer, Phone, Hash, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { useLocation, useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CurrencyInput } from '@/components/CurrencyInput';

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
  payment_method: string;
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

interface PaymentMethod {
  id: number;
  name: string;
}

export default function ShopPayments() {
  const navigate = useNavigate();
  const location = useLocation();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [accountTypes, setAccountTypes] = useState<AccountType[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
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
    method: '',
    sale: '',
    description: ''
  });
  const [customerSales, setCustomerSales] = useState<any[]>([]);
  const [loadingSales, setLoadingSales] = useState(false);

  const selectedCustomerData = customers.find(c => c.id.toString() === paymentForm.customer);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [paymentsData, customersData, accountsData, methodsData] = await Promise.all([
        apiCall('/customers/payments/', 'GET'),
        apiCall('/customers/list/', 'GET'),
        apiCall('/customers/account-types/', 'GET'),
        apiCall('/customers/payment-methods/', 'GET')
      ]);
      setPayments(paymentsData);
      setCustomers(customersData);
      setAccountTypes(accountsData);
      setPaymentMethods(methodsData);
      
      // Set default method if available
      if (methodsData.length > 0 && !paymentForm.method) {
        setPaymentForm(prev => ({ ...prev, method: methodsData[0].id.toString() }));
      }
    } catch (err) {
      toast.error('Failed to load payment data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    
    // Handle pre-selected customer/sale from navigation state
    if (location.state?.preSelectCustomer) {
      setPaymentForm(prev => ({
        ...prev,
        customer: location.state.preSelectCustomer.toString(),
        sale: location.state.preSelectSale ? location.state.preSelectSale.toString() : ''
      }));
      setIsAddModalOpen(true);
    }
  }, [location.state]);

  useEffect(() => {
    const fetchSales = async () => {
      if (!paymentForm.customer) {
        setCustomerSales([]);
        return;
      }
      setLoadingSales(true);
      try {
        const sales = await apiCall(`/customers/sales/?customer=${paymentForm.customer}&status=Confirmed`, 'GET');
        setCustomerSales(sales);
      } catch (err) {
        console.error('Failed to fetch sales', err);
      } finally {
        setLoadingSales(false);
      }
    };
    fetchSales();
  }, [paymentForm.customer]);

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
        method: parseInt(paymentForm.method),
        sale: (paymentForm.sale && paymentForm.sale !== 'none') ? parseInt(paymentForm.sale) : null,
        description: paymentForm.description
      });
      toast.success('Payment recorded successfully');
      setIsAddModalOpen(false);
      setPaymentForm({ customer: '', amount: '', account_type: '', description: '' });
      fetchData();
    } catch (err) {
      const error = err as Error;
      toast.error(error.message || 'Failed to record payment');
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

  const ITEMS_PER_PAGE = 20;
  const totalPages = Math.max(1, Math.ceil(filteredPayments.length / ITEMS_PER_PAGE));
  const [currentPage, setCurrentPage] = useState(1);
  const paginated = filteredPayments.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handlePrintReceipt = async (paymentId: number) => {
    try {
      const token = sessionStorage.getItem('access_token');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/customers/payments/${paymentId}/receipt/`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Failed to generate receipt');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
      
      // Clean up the URL object after a short delay
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error('Could not load receipt PDF');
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
          <h1 className="text-3xl font-light text-slate-800 tracking-tight group-hover:text-primary transition-colors">Payment Ledger</h1>
          <p className="text-[10px] font-semibold text-primary/40 uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-all mt-1">Export Payments Report</p>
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
                  onClick={() => setIsAddModalOpen(true)}
                  className="h-11 px-6 bg-primary hover:bg-primary/90 text-white rounded-lg shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto"
                >
                  <Plus className="h-4 w-4" />
                  <span className="text-[11px] font-black uppercase tracking-widest">Add Payment</span>
                </Button>

                <div className="flex flex-col gap-1 border-l-0 sm:border-l sm:pl-6 border-slate-100">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Total Collections</span>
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
                    placeholder="Search by customer, reference, or staff..." 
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
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Revenue Tracking Active</span>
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
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Customer</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Phone</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Ref.</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Date</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Staff</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 text-center uppercase">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-20">
                        <div className="flex flex-col items-center gap-3">
                          <Loader2 className="h-6 w-6 animate-spin text-primary opacity-50" />
                          <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Fetching ledger...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : paginated.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-20">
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
                            {payment.customer_name}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-500 text-xs border-r border-slate-100 italic">
                            {payment.customer_phone || '—'}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-400 text-xs border-r border-slate-100 truncate max-w-[100px]">
                            {payment.reference_no || payment.id}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-500 text-xs border-r border-slate-100 italic">
                            {payment.date_formatted}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-600 text-xs border-r border-slate-100">
                            {payment.staff_name}
                          </TableCell>
                          <TableCell className="px-3 py-3 text-center">
                            <Button variant="outline" size="sm" className="h-7 w-7 p-0 border-slate-100 text-slate-400 hover:bg-slate-50 hover:text-primary transition-all rounded-sm" onClick={() => handlePrintReceipt(payment.id)}>
                              <Printer className="h-3.5 w-3.5" />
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
                      <TableCell colSpan={7}></TableCell>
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

      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-[450px] rounded-[2rem] p-8 border-none shadow-2xl overflow-hidden">
          <DialogHeader className="space-y-3 text-center">
            <div className="w-16 h-16 bg-primary/5 rounded-3xl flex items-center justify-center mx-auto">
              <Wallet className="w-8 h-8 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-2xl font-light text-primary tracking-tight">Add Payment</DialogTitle>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Record Settlement Transaction</p>
            </div>
          </DialogHeader>
          
          <form onSubmit={handleAddPayment} className="space-y-4 py-3">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">SELECT CUSTOMER</Label>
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
                   <span className={`text-[11px] font-medium ${(-parseFloat(selectedCustomerData.balance)) > 0 ? 'text-slate-900' : (-parseFloat(selectedCustomerData.balance)) < 0 ? 'text-emerald-600' : 'text-slate-500'}`}>
                     {(-parseFloat(selectedCustomerData.balance)) >= 0 ? `₦${(-parseFloat(selectedCustomerData.balance)).toLocaleString()}` : `-₦${Math.abs(-parseFloat(selectedCustomerData.balance)).toLocaleString()}`}
                   </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">METHOD</Label>
                <Select 
                  value={paymentForm.method} 
                  onValueChange={(val) => setPaymentForm({...paymentForm, method: val})}
                >
                  <SelectTrigger className="h-10 bg-slate-50 border-slate-100 rounded-sm">
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent className="rounded-sm border-slate-100 shadow-lg">
                    {paymentMethods.map(m => (
                      <SelectItem key={m.id} value={m.id.toString()} className="rounded-sm">
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">ACCOUNT</Label>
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
              <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">APPLY TO INVOICE (OPTIONAL)</Label>
              <Select 
                value={paymentForm.sale} 
                onValueChange={(val) => setPaymentForm({...paymentForm, sale: val})}
                disabled={loadingSales || !paymentForm.customer}
              >
                <SelectTrigger className="h-10 bg-slate-50 border-slate-100 rounded-sm">
                  <SelectValue placeholder={loadingSales ? "Loading invoices..." : "Select an invoice..."} />
                </SelectTrigger>
                <SelectContent className="rounded-sm border-slate-100 shadow-lg">
                  <SelectItem value="none" className="text-slate-400">General Payment (No Invoice)</SelectItem>
                  {customerSales.map(s => (
                    <SelectItem key={s.id} value={s.id.toString()} className="rounded-sm">
                      {s.invoice_no} (₦{parseFloat(s.total_amount).toLocaleString()})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {paymentForm.sale && paymentForm.sale !== 'none' && (
                <p className="text-[9px] text-emerald-600 font-medium px-1">This payment will be linked to the selected invoice.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">AMOUNT (₦)</Label>
              <CurrencyInput 
                required
                placeholder="0.00"
                value={paymentForm.amount}
                onValueChange={val => setPaymentForm({...paymentForm, amount: val})}
                className="h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-primary/20 font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">DESCRIPTION</Label>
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
