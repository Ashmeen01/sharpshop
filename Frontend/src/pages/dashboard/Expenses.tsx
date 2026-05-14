import { useState, useEffect, useCallback } from 'react';
import { 
  Plus, 
  Search, 
  Edit, 
  Filter, 
  DollarSign, 
  Calendar, 
  Loader2, 
  Package,
  Clock,
  ArrowRight
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CurrencyInput } from '@/components/CurrencyInput';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';

interface Expense {
  id: number;
  category: number;
  category_name: string;
  description: string;
  amount: string | number;
  expense_date: string;
  created_at?: string;
}

interface Category {
  id: number;
  name: string;
}

const formatCurrency = (amount: number) => {
  const isNegative = amount < 0;
  const absoluteAmount = Math.abs(amount).toLocaleString(undefined, { minimumFractionDigits: 2 });
  return `${isNegative ? '-' : ''}₦${absoluteAmount}`;
};

export default function Expenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  
  const [newExpense, setNewExpense] = useState({
    description: '',
    amount: '',
    category: '',
    expense_date: new Date().toISOString().split('T')[0]
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [expensesData, categoriesData] = await Promise.all([
        apiCall('/expenses/', 'GET'),
        apiCall('/expenses/categories/', 'GET')
      ]);
      setExpenses(Array.isArray(expensesData) ? expensesData : []);
      setCategories(Array.isArray(categoriesData) ? categoriesData : []);
    } catch (err) {
      console.error("Fetch error", err);
      toast.error("Failed to load expenses");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiCall('/expenses/', 'POST', newExpense);
      toast.success("Expense added successfully");
      setIsAddOpen(false);
      setNewExpense({
        description: '',
        amount: '',
        category: '',
        expense_date: new Date().toISOString().split('T')[0]
      });
      fetchData();
    } catch (err) {
      toast.error("Failed to add expense");
    }
  };

  const filteredExpenses = Array.isArray(expenses) ? expenses.filter(expense => {
    const desc = expense?.description || '';
    const cat = expense?.category_name || '';
    const expDate = expense?.expense_date ? new Date(expense.expense_date) : null;
    
    const matchesSearch = desc.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         cat.toLowerCase().includes(searchTerm.toLowerCase());
    
    let matchesDate = true;
    if (expDate) {
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        if (expDate < start) matchesDate = false;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (expDate > end) matchesDate = false;
      }
    }
                         
    return matchesSearch && matchesDate;
  }) : [];

  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const ITEMS_PER_PAGE = 20;
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(filteredExpenses.length / ITEMS_PER_PAGE));
  const paginated = filteredExpenses.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-[1400px] mx-auto p-4 md:p-0">
      {/* PROFESSIONAL HEADER SECTION */}
      <div className="flex flex-col items-center justify-center space-y-4 pt-4">
        <div className="text-center">
          <h1 className="text-3xl font-light text-slate-800 tracking-tight">Business Expenses</h1>
          <p className="text-[10px] font-semibold text-primary/60 uppercase tracking-[0.2em] mt-1">Operational Cost Management</p>
        </div>
        <div className="h-[1px] w-full max-w-[600px] bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
      </div>

      <div className="w-full space-y-4">
        <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
          <CardContent className="p-0">
            
            {/* UNIQUE HORIZONTAL TOOLBAR */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 px-4 md:px-8 py-6 md:py-8 border-b border-slate-100 bg-white">
              <div className="flex flex-col gap-2 w-full lg:w-auto">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400">Expense Period</span>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-100 shadow-inner">
                  <div className="flex items-center bg-white/50 rounded-lg px-2 flex-1">
                    <Input 
                      type="date" 
                      value={startDate}
                      onChange={(e) => { setStartDate(e.target.value); setCurrentPage(1); }}
                      className="h-9 flex-1 bg-transparent border-none text-xs font-bold text-slate-700 focus-visible:ring-0 cursor-pointer min-w-[110px]"
                    />
                    <div className="h-4 w-[1px] bg-slate-200 mx-2 hidden sm:block" />
                    <Input 
                      type="date" 
                      value={endDate}
                      onChange={(e) => { setEndDate(e.target.value); setCurrentPage(1); }}
                      className="h-9 flex-1 bg-transparent border-none text-xs font-bold text-slate-700 focus-visible:ring-0 cursor-pointer min-w-[110px]"
                    />
                  </div>
                </div>
              </div>

              {/* ACTION & PAGINATION */}
              <div className="flex flex-col items-start lg:items-end gap-3 w-full lg:w-auto">
                <div className="flex items-center gap-4">
                  <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                    <DialogTrigger asChild>
                      <Button className="h-11 px-6 bg-primary hover:bg-primary/90 text-white rounded-lg shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto">
                        <Plus className="h-4 w-4" />
                        <span className="text-[11px] font-black uppercase tracking-widest">Record Expense</span>
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md rounded-[2rem] p-8 border-none shadow-2xl">
                      <DialogHeader className="space-y-3 text-center">
                        <div className="w-16 h-16 bg-primary/5 rounded-3xl flex items-center justify-center mx-auto">
                          <DollarSign className="w-8 h-8 text-primary" />
                        </div>
                        <div>
                          <DialogTitle className="text-2xl font-light text-primary tracking-tight">New Expense</DialogTitle>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Accountable Record Entry</p>
                        </div>
                      </DialogHeader>
                      <form onSubmit={handleAddExpense} className="space-y-6 py-6">
                        <div className="space-y-2">
                          <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Description *</Label>
                          <Input 
                            required
                            placeholder="e.g. Office Rent, Electricity" 
                            value={newExpense.description}
                            onChange={e => setNewExpense({...newExpense, description: e.target.value})}
                            className="h-11 bg-slate-50/50 border-slate-100 rounded-xl shadow-inner text-sm font-medium"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Amount (₦) *</Label>
                            <CurrencyInput 
                              required
                              placeholder="0.00" 
                              value={newExpense.amount}
                              onValueChange={val => setNewExpense({...newExpense, amount: val})}
                              className="h-11 bg-slate-50/50 border-slate-100 rounded-xl shadow-inner text-sm font-medium"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Category *</Label>
                            <Select 
                              value={newExpense.category} 
                              onValueChange={val => setNewExpense({...newExpense, category: val})}
                            >
                              <SelectTrigger className="h-11 bg-slate-50/50 border-slate-100 rounded-xl shadow-inner text-sm font-medium">
                                <SelectValue placeholder="Select" />
                              </SelectTrigger>
                              <SelectContent className="rounded-xl border-slate-100">
                                {categories.map(cat => (
                                  <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Expense Date *</Label>
                          <Input 
                            required
                            type="date" 
                            value={newExpense.expense_date}
                            onChange={e => setNewExpense({...newExpense, expense_date: e.target.value})}
                            className="h-11 bg-slate-50/50 border-slate-100 rounded-xl shadow-inner text-sm font-medium"
                          />
                        </div>
                        <DialogFooter className="pt-4 gap-3">
                          <Button type="button" variant="ghost" className="rounded-xl h-12 flex-1 font-bold text-slate-400" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                          <Button type="submit" className="bg-primary hover:bg-primary/90 text-white font-bold rounded-xl h-12 flex-1 shadow-lg shadow-primary/20 transition-all">Save Expense</Button>
                        </DialogFooter>
                      </form>
                    </DialogContent>
                  </Dialog>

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
                </div>
                <p className="text-[10px] font-medium text-slate-400">
                  Visualizing <span className="text-slate-900 font-semibold">{filteredExpenses.length}</span> accountable cost units
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative group w-full max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Search by description or category..." 
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                  className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                />
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-red-500" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Live Expense Tracker</span>
                </div>
              </div>
            </div>
            
            <div className="w-full overflow-x-auto">
              <Table className="border-none min-w-[1000px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-b border-slate-200 hover:bg-transparent">
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 w-[50px] text-center border-r border-slate-100 uppercase">#</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 uppercase">Description</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 uppercase text-center">Category</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 uppercase text-center">Date</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 uppercase text-center">Record Time</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 text-left uppercase">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <Package className="h-10 w-10 text-slate-100" />
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest italic">No expenses found</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginated.map((expense, index) => {
                      const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                      return (
                        <TableRow key={expense.id} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                          <TableCell className="px-3 py-3 text-slate-400 text-xs text-center border-r border-slate-100 font-normal">{rowNum}</TableCell>
                          <TableCell className="px-2 py-3 font-normal text-slate-700 text-xs border-r border-slate-100 truncate max-w-[300px]">
                            {expense.description}
                          </TableCell>
                          <TableCell className="px-3 py-3 text-center border-r border-slate-100">
                            <Badge variant="outline" className="rounded-md bg-blue-50 text-blue-600 border-none text-[9px] uppercase font-bold tracking-widest">
                              {expense.category_name}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-600 text-xs border-r border-slate-100 text-center">
                            {expense.expense_date}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-500 text-xs border-r border-slate-100 text-center">
                            <span className="font-medium">
                              {expense.created_at ? new Date(expense.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                            </span>
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-900 text-xs text-left">
                            {formatCurrency(Number(expense.amount || 0))}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
                {filteredExpenses.length > 0 && (
                  <tfoot className="bg-slate-50/80 border-t-2 border-slate-200">
                    <TableRow>
                      <TableCell colSpan={5} className="px-4 py-4 text-[10px] text-slate-500 font-semibold uppercase text-right border-r border-slate-100 tracking-widest">Total</TableCell>
                      <TableCell className="px-3 py-4 text-xs text-slate-900 font-bold text-left">
                        {formatCurrency(totalExpenses)}
                      </TableCell>
                    </TableRow>
                  </tfoot>
                )}
              </Table>
            </div>

            {/* FOOTER PAGINATION */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <div className="hidden sm:block text-[10px] text-slate-400 font-semibold uppercase tracking-widest">
                Showing {paginated.length} of {filteredExpenses.length} records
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
    </div>
  );
}
