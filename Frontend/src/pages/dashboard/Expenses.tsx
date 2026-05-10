import { useState } from 'react';
import { Plus, Search, Edit, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { CurrencyInput } from '@/components/CurrencyInput';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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

const initialExpenses = [
  { id: '1', description: 'Shipping supplies', amount: 15000, category: 'Supplies', date: '2024-01-15' },
  { id: '2', description: 'Internet bill', amount: 8000, category: 'Utilities', date: '2024-01-14' },
  { id: '3', description: 'Product packaging', amount: 25000, category: 'Supplies', date: '2024-01-12' },
  { id: '4', description: 'Advertising', amount: 50000, category: 'Marketing', date: '2024-01-10' },
  { id: '5', description: 'Storage rent', amount: 30000, category: 'Rent', date: '2024-01-05' },
  { id: '6', description: 'Office snacks', amount: 5000, category: 'Supplies', date: '2024-01-04' },
  { id: '7', description: 'Domain renewal', amount: 12000, category: 'Utilities', date: '2024-01-03' },
  { id: '8', description: 'Social media ads', amount: 15000, category: 'Marketing', date: '2024-01-02' },
  { id: '9', description: 'Shop cleaning', amount: 3000, category: 'Supplies', date: '2024-01-01' },
  { id: '10', description: 'Water delivery', amount: 2000, category: 'Utilities', date: '2024-01-01' },
  { id: '11', description: 'New desk chair', amount: 45000, category: 'Supplies', date: '2023-12-30' },
  { id: '12', description: 'Electricity bill', amount: 10000, category: 'Utilities', date: '2023-12-28' },
];


const categoryColors: Record<string, string> = {
  'Supplies': 'bg-blue-500/10 text-blue-600',
  'Utilities': 'bg-yellow-500/10 text-yellow-600',
  'Marketing': 'bg-purple-500/10 text-purple-600',
  'Rent': 'bg-green-500/10 text-green-600',
};

export default function Expenses() {
  const [expensesList, setExpensesList] = useState(initialExpenses);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  const filteredExpenses = expensesList.filter(expense =>
    expense.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredExpenses.length / itemsPerPage);
  const paginatedExpenses = filteredExpenses.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalExpenses = expensesList.reduce((sum, e) => sum + e.amount, 0);

  const handleDelete = (id: string) => {
    setExpensesList(prev => prev.filter(e => e.id !== id));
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
          <h1 className="text-3xl font-light text-slate-800 tracking-tight group-hover:text-primary transition-colors">Business Expenses</h1>
          <p className="text-[10px] font-semibold text-primary/40 uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-all mt-1">Export Expenses Report</p>
        </a>
        <div className="h-[1px] w-full max-w-[600px] bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
      </div>

      <div className="w-full space-y-4">
        <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
          <CardContent className="p-0">
            
            {/* UNIQUE HORIZONTAL TOOLBAR */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 px-4 md:px-8 py-6 md:py-8 border-b border-slate-100 bg-white">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 w-full lg:w-auto">
                <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                  <DialogTrigger asChild>
                    <Button 
                      className="h-11 px-6 bg-primary hover:bg-primary/90 text-white rounded-lg shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto"
                    >
                      <Plus className="h-4 w-4" />
                      <span className="text-[11px] font-black uppercase tracking-widest">Add Expense</span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle className="text-base font-semibold text-primary">Add New Expense</DialogTitle>
                    </DialogHeader>
                    <form className="space-y-4 py-2">
                      <div className="space-y-1.5">
                        <Label className="text-[11px] font-semibold uppercase text-muted-foreground tracking-wider">Description</Label>
                        <Input id="description" placeholder="What was this expense for?" className="h-9 text-sm bg-slate-50" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-[11px] font-semibold uppercase text-muted-foreground tracking-wider">Amount (₦)</Label>
                          <Input id="amount" type="number" placeholder="0" className="h-9 text-sm bg-slate-50" />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[11px] font-semibold uppercase text-muted-foreground tracking-wider">Category</Label>
                          <Select>
                            <SelectTrigger className="h-9 text-sm bg-slate-50">
                              <SelectValue placeholder="Select" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="supplies">Supplies</SelectItem>
                              <SelectItem value="utilities">Utilities</SelectItem>
                              <SelectItem value="marketing">Marketing</SelectItem>
                              <SelectItem value="rent">Rent</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-[11px] font-semibold uppercase text-muted-foreground tracking-wider">Date</Label>
                        <Input id="date" type="date" className="h-9 text-sm bg-slate-50" />
                      </div>
                      <DialogFooter className="gap-2 pt-2">
                        <Button type="button" variant="ghost" size="sm" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                        <Button type="submit" size="sm" className="bg-primary hover:bg-primary/90 text-white font-semibold">Add Expense</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>

                <div className="flex flex-col gap-1 border-l-0 sm:border-l sm:pl-6 border-slate-100">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Total Expenditure</span>
                  <span className="text-xl font-light text-red-600 tracking-tight">₦{totalExpenses.toLocaleString()}</span>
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
                  Visualizing <span className="text-slate-900 font-semibold">{filteredExpenses.length}</span> recorded costs
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative group w-full max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Filter by description or category..." 
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                />
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-red-500" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Operational Cashflow</span>
                </div>
              </div>
            </div>
            
            <div className="w-full overflow-x-auto">
              <Table className="border-none min-w-[900px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-b border-slate-200 hover:bg-transparent">
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Description</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Amount</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Category</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Date</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 text-center uppercase">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedExpenses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <Search className="h-10 w-10 text-slate-100" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">No expenses found</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedExpenses.map((expense, index) => (
                      <TableRow key={expense.id} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                        <TableCell className="px-3 py-3 font-normal text-slate-700 text-xs border-r border-slate-100 truncate max-w-[250px]">
                          {expense.description}
                        </TableCell>
                        <TableCell className="px-3 py-3 font-normal text-red-600 text-xs border-r border-slate-100 truncate">
                          -₦{expense.amount.toLocaleString()}
                        </TableCell>
                        <TableCell className="px-3 py-3 border-r border-slate-100">
                          <Badge className={`${categoryColors[expense.category] || 'bg-slate-100 text-slate-500'} text-[9px] font-semibold uppercase tracking-widest border-none shadow-none`} variant="secondary">
                            {expense.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-3 py-3 font-normal text-slate-400 text-xs border-r border-slate-100 italic">
                          {expense.date}
                        </TableCell>
                        <TableCell className="px-3 py-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button className="text-amber-500 hover:text-amber-600 transition-colors p-1.5 hover:bg-amber-50 rounded-full">
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                            <button onClick={() => handleDelete(expense.id)} className="text-red-500 hover:text-red-600 transition-colors p-1.5 hover:bg-red-50 rounded-full">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
                {filteredExpenses.length > 0 && (
                  <tfoot className="bg-slate-50/80 border-t-2 border-slate-200">
                    <TableRow>
                      <TableCell className="px-4 py-4 text-[10px] text-slate-500 font-semibold uppercase text-right border-r border-slate-100">Total Operational Cost</TableCell>
                      <TableCell className="px-3 py-4 text-sm font-light text-red-600 border-r border-slate-100">
                        ₦{totalExpenses.toLocaleString()}
                      </TableCell>
                      <TableCell colSpan={3}></TableCell>
                    </TableRow>
                  </tfoot>
                )}
              </Table>
            </div>

            {/* FOOTER PAGINATION */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <div className="hidden sm:block text-[10px] text-slate-400 font-semibold uppercase tracking-widest">
                Showing {paginatedExpenses.length} of {filteredExpenses.length} records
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
