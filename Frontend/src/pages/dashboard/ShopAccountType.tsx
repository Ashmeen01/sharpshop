import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Search, Plus, CreditCard, Loader2, Edit2, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface AccountType {
  id: number;
  name: string;
  account_number: string;
  description: string;
  created_at: string;
}

export default function ShopAccountType() {
  const [accounts, setAccounts] = useState<AccountType[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountType | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    account_number: '',
    description: ''
  });

  const fetchAccounts = async () => {
    setLoading(true);
    try {
      const data = await apiCall('/customers/account-types/', 'GET');
      setAccounts(data);
    } catch (err) {
      toast.error('Failed to load accounts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) {
      toast.error('Account name is required');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingAccount) {
        await apiCall(`/customers/account-types/${editingAccount.id}/`, 'PUT', formData);
        toast.success('Account updated successfully');
      } else {
        await apiCall('/customers/account-types/', 'POST', formData);
        toast.success('Account created successfully');
      }
      setIsModalOpen(false);
      setFormData({ name: '', account_number: '', description: '' });
      setEditingAccount(null);
      fetchAccounts();
    } catch (err) {
      const error = err as Error;
      toast.error(error.message || 'Action failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this account?')) return;
    try {
      await apiCall(`/customers/account-types/${id}/`, 'DELETE');
      toast.success('Account deleted');
      fetchAccounts();
    } catch (err) {
      const error = err as Error;
      toast.error(error.message || 'Failed to delete account');
    }
  };

  const openEditModal = (account: AccountType) => {
    setEditingAccount(account);
    setFormData({
      name: account.name,
      account_number: account.account_number || '',
      description: account.description || ''
    });
    setIsModalOpen(true);
  };

  const filteredAccounts = accounts.filter(acc => 
    acc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (acc.account_number && acc.account_number.includes(searchQuery))
  );

  const ITEMS_PER_PAGE = 20;
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / ITEMS_PER_PAGE));
  const paginated = filteredAccounts.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-border/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
          <div>
            <CardTitle className="text-lg font-medium text-primary tracking-tight">Account Types</CardTitle>
            <CardDescription className="mt-1 text-xs">Payment method accounts for your shop.</CardDescription>
          </div>
          <Button size="sm" className="h-9 px-4 font-semibold bg-primary hover:bg-primary/90 text-white rounded-sm" onClick={() => { setEditingAccount(null); setFormData({name:'', account_number:'', description:''}); setIsModalOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" /> Add Account
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          {/* Top Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 border-b border-slate-100">
            <div className="relative max-w-xs flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input placeholder="Search for..." value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }} className="pl-9 h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20 text-xs w-full" />
            </div>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>First</Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const page = i + 1;
                return (<Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-9 w-9 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`} onClick={() => setCurrentPage(page)}>{page}</Button>);
              })}
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>Last</Button>
            </div>
          </div>

          {/* Report Link */}
          <div className="flex justify-center py-6 border-b border-border/30">
            <Button variant="link" className="text-primary font-medium uppercase tracking-widest text-[10px] underline decoration-2 underline-offset-8">
              Account Report
            </Button>
          </div>

          {/* Table */}
          <div className="w-full">
            <table className="w-full table-fixed text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-white">
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-10">#</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[25%]">Account Name</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[20%]">Account Number</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[30%]">Description</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[15%]">Created At</th>
                  <th className="text-center px-3 py-3 text-[11px] font-semibold text-slate-600 w-[10%]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} className="text-center py-16">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
                      <span className="text-xs text-muted-foreground font-medium">Loading accounts...</span>
                    </div>
                  </td></tr>
                ) : paginated.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-16">
                    <div className="flex flex-col items-center gap-2">
                      <CreditCard className="h-10 w-10 text-muted-foreground/25" />
                      <span className="text-sm text-muted-foreground italic">No accounts defined.</span>
                    </div>
                  </td></tr>
                ) : (
                  paginated.map((acc, index) => {
                    const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                    return (
                      <tr key={acc.id} className="border-b border-border/30 hover:bg-slate-50/60 transition-colors">
                        <td className="px-3 py-2.5 text-xs text-slate-500 font-medium border-r border-border/20">{rowNum}</td>
                        <td className="px-3 py-2.5 text-xs font-medium text-slate-800 border-r border-border/20 overflow-hidden"><span className="block truncate">{acc.name}</span></td>
                        <td className="px-3 py-2.5 text-xs font-mono text-slate-600 border-r border-border/20 overflow-hidden"><span className="block truncate">{acc.account_number || '---'}</span></td>
                        <td className="px-3 py-2.5 text-xs text-slate-500 border-r border-border/20 overflow-hidden"><span className="block truncate">{acc.description || 'No description'}</span></td>
                        <td className="px-3 py-2.5 text-xs text-slate-400 border-r border-border/20 overflow-hidden"><span className="block truncate">{format(new Date(acc.created_at), 'dd MMM yyyy')}</span></td>
                        <td className="px-3 py-2.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-amber-500 hover:text-amber-700 hover:bg-amber-50" onClick={() => openEditModal(acc)}>
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => handleDelete(acc.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Bottom Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 border-t border-slate-100 bg-white">
            <div className="hidden sm:block">
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Showing {paginated.length} of {filteredAccounts.length} accounts</p>
            </div>
            <div className="flex items-center gap-1 ml-auto">
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === 1}>First</Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const page = i + 1;
                return (<Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-9 w-9 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`} onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{page}</Button>);
              })}
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === totalPages}>Last</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[400px] rounded-sm border-none shadow-xl">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-xl font-medium text-slate-900 tracking-tight flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-[#0f4c3a]" /> {editingAccount ? 'Edit Account' : 'Add Account'}
            </DialogTitle>
            <p className="text-xs text-slate-500">Define where payments will be recorded.</p>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4 py-3">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">ACCOUNT NAME</Label>
              <Input 
                required
                placeholder="e.g. GTBank - Main"
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                className="h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-primary/20 font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">ACCOUNT NUMBER</Label>
              <Input 
                placeholder="Optional"
                value={formData.account_number}
                onChange={e => setFormData({...formData, account_number: e.target.value})}
                className="h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-primary/20"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">DESCRIPTION</Label>
              <Input 
                placeholder="Brief purpose..."
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
                className="h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-primary/20"
              />
            </div>

            <DialogFooter className="pt-2 gap-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsModalOpen(false)}
                className="flex-1 h-10 rounded-sm font-medium text-slate-500 border-slate-100"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting}
                className="flex-1 h-10 rounded-sm font-medium bg-primary hover:bg-primary/90 text-white transition-all active:scale-[0.98]"
              >
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : (editingAccount ? 'Update' : 'Create')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
