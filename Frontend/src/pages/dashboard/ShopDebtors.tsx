import { useState, useEffect } from 'react';
import { Search, Wallet, Loader2, ArrowRight, CreditCard, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Debtor {
  id: number;
  name: string;
  phone: string;
  balance: string;
  total_sales: number;
  total_paid: number;
  updated_at: string;
  type: 'shop' | 'market';
}

const ITEMS_PER_PAGE = 20;

export default function ShopDebtors() {
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  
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
        type: selectedDebtor.type,
        amount: paymentAmount,
        payment_method: paymentMethod,
        notes: notes
      });
      toast.success('Payment recorded successfully');
      setIsPaymentModalOpen(false);
      fetchDebtors();
      setPaymentAmount(0);
      setNotes('');
    } catch (err: unknown) {
      const error = err as { message?: string };
      toast.error(error.message || 'Failed to record payment');
    }
  };

  const filteredDebtors = (debtors || []).filter(d => 
    (d.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (d.phone || '').includes(searchQuery)
  );

  const totalPages = Math.max(1, Math.ceil(filteredDebtors.length / ITEMS_PER_PAGE));
  const paginated = filteredDebtors.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handlePrint = () => window.print();

  // Calculate total exposure (Balance in my system is Sales - Paid, but in image it's Paid - Sales)
  const totalBalance = debtors.reduce((acc, d) => acc + (d.total_paid - d.total_sales), 0);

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
          <h1 className="text-3xl font-light text-slate-800 tracking-tight group-hover:text-primary transition-colors">Debtors Ledger</h1>
          <p className="text-[10px] font-semibold text-primary/40 uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-all mt-1">Export Debtors Report</p>
        </a>
        <div className="h-[1px] w-full max-w-[600px] bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
      </div>

      <div className="w-full space-y-4">
        <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
          <CardContent className="p-0">
            
            {/* UNIQUE HORIZONTAL TOOLBAR */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 px-4 md:px-8 py-6 md:py-8 border-b border-slate-100 bg-white">
              <div className="flex flex-col gap-2 w-full lg:w-auto">
                <div className="flex items-center gap-2 mb-1">
                  <DollarSign className="h-4 w-4 text-red-500" />
                  <span className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">Total Receivables</span>
                </div>
                <div className="flex items-center bg-red-50/50 px-4 py-2 rounded-xl border border-red-100 shadow-inner">
                  <span className="text-xl font-light text-red-600 tracking-tight">₦{Math.abs(totalBalance).toLocaleString()}</span>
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
                  Visualizing <span className="text-slate-900 font-semibold">{filteredDebtors.length}</span> outstanding balances
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative group w-full max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Filter by customer name or phone number..." 
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                />
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-red-500" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Active Collections</span>
                </div>
              </div>
            </div>
            
            <div className="w-full overflow-x-auto">
              <Table className="border-none min-w-[1000px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-b border-slate-200 hover:bg-transparent">
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 w-[50px] text-center border-r border-slate-100 uppercase">#</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Customer Name</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Phone</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Total Sales</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Total Paid</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Balance</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Last Active</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 text-center uppercase">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-20">
                        <div className="flex flex-col items-center gap-3">
                          <Loader2 className="h-6 w-6 animate-spin text-primary opacity-50" />
                          <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Scanning Receivables...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : paginated.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <Wallet className="h-10 w-10 text-slate-100" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">No debtors found</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginated.map((debtor, index) => {
                      const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                      const balance = debtor.total_paid - debtor.total_sales;
                      return (
                        <TableRow key={debtor.id} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                          <TableCell className="px-3 py-3 text-slate-400 text-xs text-center border-r border-slate-100 font-normal">{rowNum}</TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-700 text-xs border-r border-slate-100 truncate max-w-[200px]">
                            {debtor.name}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-600 text-xs border-r border-slate-100">
                            {debtor.phone}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-900 text-xs border-r border-slate-100">
                            ₦{(debtor.total_sales || 0).toLocaleString()}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-900 text-xs border-r border-slate-100">
                            ₦{(debtor.total_paid || 0).toLocaleString()}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-xs border-r border-slate-100">
                            <span className={balance < 0 ? 'text-red-600' : 'text-green-600'}>
                              {balance < 0 ? '-' : ''}₦{Math.abs(balance).toLocaleString()}
                            </span>
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-400 text-xs border-r border-slate-100 italic">
                            {new Date(debtor.updated_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </TableCell>
                          <TableCell className="px-3 py-3 text-center">
                            <Button
                              size="sm"
                              onClick={() => { setSelectedDebtor(debtor); setPaymentAmount(parseFloat(debtor.balance)); setIsPaymentModalOpen(true); }}
                              className="h-7 px-3 text-[10px] font-semibold uppercase bg-primary text-white hover:bg-primary/90 transition-all rounded-sm shadow-sm"
                            >
                              Collect
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
                {!loading && filteredDebtors.length > 0 && (
                  <tfoot className="bg-slate-50/80 border-t-2 border-slate-200">
                    <TableRow>
                      <TableCell colSpan={3} className="px-4 py-4 text-[10px] text-slate-500 font-semibold uppercase text-right border-r border-slate-100">Ledger Totals</TableCell>
                      <TableCell className="px-3 py-4 text-xs text-slate-900 font-normal border-r border-slate-100">
                        ₦{filteredDebtors.reduce((acc, d) => acc + (d.total_sales || 0), 0).toLocaleString()}
                      </TableCell>
                      <TableCell className="px-3 py-4 text-xs text-slate-900 font-normal border-r border-slate-100">
                        ₦{filteredDebtors.reduce((acc, d) => acc + (d.total_paid || 0), 0).toLocaleString()}
                      </TableCell>
                      <TableCell className="px-3 py-4 text-xs text-red-600 font-normal border-r border-slate-100">
                        -₦{Math.abs(filteredDebtors.reduce((acc, d) => acc + (d.total_paid - d.total_sales), 0)).toLocaleString()}
                      </TableCell>
                      <TableCell colSpan={2}></TableCell>
                    </TableRow>
                  </tfoot>
                )}
              </Table>
            </div>

            {/* FOOTER PAGINATION */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <div className="hidden sm:block text-[10px] text-slate-400 font-semibold uppercase tracking-widest">
                Showing {paginated.length} of {filteredDebtors.length} records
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
      <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
        <DialogContent className="sm:max-w-[450px] rounded-[2.5rem] p-8">
          <DialogHeader className="space-y-3">
            <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center">
              <CreditCard className="w-8 h-8 text-primary" />
            </div>
            <DialogTitle className="text-3xl font-medium text-primary tracking-tight">Record Payment</DialogTitle>
            <p className="text-slate-500 font-medium">Clear outstanding balance for <span className="text-primary font-medium">{selectedDebtor?.name}</span></p>
          </DialogHeader>

          <div className="space-y-6 py-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Payment Amount (₦)</Label>
              <Input 
                type="number"
                value={paymentAmount}
                onChange={e => setPaymentAmount(parseFloat(e.target.value))}
                className="h-14 rounded-2xl bg-slate-50 border-none text-2xl font-medium text-primary"
              />
              <p className="text-[10px] font-medium text-slate-400">Total Owed: ₦{(parseFloat(selectedDebtor?.balance || '0') || 0).toLocaleString()}</p>
            </div>

            <div className="space-y-2">
              <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Payment Method</Label>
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
              <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Internal Notes</Label>
              <Input 
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Reference or receipt number..."
                className="h-14 rounded-2xl bg-slate-50 border-none"
              />
            </div>
          </div>

          <DialogFooter>
            <Button onClick={handleRecordPayment} className="w-full h-14 rounded-2xl font-medium uppercase tracking-widest text-sm shadow-xl shadow-primary/20">
              Confirm Collection
              <ArrowRight className="h-5 w-5 ml-2" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
