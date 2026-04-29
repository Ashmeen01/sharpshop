import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Search, Plus, CreditCard, Loader2, Edit2, Trash2, Hash, Info, Eye } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
    } catch (err: any) {
      toast.error(err.message || 'Action failed');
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
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete account');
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 bg-white p-4 rounded-sm shadow-sm border border-slate-100">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input 
            placeholder="Search accounts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20"
          />
        </div>
        <Button 
          onClick={() => { setEditingAccount(null); setFormData({name:'', account_number:'', description:''}); setIsModalOpen(true); }}
          className="bg-primary hover:bg-primary/90 text-white font-medium h-10 px-5 rounded-sm transition-all shadow-sm"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Account
        </Button>
      </div>

      <Card className="border border-slate-100 shadow-sm overflow-hidden rounded-sm">
        <CardContent className="p-0">
          <div className="bg-white">
            {loading ? (
              <div className="p-20 text-center space-y-4">
                <Loader2 className="h-10 w-10 text-primary animate-spin mx-auto" />
                <p className="text-xs font-medium uppercase tracking-widest text-slate-400">Loading Accounts...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-[#fcfdfd] border-b border-slate-100">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11 px-6">SN</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11">ACCOUNT NAME</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11">ACCOUNT NUMBER</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11">DESCRIPTION</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11">CREATED AT</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11 text-center">ACTIONS</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAccounts.map((acc, index) => (
                      <TableRow key={acc.id} className="group hover:bg-slate-50/50 transition-colors border-b border-slate-50 last:border-0">
                        <TableCell className="px-6 py-3 text-slate-400 font-medium">{index + 1}</TableCell>
                        <TableCell className="py-3 text-slate-700">{acc.name}</TableCell>
                        <TableCell className="py-3 font-mono text-slate-600 text-sm">{acc.account_number || '---'}</TableCell>
                        <TableCell className="py-3 text-slate-500 text-xs max-w-[200px] truncate">{acc.description || 'No description'}</TableCell>
                        <TableCell className="py-3 text-slate-400 text-xs">
                          {format(new Date(acc.created_at), 'dd MMM yyyy')}
                        </TableCell>
                        <TableCell className="py-3">
                          <div className="flex items-center justify-center gap-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              className="h-8 px-3 rounded-sm border-slate-200 text-slate-700 hover:bg-primary hover:text-white transition-all text-[10px] font-semibold uppercase tracking-tight flex items-center gap-1.5"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => openEditModal(acc)}
                              className="h-8 px-3 rounded-sm border-slate-200 text-amber-600 hover:bg-amber-600 hover:text-white transition-all text-[10px] font-semibold uppercase tracking-tight flex items-center gap-1.5"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleDelete(acc.id)}
                              className="h-8 px-3 rounded-sm border-red-100 text-red-600 hover:bg-red-600 hover:text-white transition-all text-[10px] font-semibold uppercase tracking-tight flex items-center gap-1.5"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredAccounts.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="h-64 text-center">
                          <div className="flex flex-col items-center gap-3 text-slate-300">
                            <CreditCard className="h-10 w-10 text-slate-200" />
                            <p className="font-semibold uppercase tracking-widest text-[10px]">No accounts defined</p>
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

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[400px] rounded-sm border-none shadow-xl">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-xl font-semibold text-slate-900 tracking-tight flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-[#0f4c3a]" /> {editingAccount ? 'Edit Account' : 'Add Account'}
            </DialogTitle>
            <p className="text-xs text-slate-500">Define where payments will be recorded.</p>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4 py-3">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">ACCOUNT NAME</Label>
              <Input 
                required
                placeholder="e.g. GTBank - Main"
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
                className="h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-primary/20 font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">ACCOUNT NUMBER</Label>
              <Input 
                placeholder="Optional"
                value={formData.account_number}
                onChange={e => setFormData({...formData, account_number: e.target.value})}
                className="h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-primary/20"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">DESCRIPTION</Label>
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
