import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Search, Eye, Plus, Pencil, Trash2, ShieldCheck, Store, CheckCircle, XCircle, Clock, MapPin, Phone, Mail, User, Shield } from 'lucide-react';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

interface Vendor {
  id: number;
  business_name: string;
  full_name: string;
  email: string;
  phone: string;
  is_verified: boolean;
  can_setup_shop: boolean;
  has_shop: boolean;
  shop_name: string;
  shop_is_active: boolean;
  subscription_type: string;
  subscription_days_left: number;
  subscription_start: string;
  subscription_end: string;
  products_count: number;
  state: string;
  local_government: string;
  address: string;
  has_subscription: boolean;
  ecommerce_enabled: boolean;
  inventory_enabled: boolean;
}

export default function AdminVendors() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [newVendor, setNewVendor] = useState({
    email: '',
    password: '',
    full_name: '',
    business_name: '',
    phone: '',
    state: '',
    local_government: '',
    address: ''
  });

  const fetchVendors = async () => {
    setLoading(true);
    try {
      const data = await apiCall('/vendors/admin/vendors/', 'GET');
      setVendors(data);
    } catch (error) {
      toast.error('Failed to fetch vendors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVendors();
  }, []);

  const handleTogglePermission = async (vendorId: number, field: string, currentValue: boolean) => {
    try {
      await apiCall(`/vendors/admin/vendors/${vendorId}/`, 'PATCH', { [field]: !currentValue });
      toast.success(`${field.replace('_', ' ')} updated successfully`);
      fetchVendors();
      if (selectedVendor && selectedVendor.id === vendorId) {
        setSelectedVendor({...selectedVendor, [field]: !currentValue} as Vendor);
      }
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Failed to update permission');
    }
  };

  const handleUpdatePlan = async (vendorId: number, plan: string) => {
    try {
      await apiCall(`/vendors/admin/vendors/${vendorId}/`, 'PATCH', { 
        subscription_type: plan,
        has_subscription: plan !== 'None',
        subscription_days_left: 30 // Reset to 30 days when changing plan
      });
      toast.success(`Plan updated to ${plan}`);
      fetchVendors();
      if (selectedVendor && selectedVendor.id === vendorId) {
        setSelectedVendor({
          ...selectedVendor, 
          subscription_type: plan, 
          has_subscription: plan !== 'None',
          subscription_days_left: 30
        } as Vendor);
      }
    } catch (error) {
      toast.error('Failed to update plan');
    }
  };

  const handleAdjustDays = async (vendorId: number, days: number) => {
    try {
      await apiCall(`/vendors/admin/vendors/${vendorId}/`, 'PATCH', { 
        subscription_days_left: days
      });
      toast.success(`Subscription adjusted to ${days} days`);
      fetchVendors();
      if (selectedVendor && selectedVendor.id === vendorId) {
        setSelectedVendor({...selectedVendor, subscription_days_left: days} as Vendor);
      }
    } catch (error) {
      toast.error('Failed to adjust days');
    }
  };

  const handleAddVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiCall('/vendors/admin/vendors/', 'POST', newVendor);
      toast.success('Vendor created successfully');
      setIsAddOpen(false);
      fetchVendors();
      setNewVendor({
        email: '',
        password: '',
        full_name: '',
        business_name: '',
        phone: '',
        state: '',
        local_government: '',
        address: ''
      });
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Failed to create vendor');
    }
  };

  const filteredVendors = vendors.filter(v =>
    v.business_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredVendors.length / itemsPerPage);
  const paginatedVendors = filteredVendors.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6">
      <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-border/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
          <div>
            <CardTitle className="text-lg font-medium text-primary tracking-tight">Platform Vendors</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">Directory of business owners and subscription statuses.</p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-9 px-4 font-semibold bg-primary hover:bg-primary/90 text-white rounded-sm">
                <Plus className="h-4 w-4 mr-2" />
                Create Vendor
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-[2rem] p-8">
              <DialogHeader className="space-y-3">
                <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center">
                  <Store className="w-8 h-8 text-primary" />
                </div>
                <DialogTitle className="text-3xl font-medium text-primary tracking-tight">Onboard Vendor</DialogTitle>
                <p className="text-slate-500 font-medium text-sm">Register a new business entity on the platform.</p>
              </DialogHeader>
              <form onSubmit={handleAddVendor} className="space-y-4 py-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Email Address</Label>
                    <Input type="email" required value={newVendor.email} onChange={e => setNewVendor({...newVendor, email: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Password</Label>
                    <Input type="password" required value={newVendor.password} onChange={e => setNewVendor({...newVendor, password: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Owner Full Name</Label>
                    <Input required value={newVendor.full_name} onChange={e => setNewVendor({...newVendor, full_name: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Business Name</Label>
                    <Input required value={newVendor.business_name} onChange={e => setNewVendor({...newVendor, business_name: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Phone Number</Label>
                    <Input required value={newVendor.phone} onChange={e => setNewVendor({...newVendor, phone: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">State</Label>
                    <Input required value={newVendor.state} onChange={e => setNewVendor({...newVendor, state: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">LGA</Label>
                    <Input required value={newVendor.local_government} onChange={e => setNewVendor({...newVendor, local_government: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none" />
                  </div>
                  <div className="md:col-span-2 space-y-1.5">
                    <Label className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Business Address</Label>
                    <Input required value={newVendor.address} onChange={e => setNewVendor({...newVendor, address: e.target.value})} className="h-12 rounded-xl bg-slate-50 border-none" />
                  </div>
                </div>
                <DialogFooter className="pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)} className="h-12 rounded-xl flex-1 font-medium">Cancel</Button>
                  <Button type="submit" className="h-12 rounded-xl flex-1 font-medium bg-primary text-white">Create Profile</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent className="p-0">
          {/* Top Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 border-b border-slate-100">
            <div className="relative max-w-xs flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input 
                value={searchQuery} 
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }} 
                className="pl-9 h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20 text-xs w-full" 
                placeholder="Search business, owner, or email..." 
              />
            </div>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>First</Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const page = i + 1;
                return (
                  <Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-9 w-9 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`} onClick={() => setCurrentPage(page)}>{page}</Button>
                );
              })}
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>Last</Button>
            </div>
          </div>

          {/* Report Link */}
          <div className="flex justify-center py-6 border-b border-border/30">
            <Button variant="link" className="text-primary font-medium uppercase tracking-widest text-[10px] underline decoration-2 underline-offset-8">
              Vendor Directory Report
            </Button>
          </div>
          
          <div className="w-full overflow-x-auto">
            <table className="w-full table-fixed text-sm min-w-[800px]">
              <thead>
                <tr className="border-b border-border/60 bg-white">
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-8">#</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[30%]">Business & Owner</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[20%]">Subscription</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[18%]">Permissions</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[14%]">Status</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[9%]">Products</th>
                  <th className="text-center px-3 py-3 text-[11px] font-semibold text-slate-600 w-[9%]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-16">
                      <div className="flex flex-col items-center gap-2">
                        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
                        <span className="text-xs text-muted-foreground font-medium">Scanning network...</span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedVendors.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-16">
                      <div className="flex flex-col items-center gap-2">
                        <Store className="h-10 w-10 text-muted-foreground/25" />
                        <span className="text-sm text-muted-foreground italic">No vendors found.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedVendors.map((vendor, index) => {
                    const rowNum = (currentPage - 1) * itemsPerPage + index + 1;
                    return (
                      <tr key={vendor.id} className="border-b border-border/30 hover:bg-slate-50/60 transition-colors">
                        <td className="px-3 py-2.5 text-xs text-slate-500 font-medium border-r border-border/20">{rowNum}</td>
                        <td className="px-3 py-2.5 border-r border-border/20 overflow-hidden">
                          <div className="flex flex-col">
                            <span className="text-xs font-medium text-primary flex items-center gap-1.5">
                              <span className="truncate">{vendor.business_name}</span>
                              {vendor.is_verified && <ShieldCheck className="h-3 w-3 text-blue-500 shrink-0" />}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-medium italic truncate">{vendor.full_name}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 border-r border-border/20 overflow-hidden">
                          <div className="flex flex-col text-xs gap-1">
                            <span className="text-[10px] text-slate-600 font-medium truncate">{vendor.email}</span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Badge variant={vendor.subscription_type === 'Standard' ? "default" : (vendor.subscription_type === 'Free Trial' ? "secondary" : "outline")} className="text-[9px] px-1.5 h-4 font-bold uppercase tracking-tighter">
                                {vendor.subscription_type || 'No Sub'}
                              </Badge>
                              <span className="text-[9px] flex items-center gap-1 text-slate-400 font-bold uppercase tracking-tighter whitespace-nowrap">
                                <Clock className="h-2.5 w-2.5" /> {vendor.subscription_days_left}D Left
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 border-r border-border/20">
                          <div className="flex flex-col gap-1.5">
                            <button 
                              onClick={() => handleTogglePermission(vendor.id, 'is_verified', vendor.is_verified)}
                              className={`flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-tighter py-0.5 px-2 rounded-sm border transition-all w-fit ${vendor.is_verified ? 'border-green-500 text-green-600 bg-green-50' : 'border-slate-200 text-slate-400 hover:border-green-300'}`}
                            >
                              {vendor.is_verified ? <CheckCircle className="h-2.5 w-2.5" /> : <XCircle className="h-2.5 w-2.5" />}
                              Verified
                            </button>
                            <button 
                              onClick={() => handleTogglePermission(vendor.id, 'can_setup_shop', vendor.can_setup_shop)}
                              className={`flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-tighter py-0.5 px-2 rounded-sm border transition-all w-fit ${vendor.can_setup_shop ? 'border-blue-500 text-blue-600 bg-blue-50' : 'border-slate-200 text-slate-400 hover:border-blue-300'}`}
                            >
                              {vendor.can_setup_shop ? <CheckCircle className="h-2.5 w-2.5" /> : <XCircle className="h-2.5 w-2.5" />}
                              Shop Setup
                            </button>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 border-r border-border/20 overflow-hidden">
                          <div className="flex flex-col gap-1">
                            {vendor.has_shop ? (
                              <Badge variant="outline" className={`text-[9px] h-4 px-1.5 font-bold uppercase tracking-tighter border-green-500 text-green-500 bg-green-50 ${!vendor.shop_is_active ? 'opacity-50 grayscale' : ''}`}>
                                <span className="truncate max-w-[80px] block">{vendor.shop_name}</span>
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[9px] h-4 px-1.5 font-bold uppercase tracking-tighter border-yellow-500 text-yellow-600 bg-yellow-50">
                                No Shop
                              </Badge>
                            )}
                            <span className="text-[10px] text-slate-400 font-medium ml-1 truncate">{vendor.state}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 border-r border-border/20 text-center">
                          <Badge variant="secondary" className="text-[10px] font-bold px-2">{vendor.products_count}</Badge>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <div className="flex items-center justify-center gap-0.5">
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-primary" onClick={() => {setSelectedVendor(vendor); setIsDetailOpen(true);}} title="View Full Profile">
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-primary" title="Edit Profile">
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-destructive" title="Archive Vendor">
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
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                Showing {paginatedVendors.length} of {filteredVendors.length} registered vendors
              </p>
            </div>
            <div className="flex items-center gap-1 ml-auto">
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === 1}>First</Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const page = i + 1;
                return (
                  <Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-9 w-9 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`} onClick={() => { setCurrentPage(page); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{page}</Button>
                );
              })}
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => { setCurrentPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={currentPage === totalPages}>Last</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Vendor Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Store className="h-5 w-5 text-primary" /> 
              Vendor Profile: {selectedVendor?.business_name}
            </DialogTitle>
          </DialogHeader>
          {selectedVendor && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
              <div className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase text-muted-foreground font-medium tracking-widest">Business Information</Label>
                  <div className="bg-slate-50 p-3 rounded-xl space-y-2">
                    <p className="flex items-center gap-2 text-sm font-medium"><Store className="h-4 w-4 text-primary" /> {selectedVendor.business_name}</p>
                    <p className="flex items-center gap-2 text-sm"><User className="h-4 w-4 text-primary" /> {selectedVendor.full_name}</p>
                    <p className="flex items-center gap-2 text-sm"><Mail className="h-4 w-4 text-primary" /> {selectedVendor.email}</p>
                    <p className="flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-primary" /> {selectedVendor.phone}</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] uppercase text-muted-foreground font-medium tracking-widest">Platform Access Toggles</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button 
                      variant="outline" 
                      className={`h-16 flex flex-col gap-1 ${selectedVendor.is_verified ? 'border-green-500 bg-green-50' : ''}`}
                      onClick={() => handleTogglePermission(selectedVendor.id, 'is_verified', selectedVendor.is_verified)}
                    >
                      <CheckCircle className={`h-5 w-5 ${selectedVendor.is_verified ? 'text-green-500' : 'text-slate-300'}`} />
                      <span className="text-[10px] font-medium">VERIFIED</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      className={`h-16 flex flex-col gap-1 ${selectedVendor.can_setup_shop ? 'border-blue-500 bg-blue-50' : ''}`}
                      onClick={() => handleTogglePermission(selectedVendor.id, 'can_setup_shop', selectedVendor.can_setup_shop)}
                    >
                      <Store className={`h-5 w-5 ${selectedVendor.can_setup_shop ? 'text-blue-500' : 'text-slate-300'}`} />
                      <span className="text-[10px] font-medium">SHOP SETUP</span>
                    </Button>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] uppercase text-muted-foreground font-medium tracking-widest">Solution Management</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button 
                      variant="outline" 
                      className={`h-16 flex flex-col gap-1 ${selectedVendor.ecommerce_enabled ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'text-slate-400 border-slate-200'}`}
                      onClick={() => handleTogglePermission(selectedVendor.id, 'ecommerce_enabled', selectedVendor.ecommerce_enabled)}
                    >
                      <CheckCircle className={`h-5 w-5 ${selectedVendor.ecommerce_enabled ? 'text-indigo-500' : 'text-slate-300'}`} />
                      <span className="text-[10px] font-medium">E-SHOP SOLUTION</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      className={`h-16 flex flex-col gap-1 ${selectedVendor.inventory_enabled ? 'border-teal-500 bg-teal-50 text-teal-700' : 'text-slate-400 border-slate-200'}`}
                      onClick={() => handleTogglePermission(selectedVendor.id, 'inventory_enabled', selectedVendor.inventory_enabled)}
                    >
                      <CheckCircle className={`h-5 w-5 ${selectedVendor.inventory_enabled ? 'text-teal-500' : 'text-slate-300'}`} />
                      <span className="text-[10px] font-medium">INVENTORY/ERP</span>
                    </Button>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase text-muted-foreground font-medium tracking-widest">Subscription Control</Label>
                  <div className="bg-primary/5 p-4 rounded-xl border border-primary/10 space-y-4">
                    <div className="flex justify-between items-center">
                      <Badge variant={selectedVendor.subscription_type === 'Standard' ? "default" : (selectedVendor.subscription_type === 'Free Trial' ? "secondary" : "outline")}>
                        {selectedVendor.subscription_type || 'NO ACTIVE PLAN'}
                      </Badge>
                      <div className="text-right">
                        <span className="text-xs font-medium text-primary block">{selectedVendor.subscription_days_left} Days Left</span>
                        {selectedVendor.subscription_end && (
                          <span className="text-[9px] text-muted-foreground">Expires: {new Date(selectedVendor.subscription_end).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-[9px] font-medium text-muted-foreground">START DATE</Label>
                        <p className="text-xs font-medium">
                          {selectedVendor.subscription_start ? new Date(selectedVendor.subscription_start).toLocaleDateString() : 'N/A'}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[9px] font-medium text-muted-foreground">ADJUST DAYS</Label>
                        <div className="flex gap-2">
                          <Input 
                            type="number" 
                            className="h-7 text-xs w-20" 
                            defaultValue={selectedVendor.subscription_days_left}
                            onBlur={(e) => handleAdjustDays(selectedVendor.id, parseInt(e.target.value))}
                          />
                          <Button size="sm" variant="ghost" className="h-7 text-[10px] px-2 text-destructive" onClick={() => handleUpdatePlan(selectedVendor.id, 'None')}>Remove</Button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-primary/10">
                      <Label className="text-[9px] font-medium text-muted-foreground">SWITCH PLAN MANUALLY</Label>
                      <div className="grid grid-cols-2 gap-1">
                        <Button size="sm" variant={selectedVendor.subscription_type === 'Standard' ? 'default' : 'outline'} className="text-[9px] h-7" onClick={() => handleUpdatePlan(selectedVendor.id, 'Standard')}>Standard</Button>
                        <Button size="sm" variant={selectedVendor.subscription_type === 'Free Trial' ? 'default' : 'outline'} className="text-[9px] h-7" onClick={() => handleUpdatePlan(selectedVendor.id, 'Free Trial')}>Trial</Button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] uppercase text-muted-foreground font-medium tracking-widest">Location Info</Label>
                  <div className="bg-slate-50 p-3 rounded-xl space-y-1">
                    <p className="flex items-start gap-2 text-sm"><MapPin className="h-4 w-4 text-primary mt-0.5" /> {selectedVendor.address}</p>
                    <p className="text-xs text-muted-foreground ml-6">{selectedVendor.local_government}, {selectedVendor.state} State</p>
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={() => setIsDetailOpen(false)}>Close Overview</Button>
            <Button className="font-medium" onClick={() => {toast.success("Vendor settings saved locally."); setIsDetailOpen(false);}}>Sync Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
