import { useState, useEffect } from 'react';
import { Plus, Search, Package, Factory, TrendingUp, DollarSign, Loader2, X, PlusCircle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { CurrencyInput } from '@/components/CurrencyInput';

interface ProductionRun {
  id: number;
  product_details: { name: string };
  quantity_produced: number;
  production_cost: string;
  other_expenses: string;
  total_cost: string;
  expected_selling_price: string;
  profit_estimate: string;
  production_date: string;
  notes: string;
}

interface Product {
  id: number;
  name: string;
  price: string;
}

export default function Production() {
  const [productionRuns, setProductionRuns] = useState<ProductionRun[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    product: '',
    quantity_produced: '',
    production_cost: '',
    expected_selling_price: '',
    other_expenses: 0,
    notes: '',
    expenses: [] as { name: string; amount: number }[]
  });

  const fetchData = async () => {
    try {
      const [prodData, productsData] = await Promise.all([
        apiCall('/production/', 'GET'),
        apiCall('/products/vendor/', 'GET')
      ]);
      setProductionRuns(prodData);
      setProducts(productsData);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to load production data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddExpense = () => {
    setForm(prev => ({
      ...prev,
      expenses: [...prev.expenses, { name: '', amount: 0 }]
    }));
  };

  const handleRemoveExpense = (index: number) => {
    setForm(prev => ({
      ...prev,
      expenses: prev.expenses.filter((_, i) => i !== index)
    }));
  };

  const handleExpenseChange = (index: number, field: 'name' | 'amount', value: string | number) => {
    const newExpenses = [...form.expenses];
    newExpenses[index] = { ...newExpenses[index], [field]: value };
    
    // Recalculate other_expenses total
    const total = newExpenses.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
    
    setForm(prev => ({
      ...prev,
      expenses: newExpenses,
      other_expenses: total
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.product || !form.quantity_produced || !form.production_cost) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      await apiCall('/production/', 'POST', form);
      toast.success('Production run recorded');
      setIsModalOpen(false);
      setForm({
        product: '',
        quantity_produced: '',
        production_cost: '',
        expected_selling_price: '',
        other_expenses: 0,
        notes: '',
        expenses: []
      });
      fetchData();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Failed to record production');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRuns = productionRuns.filter(run => 
    (run.product_details?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (run.notes || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    );
  }

  const totalValue = productionRuns.reduce((acc, curr) => acc + (Number(curr.quantity_produced) * Number(curr.expected_selling_price)), 0);
  const totalProfit = productionRuns.reduce((acc, curr) => acc + Number(curr.profit_estimate), 0);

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
          <h1 className="text-3xl font-light text-slate-800 tracking-tight group-hover:text-primary transition-colors">Production Records</h1>
          <p className="text-[10px] font-semibold text-primary/40 uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-all mt-1">Export Production Report</p>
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
                  <span className="text-[11px] font-black uppercase tracking-widest">New Production</span>
                </Button>

                <div className="flex flex-col gap-1 border-l-0 sm:border-l sm:pl-6 border-slate-100">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Yield Valuation</span>
                  <span className="text-xl font-light text-primary tracking-tight">₦{totalValue.toLocaleString()}</span>
                </div>

                <div className="flex flex-col gap-1 border-l-0 sm:border-l sm:pl-6 border-slate-100">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Projected Margin</span>
                  <span className="text-xl font-light text-emerald-600 tracking-tight">₦{totalProfit.toLocaleString()}</span>
                </div>
              </div>

              {/* STATS & PAGINATION (STANDARD STYLE) */}
              <div className="flex flex-col items-start lg:items-end gap-3 w-full lg:w-auto">
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50">First</Button>
                  <Button variant="default" size="sm" className="h-8 w-8 p-0 text-xs font-semibold rounded-sm bg-primary text-white border-primary">1</Button>
                  <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50">Last</Button>
                </div>
                <p className="text-[10px] font-medium text-slate-400">
                  Tracking <span className="text-slate-900 font-semibold">{filteredRuns.length}</span> batch operations
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative group w-full max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Search by product name or batch notes..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                />
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Active Batch Processing</span>
                </div>
              </div>
            </div>
            
            <div className="w-full overflow-x-auto">
              <Table className="border-none min-w-[1000px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-b border-slate-200 hover:bg-transparent">
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase w-[120px]">Date</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Product</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-center uppercase w-[100px]">Qty</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Unit Cost</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Total Cost</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Est. Profit</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 text-center uppercase">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRuns.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <Factory className="h-10 w-10 text-slate-100" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">No production runs recorded</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredRuns.map((run, index) => (
                      <TableRow key={run.id} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                        <TableCell className="px-3 py-3 font-normal text-slate-400 text-xs border-r border-slate-100 italic">
                          {new Date(run.production_date).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="px-3 py-3 border-r border-slate-100">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center text-primary">
                              <Package className="h-3.5 w-3.5" />
                            </div>
                            <span className="text-xs font-normal text-slate-900">{run.product_details?.name || 'Unknown'}</span>
                          </div>
                        </TableCell>
                        <TableCell className="px-3 py-3 text-center font-normal text-slate-900 text-xs border-r border-slate-100">
                          {run.quantity_produced}
                        </TableCell>
                        <TableCell className="px-3 py-3 font-normal text-slate-400 text-xs border-r border-slate-100">
                          ₦{(Number(run.production_cost) / run.quantity_produced).toFixed(2)}
                        </TableCell>
                        <TableCell className="px-3 py-3 font-normal text-slate-900 text-xs border-r border-slate-100">
                          ₦{Number(run.total_cost).toLocaleString()}
                        </TableCell>
                        <TableCell className="px-3 py-3 border-r border-slate-100">
                          <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-sm">
                            +₦{Number(run.profit_estimate).toLocaleString()}
                          </span>
                        </TableCell>
                        <TableCell className="px-3 py-3 text-center">
                          <Button variant="ghost" size="sm" className="h-7 px-4 text-primary hover:text-primary/80 text-[10px] font-black uppercase tracking-widest hover:bg-primary/5 rounded-lg transition-all active:scale-95">
                            Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
                {filteredRuns.length > 0 && (
                  <tfoot className="bg-slate-50/80 border-t-2 border-slate-200">
                    <TableRow>
                      <TableCell colSpan={2} className="px-4 py-4 text-[10px] text-slate-500 font-semibold uppercase text-right border-r border-slate-100">Manufacturing Impact Summary</TableCell>
                      <TableCell className="px-3 py-4 text-center text-xs font-normal text-slate-900 border-r border-slate-100">
                        {productionRuns.reduce((acc, curr) => acc + Number(curr.quantity_produced), 0)}
                      </TableCell>
                      <TableCell className="px-3 py-4 border-r border-slate-100" />
                      <TableCell className="px-3 py-4 text-xs font-normal text-slate-900 border-r border-slate-100">
                        ₦{productionRuns.reduce((acc, curr) => acc + Number(curr.total_cost), 0).toLocaleString()}
                      </TableCell>
                      <TableCell className="px-3 py-4 text-xs font-normal text-emerald-600 border-r border-slate-100">
                        ₦{totalProfit.toLocaleString()}
                      </TableCell>
                      <TableCell className="px-3 py-4" />
                    </TableRow>
                  </tfoot>
                )}
              </Table>
            </div>

            {/* FOOTER PAGINATION */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <div className="hidden sm:block text-[10px] text-slate-400 font-semibold uppercase tracking-widest">
                Showing {filteredRuns.length} of {productionRuns.length} records
              </div>
              <div className="flex items-center gap-1 ml-auto">
                <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500">First</Button>
                <Button variant="default" size="sm" className="h-8 w-8 p-0 text-xs font-semibold rounded-sm bg-primary text-white border-primary">1</Button>
                <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500">Last</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* New Production Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-[2rem] p-8 border-none shadow-2xl">
          <DialogHeader className="space-y-3 text-center">
            <div className="w-16 h-16 bg-primary/5 rounded-3xl flex items-center justify-center mx-auto">
              <Factory className="w-8 h-8 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-2xl font-light text-primary tracking-tight">Record Production Run</DialogTitle>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Manufacturing Batch Authorization</p>
            </div>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Target Product</Label>
                <Select value={form.product} onValueChange={(v) => {
                  const p = products.find(prod => prod.id.toString() === v);
                  setForm(prev => ({...prev, product: v, expected_selling_price: p?.price || ''}))
                }}>
                  <SelectTrigger className="h-11 bg-slate-50/50 border-slate-100 rounded-xl shadow-inner focus:ring-primary/10">
                    <SelectValue placeholder="Select Product" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl shadow-xl">
                    {products.map(p => (
                      <SelectItem key={p.id} value={p.id.toString()} className="text-xs font-medium">{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Quantity Produced</Label>
                <Input 
                  type="number"
                  placeholder="0"
                  value={form.quantity_produced}
                  onChange={e => setForm(prev => ({...prev, quantity_produced: e.target.value}))}
                  className="h-11 bg-slate-50/50 border-slate-100 rounded-xl shadow-inner text-sm font-medium"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Direct Production Cost (₦)</Label>
                <CurrencyInput 
                  placeholder="0.00"
                  value={form.production_cost}
                  onValueChange={val => setForm(prev => ({...prev, production_cost: val}))}
                  className="h-11 bg-slate-50/50 border-slate-100 rounded-xl shadow-inner text-sm font-medium"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Unit Selling Price (₦)</Label>
                <CurrencyInput 
                  placeholder="0.00"
                  value={form.expected_selling_price}
                  onValueChange={val => setForm(prev => ({...prev, expected_selling_price: val}))}
                  className="h-11 bg-slate-50/50 border-slate-100 rounded-xl shadow-inner text-sm font-medium"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Additional Expenses</Label>
                <Button type="button" variant="ghost" size="sm" onClick={handleAddExpense} className="text-primary h-7 text-[9px] font-black uppercase tracking-widest gap-1 hover:bg-primary/5 rounded-lg">
                  <PlusCircle className="h-3 w-3" /> Add Overhead
                </Button>
              </div>
              
              <div className="space-y-2">
                {form.expenses.map((exp, idx) => (
                  <div key={idx} className="flex gap-2 animate-in slide-in-from-right-2 duration-200">
                    <Input 
                      placeholder="e.g. Labor, Transport"
                      value={exp.name}
                      onChange={e => handleExpenseChange(idx, 'name', e.target.value)}
                      className="flex-1 h-10 text-xs bg-slate-50/50 border-slate-100 rounded-xl shadow-inner"
                    />
                    <CurrencyInput 
                      placeholder="Amount"
                      value={exp.amount}
                      onValueChange={val => handleExpenseChange(idx, 'amount', val)}
                      className="w-32 h-10 text-xs bg-slate-50/50 border-slate-100 rounded-xl shadow-inner"
                    />
                    <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveExpense(idx)} className="h-10 w-10 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl">
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                {form.expenses.length === 0 && (
                  <div className="p-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/30 text-center">
                    <p className="text-[10px] text-slate-400 font-medium uppercase tracking-widest italic">No additional overheads added</p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Operation Notes</Label>
              <Input 
                placeholder="Batch details, special instructions..."
                value={form.notes}
                onChange={e => setForm(prev => ({...prev, notes: e.target.value}))}
                className="h-11 bg-slate-50/50 border-slate-100 rounded-xl shadow-inner text-sm font-medium"
              />
            </div>

            {/* Profit Analysis */}
            <div className="p-6 bg-slate-50/80 rounded-2xl border border-slate-100 space-y-3 shadow-inner">
              <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                <span className="text-slate-400">Aggregated Cost Basis:</span>
                <span className="text-slate-900">₦{(Number(form.production_cost || 0) + Number(form.other_expenses || 0)).toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                <span className="text-slate-400">Anticipated Revenue Flow:</span>
                <span className="text-slate-900">₦{(Number(form.quantity_produced || 0) * Number(form.expected_selling_price || 0)).toLocaleString()}</span>
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                <span className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">Net Strategic Margin:</span>
                <span className="text-xl font-light text-emerald-600 tracking-tight">
                  ₦{( (Number(form.quantity_produced || 0) * Number(form.expected_selling_price || 0)) - (Number(form.production_cost || 0) + Number(form.other_expenses || 0)) ).toLocaleString()}
                </span>
              </div>
            </div>

            <DialogFooter className="gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="h-12 flex-1 rounded-xl font-black text-[10px] uppercase tracking-widest border-slate-200 hover:bg-slate-50 active:scale-95 transition-all">Cancel</Button>
              <Button type="submit" disabled={submitting} className="h-12 flex-[2] rounded-xl font-black text-[10px] uppercase tracking-widest bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20 active:scale-95 transition-all">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Authorize Production'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
