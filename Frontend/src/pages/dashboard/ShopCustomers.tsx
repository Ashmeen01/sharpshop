import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Users, ShoppingCart, Eye, Edit2, Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';

interface Customer {
  id: number;
  first_name: string;
  last_name: string;
  name: string;
  phone_no: string;
  email_address: string;
  address: string;
  balance: string;
  status: string;
  created_at: string;
}

export default function ShopCustomers() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  
  // Form States
  const [customerForm, setCustomerForm] = useState({ 
    first_name: '', 
    last_name: '', 
    phone: '', 
    email: '', 
    address: ''
  });

  const fetchCustomers = async () => {
    try {
      const data = await apiCall('/customers/list/', 'GET');
      setCustomers(data);
    } catch (err) {
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiCall('/customers/list/', 'POST', {
        first_name: customerForm.first_name,
        last_name: customerForm.last_name,
        phone_no: customerForm.phone,
        email_address: customerForm.email,
        address: customerForm.address
      });
      toast.success('Customer registered successfully');
      setIsCustomerModalOpen(false);
      setCustomerForm({ first_name: '', last_name: '', phone: '', email: '', address: '' });
      fetchCustomers();
    } catch (err: any) {
      toast.error(err.message || 'Failed to register customer');
    }
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.phone_no && c.phone_no.includes(searchQuery)) ||
    (c.email_address && c.email_address.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 bg-white p-4 rounded-sm shadow-sm border border-slate-100">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input 
            placeholder="Search customers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20"
          />
        </div>
        <Button 
          onClick={() => setIsCustomerModalOpen(true)}
          className="bg-primary hover:bg-primary/90 text-white font-medium h-10 px-5 rounded-sm transition-all shadow-sm"
        >
          <Plus className="h-4 w-4 mr-2" />
          Register Customer
        </Button>
      </div>

      <Card className="border border-slate-100 shadow-sm overflow-hidden rounded-sm">
        <CardContent className="p-0">
          <div className="bg-white">
            {loading ? (
              <div className="p-20 text-center space-y-4">
                <Loader2 className="h-10 w-10 text-primary animate-spin mx-auto" />
                <p className="text-xs font-medium uppercase tracking-widest text-slate-400">Loading Customers...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-[#fcfdfd] border-b border-slate-100">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11 px-6">SN</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11">CUSTOMER NAME</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11">PHONE</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11">BALANCE (₦)</TableHead>
                      <TableHead className="font-medium text-[11px] uppercase tracking-wider text-slate-500 h-11 text-center">ACTIONS</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCustomers.map((customer, index) => (
                      <TableRow key={customer.id} className="group hover:bg-slate-50/50 transition-colors border-b border-slate-50 last:border-0">
                        <TableCell className="px-6 py-3 text-slate-400 font-medium">{index + 1}</TableCell>
                        <TableCell className="py-3 text-slate-700">{customer.name}</TableCell>
                        <TableCell className="py-3 text-slate-600">{customer.phone_no || '---'}</TableCell>
                        <TableCell className={`py-3 ${(-parseFloat(customer.balance)) > 0 ? 'text-slate-900' : (-parseFloat(customer.balance)) < 0 ? 'text-emerald-600' : 'text-slate-500'}`}>
                          {(-parseFloat(customer.balance)) >= 0 ? `₦${(-parseFloat(customer.balance)).toLocaleString()}` : `-₦${Math.abs(-parseFloat(customer.balance)).toLocaleString()}`}
                        </TableCell>
                        <TableCell className="py-3">
                          <div className="flex items-center justify-center gap-2">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => navigate(`/dashboard/new-sale/${customer.id}`)} 
                              className="h-8 px-3 rounded-sm border-slate-200 text-slate-700 hover:bg-primary hover:text-white transition-all text-[10px] font-semibold uppercase tracking-tight flex items-center gap-1.5"
                            >
                              <ShoppingCart className="h-3.5 w-3.5" />
                              Sale
                            </Button>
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
                              className="h-8 px-3 rounded-sm border-slate-200 text-amber-600 hover:bg-amber-600 hover:text-white transition-all text-[10px] font-semibold uppercase tracking-tight flex items-center gap-1.5"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="h-8 px-3 rounded-sm border-red-100 text-red-600 hover:bg-red-600 hover:text-white transition-all text-[10px] font-semibold uppercase tracking-tight flex items-center gap-1.5"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredCustomers.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="h-64 text-center">
                          <div className="flex flex-col items-center gap-3 text-slate-300">
                            <Users className="h-10 w-10 text-slate-200" />
                            <p className="font-semibold uppercase tracking-widest text-[10px]">No customers found</p>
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

      <Dialog open={isCustomerModalOpen} onOpenChange={setIsCustomerModalOpen}>
        <DialogContent className="sm:max-w-[450px] rounded-sm border-none shadow-xl">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-xl font-semibold text-slate-900 tracking-tight">Register Customer</DialogTitle>
            <p className="text-xs text-slate-500">Add a new customer to your database.</p>
          </DialogHeader>
          <form onSubmit={handleCreateCustomer} className="space-y-4 py-3">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">FIRST NAME</Label>
                <Input 
                  required
                  value={customerForm.first_name}
                  onChange={e => setCustomerForm({...customerForm, first_name: e.target.value})}
                  className="h-10 rounded-sm bg-slate-50 border-slate-100"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">LAST NAME</Label>
                <Input 
                  required
                  value={customerForm.last_name}
                  onChange={e => setCustomerForm({...customerForm, last_name: e.target.value})}
                  className="h-10 rounded-sm bg-slate-50 border-slate-100"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">PHONE NUMBER</Label>
                <Input 
                  required
                  value={customerForm.phone}
                  onChange={e => setCustomerForm({...customerForm, phone: e.target.value})}
                  className="h-10 rounded-sm bg-slate-50 border-slate-100"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">EMAIL (OPTIONAL)</Label>
                <Input 
                  type="email"
                  value={customerForm.email}
                  onChange={e => setCustomerForm({...customerForm, email: e.target.value})}
                  className="h-10 rounded-sm bg-slate-50 border-slate-100"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">PHYSICAL ADDRESS</Label>
              <Input 
                value={customerForm.address}
                onChange={e => setCustomerForm({...customerForm, address: e.target.value})}
                className="h-10 rounded-sm bg-slate-50 border-slate-100"
              />
            </div>
            <DialogFooter className="pt-2 gap-2">
              <Button type="button" variant="outline" onClick={() => setIsCustomerModalOpen(false)} className="flex-1 h-10 rounded-sm border-slate-100 text-slate-500 font-medium">
                Cancel
              </Button>
              <Button type="submit" className="flex-1 h-10 rounded-sm font-medium bg-primary hover:bg-primary/90 text-white transition-all">
                Save Customer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

