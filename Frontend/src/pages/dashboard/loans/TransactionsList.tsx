import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiCall } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { Badge } from '@/components/ui/badge';
import { Search, Plus, Loader2, Calendar, Package, FileText } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const ITEMS_PER_PAGE = 20;

const TransactionsList = () => {
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isRepayOpen, setIsRepayOpen] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<any>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    borrower: '', account_removed_from: '', amount_given: '',
    date_given: new Date().toISOString().split('T')[0], due_date: '', description: ''
  });

  const [repayData, setRepayData] = useState({
    payment_method: '', amount_paid: '', notes: ''
  });

  const { data: transactions, isLoading } = useQuery({
    queryKey: ['loan-transactions'],
    queryFn: () => apiCall('/loans/transactions/', 'GET')
  });

  const { data: borrowers } = useQuery({
    queryKey: ['borrowers'],
    queryFn: () => apiCall('/loans/borrowers/', 'GET')
  });

  const { data: accounts } = useQuery({
    queryKey: ['account-types'],
    queryFn: () => apiCall('/customers/account-types/', 'GET')
  });

  const createLoan = useMutation({
    mutationFn: (data: typeof formData) => apiCall('/loans/transactions/', 'POST', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loan-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['loan-analytics'] });
      setIsAddOpen(false);
      toast({ title: 'Success', description: 'Loan transaction created successfully' });
      setFormData({ borrower: '', account_removed_from: '', amount_given: '', date_given: new Date().toISOString().split('T')[0], due_date: '', description: '' });
    },
    onError: (err: any) => {
      toast({ title: 'Error', description: err.message || 'Failed to create loan', variant: 'destructive' });
    }
  });

  const addRepayment = useMutation({
    mutationFn: (data: {id: number, payload: typeof repayData}) => apiCall(`/loans/transactions/${data.id}/repay/`, 'POST', data.payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loan-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['loan-analytics'] });
      setIsRepayOpen(false);
      toast({ title: 'Success', description: 'Repayment recorded successfully' });
      setRepayData({ payment_method: '', amount_paid: '', notes: '' });
    },
    onError: (err: any) => {
      toast({ title: 'Error', description: err.message || 'Failed to record repayment', variant: 'destructive' });
    }
  });

  const filtered = (transactions || []).filter((t: any) => {
    const matchesSearch = t.transaction_reference?.toLowerCase().includes(search.toLowerCase()) ||
      t.borrower_details?.full_name?.toLowerCase().includes(search.toLowerCase());
    let matchesDate = true;
    if (t.date_given) {
      const d = new Date(t.date_given);
      if (startDate) { const s = new Date(startDate); s.setHours(0,0,0,0); if (d < s) matchesDate = false; }
      if (endDate) { const e = new Date(endDate); e.setHours(23,59,59,999); if (d > e) matchesDate = false; }
    }
    return matchesSearch && matchesDate;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleReport = async (id: number) => {
    try {
      const token = sessionStorage.getItem('access_token');
      const response = await fetch(`${import.meta.env.VITE_API_URL}/loans/statements/${id}/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to generate report');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch {
      toast({ title: 'Error', description: 'Failed to generate loan report', variant: 'destructive' });
    }
  };

  const handleExportDailyReport = async () => {
    try {
      const token = sessionStorage.getItem('access_token');
      const queryParams = new URLSearchParams();
      if (startDate) queryParams.append('start_date', startDate);
      if (endDate) queryParams.append('end_date', endDate);
      
      const response = await fetch(`${import.meta.env.VITE_API_URL}/loans/daily-report/pdf/?${queryParams.toString()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to generate report');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch {
      toast({ title: 'Error', description: 'Failed to generate daily loan report', variant: 'destructive' });
    }
  };

  const handlePrintReceipt = async (id: number, type: 'loan' | 'repayment') => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/loans/receipts/${type}/${id}/`, {
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('access_token')}` }
      });
      if (!response.ok) throw new Error('Failed to generate PDF');
      const blob = await response.blob();
      window.open(window.URL.createObjectURL(blob), '_blank');
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Failed to download receipt', variant: 'destructive' });
    }
  };

  if (isLoading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
        <CardContent className="p-0">

          {/* TOOLBAR */}
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 px-4 md:px-8 py-6 md:py-8 border-b border-slate-100 bg-white">
            <div className="flex flex-col gap-2 w-full lg:w-auto">
              <div className="flex items-center gap-2 mb-1">
                <Calendar className="h-4 w-4 text-primary" />
                <span className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">Analysis Period</span>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-100 shadow-inner">
                <div className="flex items-center bg-white/50 rounded-lg px-2 flex-1">
                  <Input type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); setCurrentPage(1); }} className="h-9 flex-1 bg-transparent border-none text-xs font-bold text-slate-700 focus-visible:ring-0 cursor-pointer min-w-[110px]" />
                  <div className="h-4 w-[1px] bg-slate-200 mx-2 hidden sm:block" />
                  <Input type="date" value={endDate} onChange={(e) => { setEndDate(e.target.value); setCurrentPage(1); }} className="h-9 flex-1 bg-transparent border-none text-xs font-bold text-slate-700 focus-visible:ring-0 cursor-pointer min-w-[110px]" />
                </div>
              </div>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-3 w-full lg:w-auto">
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === 1}>First</Button>
                {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
                  const page = i + 1;
                  return (
                    <Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-8 w-8 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`} onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{page}</Button>
                  );
                })}
                <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === totalPages}>Last</Button>
              </div>
              <p className="text-[10px] font-medium text-slate-400">
                Visualizing <span className="text-slate-900 font-semibold">{filtered.length}</span> loan records
              </p>
            </div>
          </div>

          {/* SEARCH + ISSUE LOAN */}
          <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative group w-full max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
              <Input placeholder="Filter by borrower or reference..." value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm" />
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-primary" />
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Loan Ledger</span>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleExportDailyReport} 
                className="h-9 px-4 text-[10px] font-semibold uppercase gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                <FileText className="h-3.5 w-3.5" /> Export Daily PDF
              </Button>
              <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="h-9 px-4 text-[10px] font-semibold uppercase gap-1.5">
                    <Plus className="h-3.5 w-3.5" /> Issue Loan
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader><DialogTitle>Issue New Loan</DialogTitle></DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label>Borrower *</Label>
                      <Select onValueChange={(v) => setFormData({...formData, borrower: v})}>
                        <SelectTrigger><SelectValue placeholder="Select Borrower" /></SelectTrigger>
                        <SelectContent>{borrowers?.map((b: any) => (<SelectItem key={b.id} value={b.id.toString()}>{b.full_name}</SelectItem>))}</SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label>Source Account *</Label>
                      <Select onValueChange={(v) => setFormData({...formData, account_removed_from: v})}>
                        <SelectTrigger><SelectValue placeholder="Select Source Account" /></SelectTrigger>
                        <SelectContent>{accounts?.map((a: any) => (<SelectItem key={a.id} value={a.id.toString()}>{a.name}</SelectItem>))}</SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label>Amount (₦) *</Label>
                        <Input type="number" value={formData.amount_given} onChange={e => setFormData({...formData, amount_given: e.target.value})} />
                      </div>
                      <div className="grid gap-2">
                        <Label>Date Given *</Label>
                        <Input type="date" value={formData.date_given} onChange={e => setFormData({...formData, date_given: e.target.value})} />
                      </div>
                    </div>
                    <div className="grid gap-2">
                      <Label>Due Date (Optional)</Label>
                      <Input type="date" value={formData.due_date} onChange={e => setFormData({...formData, due_date: e.target.value})} />
                    </div>
                    <div className="grid gap-2">
                      <Label>Notes/Description</Label>
                      <Input value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
                    </div>
                    <Button className="w-full mt-2" onClick={() => createLoan.mutate(formData)} disabled={!formData.borrower || !formData.account_removed_from || !formData.amount_given || createLoan.isPending}>
                      {createLoan.isPending ? 'Processing...' : 'Confirm Loan Issue'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* TABLE */}
          <div className="w-full overflow-x-auto">
            <Table className="border-none w-full min-w-[900px]">
              <TableHeader className="bg-slate-50">
                <TableRow className="border-b border-slate-200 hover:bg-transparent">
                  <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-2 w-[4%] text-center border-r border-slate-100 uppercase">SN</TableHead>
                  <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-2 w-[15%] border-r border-slate-100 uppercase">Borrower</TableHead>
                  <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-2 w-[10%] border-r border-slate-100 uppercase">Date</TableHead>
                  <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-2 w-[11%] border-r border-slate-100 text-left uppercase">Amount</TableHead>
                  <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-2 w-[11%] border-r border-slate-100 text-left uppercase">Paid Amt</TableHead>
                  <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-2 w-[11%] border-r border-slate-100 text-left uppercase">Balance</TableHead>
                  <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-2 w-[9%] border-r border-slate-100 uppercase">Status</TableHead>
                  <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-2 w-[11%] border-r border-slate-100 uppercase">Staff</TableHead>
                  <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-2 w-[18%] text-center uppercase">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginated.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-20">
                      <div className="flex flex-col items-center gap-2">
                        <Package className="h-10 w-10 text-slate-100" />
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest italic">No loan transactions found</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginated.map((t: any, index: number) => {
                    const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                    return (
                      <TableRow key={t.id} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                        <TableCell className="px-2 py-3 text-slate-400 text-xs text-center border-r border-slate-100 font-normal">{rowNum}</TableCell>
                        <TableCell className="px-2 py-3 font-normal text-slate-700 text-xs border-r border-slate-100 truncate overflow-hidden">
                          {t.borrower_details?.full_name || '-'}
                        </TableCell>
                        <TableCell className="px-2 py-3 font-normal text-slate-600 text-xs border-r border-slate-100">
                          {t.date_given ? new Date(t.date_given).toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' }) : '-'}
                        </TableCell>
                        <TableCell className="px-2 py-3 font-normal text-black text-xs border-r border-slate-100 text-left">
                          ₦{Number(t.amount_given || 0).toLocaleString()}
                        </TableCell>
                        <TableCell className="px-2 py-3 font-normal text-black text-xs border-r border-slate-100 text-left">
                          ₦{Number(t.amount_returned || 0).toLocaleString()}
                        </TableCell>
                        <TableCell className="px-2 py-3 font-normal text-black text-xs border-r border-slate-100 text-left">
                          ₦{Number(t.remaining_balance || 0).toLocaleString()}
                        </TableCell>
                        <TableCell className="px-2 py-3 border-r border-slate-100 text-center">
                          <Badge variant={t.status === 'completed' ? 'default' : t.status === 'overdue' ? 'destructive' : 'secondary'} className={`text-[10px] ${t.status === 'completed' ? 'bg-green-600 hover:bg-green-700' : ''}`}>
                            {t.status?.toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-2 py-3 text-slate-600 text-[11px] border-r border-slate-100 font-normal">
                          {t.created_by_name || 'System'}
                        </TableCell>
                        <TableCell className="px-1 py-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button onClick={() => handleReport(t.id)} variant="outline" size="sm" className="h-7 px-2 text-[9px] font-semibold uppercase bg-white text-slate-700 border-slate-200 hover:bg-primary/5 hover:text-primary transition-all rounded-md gap-1">
                              <FileText className="h-3 w-3" /> Report
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="sm" className="h-7 px-2 text-[9px] font-semibold uppercase bg-white text-slate-700 border-slate-200 hover:bg-slate-50 transition-all rounded-md">Actions</Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {Number(t.remaining_balance) > 0 && (
                                  <DropdownMenuItem onClick={() => { setSelectedLoan(t); setIsRepayOpen(true); }}>Record Repayment</DropdownMenuItem>
                                )}
                                <DropdownMenuItem onClick={() => handlePrintReceipt(t.id, 'loan')}>Print Disbursement</DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
              {filtered.length > 0 && (
                <tfoot className="bg-slate-50/80 border-t-2 border-slate-200">
                  <TableRow>
                    <TableCell colSpan={3} className="px-4 py-4 text-[10px] text-slate-500 font-semibold uppercase text-right border-r border-slate-100">Totals</TableCell>
                    <TableCell className="px-3 py-4 text-xs text-slate-900 font-normal border-r border-slate-100 text-left">
                      ₦{filtered.reduce((acc: number, c: any) => acc + Number(c.amount_given || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="px-3 py-4 text-xs text-slate-900 font-normal border-r border-slate-100 text-left">
                      ₦{filtered.reduce((acc: number, c: any) => acc + Number(c.amount_returned || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="px-3 py-4 text-xs text-slate-900 font-normal border-r border-slate-100 text-left">
                      ₦{filtered.reduce((acc: number, c: any) => acc + Number(c.remaining_balance || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell colSpan={3} className="px-4 py-4"></TableCell>
                  </TableRow>
                </tfoot>
              )}
            </Table>
          </div>

          {/* FOOTER PAGINATION */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-white">
            <div className="hidden sm:block text-[10px] text-slate-400 font-semibold uppercase tracking-widest">
              Showing {paginated.length} of {filtered.length} records
            </div>
            <div className="flex items-center gap-1 ml-auto">
              <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500" onClick={() => { setCurrentPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === 1}>First</Button>
              {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
                const page = i + 1;
                return (
                  <Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-8 w-8 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500'}`} onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{page}</Button>
                );
              })}
              <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500" onClick={() => { setCurrentPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === totalPages}>Last</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* REPAY DIALOG */}
      <Dialog open={isRepayOpen} onOpenChange={setIsRepayOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Record Repayment</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="bg-slate-50 p-3 rounded-lg border text-sm">
              <div className="flex justify-between mb-1"><span className="text-muted-foreground">Borrower:</span> <span className="font-medium">{selectedLoan?.borrower_details?.full_name}</span></div>
              <div className="flex justify-between mb-1"><span className="text-muted-foreground">Total Loan:</span> <span className="font-medium">₦{Number(selectedLoan?.amount_given || 0).toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Pending Balance:</span> <span className="font-bold text-orange-600">₦{Number(selectedLoan?.remaining_balance || 0).toLocaleString()}</span></div>
            </div>
            <div className="grid gap-2">
              <Label>Receiving Account *</Label>
              <Select onValueChange={(v) => setRepayData({...repayData, payment_method: v})}>
                <SelectTrigger><SelectValue placeholder="Select Account" /></SelectTrigger>
                <SelectContent>{accounts?.map((a: any) => (<SelectItem key={a.id} value={a.id.toString()}>{a.name}</SelectItem>))}</SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Repayment Amount (₦) *</Label>
              <Input type="number" value={repayData.amount_paid} onChange={e => setRepayData({...repayData, amount_paid: e.target.value})} max={selectedLoan?.remaining_balance} />
            </div>
            <div className="grid gap-2">
              <Label>Notes</Label>
              <Input value={repayData.notes} onChange={e => setRepayData({...repayData, notes: e.target.value})} />
            </div>
            <Button className="w-full mt-2" onClick={() => addRepayment.mutate({id: selectedLoan.id, payload: repayData})} disabled={!repayData.payment_method || !repayData.amount_paid || addRepayment.isPending || Number(repayData.amount_paid) > Number(selectedLoan?.remaining_balance)}>
              {addRepayment.isPending ? 'Processing...' : 'Confirm Repayment'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TransactionsList;
