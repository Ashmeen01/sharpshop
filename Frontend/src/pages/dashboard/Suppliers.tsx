import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Users, Package, Eye, Edit2, Trash2, Loader2, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';

interface Supplier {
  id: number;
  supplier_code: string;
  first_name: string;
  last_name: string;
  business_name: string;
  full_name: string;
  phone: string;
  email: string;
  address: string;
  balance: number;
  status: string;
  created_at: string;
}


export default function Suppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [reportLoadingId, setReportLoadingId] = useState<number | null>(null);

  // Register/Edit modal
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [editingSupplierId, setEditingSupplierId] = useState<number | null>(null);
  const [supplierForm, setSupplierForm] = useState({
    first_name: '', last_name: '', business_name: '', phone: '', email: '', address: '',
  });

  const navigate = useNavigate();

  // Pagination
  const ITEMS_PER_PAGE = 20;
  const [currentPage, setCurrentPage] = useState(1);

  const handleSupplierReport = async (supplier: Supplier) => {
    setReportLoadingId(supplier.id);
    try {
      const token = sessionStorage.getItem('access_token');
      const response = await fetch(`/api/suppliers/list/${supplier.id}/statement/`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error('Failed to generate statement');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch {
      toast.error('Failed to generate supplier statement');
    } finally {
      setReportLoadingId(null);
    }
  };

  const fetchSuppliers = useCallback(async () => {
    try {
      const data = await apiCall('/suppliers/list/', 'GET');
      setSuppliers(Array.isArray(data) ? data : []);
    } catch { toast.error('Failed to load suppliers'); }
    finally { setLoading(false); }
  }, []);


  useEffect(() => { fetchSuppliers(); }, [fetchSuppliers]);

  const openEdit = (supplier: Supplier) => {
    setEditingSupplierId(supplier.id);
    setSupplierForm({
      first_name: supplier.first_name || '',
      last_name: supplier.last_name || '',
      business_name: supplier.business_name || '',
      phone: supplier.phone || '',
      email: supplier.email || '',
      address: supplier.address || '',
    });
    setIsSupplierModalOpen(true);
  };

  const handleCreateOrUpdateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        first_name: supplierForm.first_name,
        last_name: supplierForm.last_name,
        business_name: supplierForm.business_name || undefined,
        phone: supplierForm.phone,
        email: supplierForm.email,
        address: supplierForm.address,
      };
      
      if (editingSupplierId) {
        await apiCall(`/suppliers/list/${editingSupplierId}/`, 'PUT', payload);
        toast.success('Supplier updated successfully');
      } else {
        await apiCall('/suppliers/list/', 'POST', payload);
        toast.success('Supplier registered');
      }
      
      setIsSupplierModalOpen(false);
      setEditingSupplierId(null);
      setSupplierForm({ first_name: '', last_name: '', business_name: '', phone: '', email: '', address: '' });
      fetchSuppliers();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to save supplier');
    }
  };

  const handleDeleteSupplier = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this supplier?')) return;
    try {
      await apiCall(`/suppliers/list/${id}/`, 'DELETE');
      toast.success('Supplier deleted successfully');
      fetchSuppliers();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to delete supplier');
    }
  };

  const filtered = suppliers.filter(s =>
    s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.business_name && s.business_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
    s.phone.includes(searchQuery)
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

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
          <h1 className="text-3xl font-light text-slate-800 tracking-tight group-hover:text-primary transition-colors">Supplier Directory</h1>
          <p className="text-[10px] font-semibold text-primary/40 uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-all mt-1">Export Suppliers Report</p>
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
                  onClick={() => { setEditingSupplierId(null); setSupplierForm({ first_name: '', last_name: '', business_name: '', phone: '', email: '', address: '' }); setIsSupplierModalOpen(true); }}
                  className="h-11 px-6 bg-primary hover:bg-primary/90 text-white rounded-lg shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto"
                >
                  <Plus className="h-4 w-4" />
                  <span className="text-[11px] font-black uppercase tracking-widest">Register Supplier</span>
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
                  Visualizing <span className="text-slate-900 font-semibold">{filtered.length}</span> verified supply partners
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative group w-full max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Filter by name, business or phone..." 
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                />
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Partner Network</span>
                </div>
              </div>
            </div>
            
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[900px] border-none">
                <thead className="bg-slate-50">
                  <tr className="border-b border-slate-200">
                    <th className="text-[11px] font-semibold text-slate-500 h-11 px-3 w-[50px] text-center border-r border-slate-100 uppercase">SN</th>
                    <th className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Supplier Details</th>
                    <th className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Phone</th>
                    <th className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Balance</th>
                    <th className="text-[11px] font-semibold text-slate-500 h-11 px-3 text-center uppercase">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 className="h-8 w-8 animate-spin text-primary" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Syncing partners...</span>
                        </div>
                      </td>
                    </tr>
                  ) : paginated.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <Users className="h-10 w-10 text-slate-100" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">No suppliers found</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginated.map((supplier, index) => {
                      const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                      const isDebt = supplier.balance > 0;
                      return (
                        <tr key={supplier.id} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                          <td className="px-3 py-3 text-slate-400 text-xs text-center border-r border-slate-100 font-normal">{rowNum}</td>
                          <td className="px-3 py-3 border-r border-slate-100">
                            <div className="flex flex-col">
                              <span className="font-normal text-slate-700 text-xs">{supplier.full_name}</span>
                              {supplier.business_name && <span className="text-[10px] text-slate-400 italic">{supplier.business_name}</span>}
                            </div>
                          </td>
                          <td className="px-3 py-3 font-normal text-slate-500 text-xs border-r border-slate-100 italic">
                            {supplier.phone || '---'}
                          </td>
                          <td className={`px-3 py-3 font-normal text-xs border-r border-slate-100 ${isDebt ? 'text-red-600' : 'text-slate-600'}`}>
                            ₦{supplier.balance.toLocaleString()}
                          </td>
                          <td className="px-2 py-3 text-center">
                            <div className="flex items-center justify-center gap-4">
                              <div className="flex items-center gap-2">
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  onClick={() => navigate(`/dashboard/new-purchase/${supplier.id}`)}
                                  className="h-8 w-28 text-[10px] font-semibold uppercase bg-white text-slate-700 border-slate-200 hover:bg-primary/5 hover:text-primary transition-all rounded-md gap-1.5"
                                >
                                  <Package className="h-3.5 w-3.5" /> <span>Purchase</span>
                                </Button>
                                <Button 
                                  id={`supplier-report-btn-${supplier.id}`}
                                  variant="outline" 
                                  size="sm" 
                                  onClick={() => handleSupplierReport(supplier)}
                                  disabled={reportLoadingId === supplier.id}
                                  className="h-8 w-28 text-[10px] font-semibold uppercase bg-white text-slate-700 border-slate-200 hover:bg-primary/5 hover:text-primary transition-all rounded-md gap-1.5"
                                >
                                  {reportLoadingId === supplier.id
                                    ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    : <FileText className="h-3.5 w-3.5" />}
                                  <span>{reportLoadingId === supplier.id ? '...' : 'Statement'}</span>
                                </Button>
                                <Button 
                                  onClick={() => navigate(`/dashboard/suppliers/${supplier.id}`)}
                                  variant="outline" 
                                  size="sm" 
                                  className="h-8 w-24 text-[10px] font-semibold uppercase bg-white text-slate-700 border-slate-200 hover:bg-slate-50 transition-all rounded-md gap-1.5"
                                >
                                  <Eye className="h-3.5 w-3.5" /> <span>View</span>
                                </Button>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => openEdit(supplier)}
                                  className="text-amber-500 hover:text-amber-600 transition-colors p-1.5 hover:bg-amber-50 rounded-full"
                                >
                                  <Edit2 className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteSupplier(supplier.id)}
                                  className="text-red-500 hover:text-red-600 transition-colors p-1.5 hover:bg-red-50 rounded-full"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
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

      {/* ── Register Supplier Modal ───────────────────────────────── */}
      <Dialog open={isSupplierModalOpen} onOpenChange={setIsSupplierModalOpen}>
        <DialogContent className="sm:max-w-[500px] p-8 rounded-[2rem]">
          <DialogHeader className="space-y-3">
            <DialogTitle className="text-2xl font-light text-primary tracking-tight">{editingSupplierId ? 'Update Partner' : 'New Supplier Registry'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateOrUpdateSupplier} className="space-y-6 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">First Name</Label>
                <Input required value={supplierForm.first_name} onChange={e => setSupplierForm({ ...supplierForm, first_name: e.target.value })} className="h-12 bg-slate-50 border-none rounded-xl text-slate-800 font-medium" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Last Name</Label>
                <Input required value={supplierForm.last_name} onChange={e => setSupplierForm({ ...supplierForm, last_name: e.target.value })} className="h-12 bg-slate-50 border-none rounded-xl text-slate-800 font-medium" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Business Name (Optional)</Label>
                <Input value={supplierForm.business_name} onChange={e => setSupplierForm({ ...supplierForm, business_name: e.target.value })} className="h-12 bg-slate-50 border-none rounded-xl text-slate-800 font-medium" />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Phone Number</Label>
                <Input required value={supplierForm.phone} onChange={e => setSupplierForm({ ...supplierForm, phone: e.target.value })} className="h-12 bg-slate-50 border-none rounded-xl text-slate-800 font-medium" />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Email Address (Optional)</Label>
              <Input type="email" value={supplierForm.email} onChange={e => setSupplierForm({ ...supplierForm, email: e.target.value })} className="h-12 bg-slate-50 border-none rounded-xl text-slate-800 font-medium" />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Physical Address</Label>
              <Input value={supplierForm.address} onChange={e => setSupplierForm({ ...supplierForm, address: e.target.value })} className="h-12 bg-slate-50 border-none rounded-xl text-slate-800 font-medium" />
            </div>
            <DialogFooter className="pt-4 gap-3">
              <Button type="button" variant="ghost" onClick={() => setIsSupplierModalOpen(false)} className="rounded-xl h-12 flex-1 font-bold text-slate-400">Cancel</Button>
              <Button type="submit" className="bg-primary hover:bg-primary/90 text-white font-bold rounded-xl h-12 flex-1 shadow-lg shadow-primary/20 transition-all">Save Details</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
