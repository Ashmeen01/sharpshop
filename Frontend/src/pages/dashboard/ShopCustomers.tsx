import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Users, ShoppingCart, Eye, Edit2, Trash2, Loader2, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
  const [isEditing, setIsEditing] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  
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

  const handleSubmitCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      first_name: customerForm.first_name,
      last_name: customerForm.last_name,
      phone_no: customerForm.phone,
      email_address: customerForm.email,
      address: customerForm.address
    };

    try {
      if (isEditing && selectedCustomerId) {
        await apiCall(`/customers/list/${selectedCustomerId}/`, 'PATCH', payload);
        toast.success('Customer updated successfully');
      } else {
        await apiCall('/customers/list/', 'POST', payload);
        toast.success('Customer registered successfully');
      }
      setIsCustomerModalOpen(false);
      resetForm();
      fetchCustomers();
    } catch (err: any) {
      toast.error(err.message || 'Action failed');
    }
  };

  const resetForm = () => {
    setCustomerForm({ first_name: '', last_name: '', phone: '', email: '', address: '' });
    setIsEditing(false);
    setSelectedCustomerId(null);
  };

  const handleEditClick = (customer: Customer) => {
    setCustomerForm({
      first_name: customer.first_name,
      last_name: customer.last_name,
      phone: customer.phone_no,
      email: customer.email_address,
      address: customer.address
    });
    setSelectedCustomerId(customer.id);
    setIsEditing(true);
    setIsCustomerModalOpen(true);
  };

  const handleDeleteCustomer = async (id: number | string) => {
    if (!window.confirm('Are you sure you want to delete this customer? This will permanentely remove them from the database.')) return;
    try {
      await apiCall(`/customers/list/${id}/`, 'DELETE');
      toast.success('Customer deleted successfully');
      fetchCustomers();
    } catch (err: any) {
      // Use the specific error message from the backend if available
      toast.error(err.message || 'Failed to delete customer');
    }
  };

  const [reportLoadingId, setReportLoadingId] = useState<number | null>(null);

  const handleCustomerReport = async (customer: Customer) => {
    setReportLoadingId(customer.id);
    try {
      const token = sessionStorage.getItem('access_token');
      const response = await fetch(`/api/customers/list/${customer.id}/statement/`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error('Failed to generate statement');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch {
      toast.error('Failed to generate customer statement');
    } finally {
      setReportLoadingId(null);
    }
  };

  const filteredCustomers = customers.filter(c => 
    (c.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.phone_no || '').includes(searchQuery)
  );

  const ITEMS_PER_PAGE = 20;
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / ITEMS_PER_PAGE));
  const paginated = filteredCustomers.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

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
          <h1 className="text-3xl font-light text-slate-800 tracking-tight group-hover:text-primary transition-colors">Shop Customers</h1>
          <p className="text-[10px] font-semibold text-primary/40 uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-all mt-1">Export Customer Report</p>
        </a>
        <div className="h-[1px] w-full max-w-[600px] bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
      </div>

      <div className="w-full space-y-4">
        <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
          <CardContent className="p-0">
            
            {/* UNIQUE HORIZONTAL TOOLBAR */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 px-4 md:px-8 py-6 md:py-8 border-b border-slate-100 bg-white">
              <div className="flex flex-col gap-2 w-full lg:w-auto">
                <Button 
                  onClick={() => { resetForm(); setIsCustomerModalOpen(true); }}
                  className="h-11 px-6 bg-primary hover:bg-primary/90 text-white rounded-lg shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto"
                >
                  <Plus className="h-4 w-4" />
                  <span className="text-[11px] font-black uppercase tracking-widest">Register Customer</span>
                </Button>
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
                  Visualizing <span className="text-slate-900 font-semibold">{filteredCustomers.length}</span> customer records
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative group w-full max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Filter by customer name, phone or email..." 
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                />
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Active Customer Base</span>
                </div>
              </div>
            </div>
            
            <div className="w-full overflow-x-auto">
              <Table className="border-none min-w-[900px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-b border-slate-200 hover:bg-transparent">
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 w-[50px] text-center border-r border-slate-100 uppercase">#</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Customer Name</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Phone No</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Account Balance</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 text-center uppercase">Quick Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-20">
                        <div className="flex flex-col items-center gap-3">
                          <Loader2 className="h-6 w-6 animate-spin text-primary opacity-50" />
                          <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Retrieving Data...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : paginated.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <Users className="h-10 w-10 text-slate-100" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">No customers found</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginated.map((customer, index) => {
                      const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                      const balValue = parseFloat(customer.balance);
                      return (
                        <TableRow key={customer.id} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                          <TableCell className="px-3 py-3 text-slate-400 text-xs text-center border-r border-slate-100 font-normal">{rowNum}</TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-700 text-xs border-r border-slate-100 truncate max-w-[200px]">
                            {customer.name}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-600 text-xs border-r border-slate-100">
                            {customer.phone_no || '—'}
                          </TableCell>
                          <TableCell className={`px-3 py-3 font-normal text-xs border-r border-slate-100 text-left ${balValue < 0 ? 'text-red-500' : 'text-black'}`}>
                            {balValue < 0 ? `-₦${Math.abs(balValue).toLocaleString()}` : `₦${balValue.toLocaleString()}`}
                          </TableCell>
                          <TableCell className="px-3 py-3 text-center">
                            <div className="flex items-center justify-center gap-4">
                              <div className="flex items-center gap-2">
                                <Button 
                                  onClick={() => navigate(`/dashboard/new-sale/${customer.id}`)}
                                  variant="outline" 
                                  size="sm" 
                                  className="h-8 w-24 text-[10px] font-semibold uppercase bg-white text-slate-700 border-slate-200 hover:bg-primary/5 hover:text-primary transition-all rounded-md gap-1.5"
                                >
                                  <ShoppingCart className="h-3.5 w-3.5" /> <span>Sell</span>
                                </Button>
                                <Button 
                                  onClick={() => handleCustomerReport(customer)}
                                  variant="outline" 
                                  size="sm" 
                                  disabled={reportLoadingId === customer.id}
                                  className="h-8 w-28 text-[10px] font-semibold uppercase bg-white text-slate-700 border-slate-200 hover:bg-primary/5 hover:text-primary transition-all rounded-md gap-1.5"
                                >
                                  {reportLoadingId === customer.id
                                    ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    : <FileText className="h-3.5 w-3.5" />}
                                  <span>{reportLoadingId === customer.id ? '...' : 'Statement'}</span>
                                </Button>
                                <Button 
                                  onClick={() => navigate(`/dashboard/shop-customers/${customer.id}`)}
                                  variant="outline" 
                                  size="sm" 
                                  className="h-8 w-24 text-[10px] font-semibold uppercase bg-white text-slate-700 border-slate-200 hover:bg-slate-50 transition-all rounded-md gap-1.5"
                                >
                                  <Eye className="h-3.5 w-3.5" /> <span>View</span>
                                </Button>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleEditClick(customer)}
                                  className="text-amber-500 hover:text-amber-600 transition-colors p-1.5 hover:bg-amber-50 rounded-full"
                                >
                                  <Edit2 className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteCustomer(customer.id)}
                                  className="text-red-500 hover:text-red-600 transition-colors p-1.5 hover:bg-red-50 rounded-full"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* FOOTER PAGINATION */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <div className="hidden sm:block text-[10px] text-slate-400 font-semibold uppercase tracking-widest">
                Showing {paginated.length} of {filteredCustomers.length} records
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

      <Dialog open={isCustomerModalOpen} onOpenChange={(val) => { if(!val) resetForm(); setIsCustomerModalOpen(val); }}>
        <DialogContent className="sm:max-w-[450px] rounded-sm border-none shadow-xl">
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-xl font-bold text-primary">{isEditing ? 'Update Customer' : 'Register New Customer'}</DialogTitle>
            <p className="text-xs text-slate-500">{isEditing ? 'Update the details of this customer.' : 'Add a new customer to your database.'}</p>
          </DialogHeader>
          <form onSubmit={handleSubmitCustomer} className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">FIRST NAME</Label>
                <Input 
                  required
                  value={customerForm.first_name}
                  onChange={e => setCustomerForm({...customerForm, first_name: e.target.value})}
                  className="h-10 rounded-sm bg-slate-50 border-slate-100"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">LAST NAME</Label>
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
                <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">PHONE NUMBER</Label>
                <Input 
                  required
                  value={customerForm.phone}
                  onChange={e => setCustomerForm({...customerForm, phone: e.target.value})}
                  className="h-10 rounded-sm bg-slate-50 border-slate-100"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">EMAIL (OPTIONAL)</Label>
                <Input 
                  type="email"
                  value={customerForm.email}
                  onChange={e => setCustomerForm({...customerForm, email: e.target.value})}
                  className="h-10 rounded-sm bg-slate-50 border-slate-100"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-medium uppercase tracking-wider text-slate-400">PHYSICAL ADDRESS</Label>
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
              <Button type="submit" className="h-11 rounded-sm flex-1 font-semibold bg-primary text-white">
                {isEditing ? 'Update Identity' : 'Confirm Registration'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
