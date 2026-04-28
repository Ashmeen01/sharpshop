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
    } catch (error) {
      toast.error('Failed to update permission');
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)} 
            className="pl-9" 
            placeholder="Search vendors..." 
          />
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Vendor
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Vendor Account</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddVendor} className="space-y-4 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Email Address</Label>
                  <Input 
                    type="email" 
                    required 
                    value={newVendor.email} 
                    onChange={e => setNewVendor({...newVendor, email: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Password</Label>
                  <Input 
                    type="password" 
                    required 
                    value={newVendor.password} 
                    onChange={e => setNewVendor({...newVendor, password: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input 
                    required 
                    value={newVendor.full_name} 
                    onChange={e => setNewVendor({...newVendor, full_name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Business Name</Label>
                  <Input 
                    required 
                    value={newVendor.business_name} 
                    onChange={e => setNewVendor({...newVendor, business_name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <Input 
                    required 
                    value={newVendor.phone} 
                    onChange={e => setNewVendor({...newVendor, phone: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>State</Label>
                  <Input 
                    required 
                    value={newVendor.state} 
                    onChange={e => setNewVendor({...newVendor, state: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>LGA</Label>
                  <Input 
                    required 
                    value={newVendor.local_government} 
                    onChange={e => setNewVendor({...newVendor, local_government: e.target.value})}
                  />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <Label>Business Address</Label>
                  <Input 
                    required 
                    value={newVendor.address} 
                    onChange={e => setNewVendor({...newVendor, address: e.target.value})}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                <Button type="submit">Create Vendor Profile</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-center mb-6">
            <span className="text-xs font-bold tracking-widest text-primary uppercase border-b-2 border-primary pb-1">
              Vendor Registry
            </span>
          </div>
          
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Business & Owner</TableHead>
                  <TableHead>Contact & Sub</TableHead>
                  <TableHead>Permissions</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Products</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10">Loading vendors...</TableCell>
                  </TableRow>
                ) : paginatedVendors.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10">No vendors found.</TableCell>
                  </TableRow>
                ) : (
                  paginatedVendors.map((vendor) => (
                    <TableRow key={vendor.id} className="group">
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-bold text-primary flex items-center gap-2">
                            {vendor.business_name}
                            {vendor.is_verified && <ShieldCheck className="h-3 w-3 text-blue-500" />}
                          </span>
                          <span className="text-xs text-muted-foreground">{vendor.full_name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col text-xs gap-1">
                          <span className="text-muted-foreground">{vendor.email}</span>
                          <div className="flex items-center gap-2">
                            <Badge variant={vendor.subscription_type === 'Premium' ? "default" : (vendor.subscription_type === 'Free Trial' ? "secondary" : "outline")} className="text-[9px] px-1.5 h-4">
                              {vendor.subscription_type || 'No Sub'}
                            </Badge>
                            <span className="text-[10px] flex items-center gap-1 text-muted-foreground font-medium">
                              <Clock className="h-3 w-3" /> {vendor.subscription_days_left}d left
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className={`h-7 text-[10px] gap-1.5 transition-all ${vendor.is_verified ? 'border-green-500 text-green-600 bg-green-50' : 'border-slate-200 hover:border-green-500'}`}
                            onClick={() => handleTogglePermission(vendor.id, 'is_verified', vendor.is_verified)}
                          >
                            {vendor.is_verified ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                            {vendor.is_verified ? 'Verified' : 'Verify Vendor'}
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className={`h-7 text-[10px] gap-1.5 transition-all ${vendor.can_setup_shop ? 'border-blue-500 text-blue-600 bg-blue-50' : 'border-slate-200 hover:border-blue-500'}`}
                            onClick={() => handleTogglePermission(vendor.id, 'can_setup_shop', vendor.can_setup_shop)}
                          >
                            {vendor.can_setup_shop ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                            {vendor.can_setup_shop ? 'Can Create Shop' : 'Enable Shop Setup'}
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          {vendor.has_shop ? (
                            <Badge variant="outline" className={`text-[10px] w-fit border-green-500 text-green-500 bg-green-50 ${!vendor.shop_is_active ? 'opacity-50 grayscale' : ''}`}>
                              Shop: {vendor.shop_name}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] w-fit border-yellow-500 text-yellow-500 bg-yellow-50">
                              No Shop
                            </Badge>
                          )}
                          <span className="text-[10px] text-muted-foreground">{vendor.state}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-bold">
                          {vendor.products_count}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {setSelectedVendor(vendor); setIsDetailOpen(true);}}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8"><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="mt-6">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                  </PaginationItem>
                  {[...Array(totalPages)].map((_, i) => (
                    <PaginationItem key={i}>
                      <PaginationLink 
                        onClick={() => setCurrentPage(i + 1)}
                        isActive={currentPage === i + 1}
                        className="cursor-pointer"
                      >
                        {i + 1}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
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
                  <Label className="text-[10px] uppercase text-muted-foreground font-bold tracking-widest">Business Information</Label>
                  <div className="bg-slate-50 p-3 rounded-xl space-y-2">
                    <p className="flex items-center gap-2 text-sm font-bold"><Store className="h-4 w-4 text-primary" /> {selectedVendor.business_name}</p>
                    <p className="flex items-center gap-2 text-sm"><User className="h-4 w-4 text-primary" /> {selectedVendor.full_name}</p>
                    <p className="flex items-center gap-2 text-sm"><Mail className="h-4 w-4 text-primary" /> {selectedVendor.email}</p>
                    <p className="flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-primary" /> {selectedVendor.phone}</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] uppercase text-muted-foreground font-bold tracking-widest">Platform Access Toggles</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button 
                      variant="outline" 
                      className={`h-16 flex flex-col gap-1 ${selectedVendor.is_verified ? 'border-green-500 bg-green-50' : ''}`}
                      onClick={() => handleTogglePermission(selectedVendor.id, 'is_verified', selectedVendor.is_verified)}
                    >
                      <CheckCircle className={`h-5 w-5 ${selectedVendor.is_verified ? 'text-green-500' : 'text-slate-300'}`} />
                      <span className="text-[10px] font-bold">VERIFIED</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      className={`h-16 flex flex-col gap-1 ${selectedVendor.can_setup_shop ? 'border-blue-500 bg-blue-50' : ''}`}
                      onClick={() => handleTogglePermission(selectedVendor.id, 'can_setup_shop', selectedVendor.can_setup_shop)}
                    >
                      <Store className={`h-5 w-5 ${selectedVendor.can_setup_shop ? 'text-blue-500' : 'text-slate-300'}`} />
                      <span className="text-[10px] font-bold">SHOP SETUP</span>
                    </Button>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase text-muted-foreground font-bold tracking-widest">Subscription Control</Label>
                  <div className="bg-primary/5 p-4 rounded-xl border border-primary/10 space-y-4">
                    <div className="flex justify-between items-center">
                      <Badge variant={selectedVendor.subscription_type === 'Premium' ? "default" : (selectedVendor.subscription_type === 'Free Trial' ? "secondary" : "outline")}>
                        {selectedVendor.subscription_type || 'NO ACTIVE PLAN'}
                      </Badge>
                      <div className="text-right">
                        <span className="text-xs font-bold text-primary block">{selectedVendor.subscription_days_left} Days Left</span>
                        {selectedVendor.subscription_end && (
                          <span className="text-[9px] text-muted-foreground">Expires: {new Date(selectedVendor.subscription_end).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-[9px] font-bold text-muted-foreground">START DATE</Label>
                        <p className="text-xs font-medium">
                          {selectedVendor.subscription_start ? new Date(selectedVendor.subscription_start).toLocaleDateString() : 'N/A'}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[9px] font-bold text-muted-foreground">ADJUST DAYS</Label>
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
                      <Label className="text-[9px] font-bold text-muted-foreground">SWITCH PLAN MANUALLY</Label>
                      <div className="grid grid-cols-3 gap-1">
                        <Button size="sm" variant={selectedVendor.subscription_type === 'Normal' ? 'default' : 'outline'} className="text-[9px] h-7" onClick={() => handleUpdatePlan(selectedVendor.id, 'Normal')}>Normal</Button>
                        <Button size="sm" variant={selectedVendor.subscription_type === 'Premium' ? 'default' : 'outline'} className="text-[9px] h-7" onClick={() => handleUpdatePlan(selectedVendor.id, 'Premium')}>Premium</Button>
                        <Button size="sm" variant={selectedVendor.subscription_type === 'Free Trial' ? 'default' : 'outline'} className="text-[9px] h-7" onClick={() => handleUpdatePlan(selectedVendor.id, 'Free Trial')}>Trial</Button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] uppercase text-muted-foreground font-bold tracking-widest">Location Info</Label>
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
            <Button className="font-bold" onClick={() => {toast.success("Vendor settings saved locally."); setIsDetailOpen(false);}}>Sync Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
