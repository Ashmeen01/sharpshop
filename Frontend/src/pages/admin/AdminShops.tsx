import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Search, Eye, ExternalLink, Pencil, Trash2, MoreHorizontal, Power, PowerOff, Store, Phone, Mail, MapPin } from 'lucide-react';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

interface Shop {
  id: number;
  shop_name: string;
  slug: string;
  logo: string | null;
  vendor_name: string;
  vendor_email: string;
  is_verified: boolean;
  is_active: boolean;
  is_premium: boolean;
  products_count: number;
  phone: string;
  email: string;
  address: string;
  description: string;
}

export default function AdminShops() {
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedShop, setSelectedShop] = useState<Shop | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const itemsPerPage = 10;

  const [editForm, setEditForm] = useState({
    shop_name: '',
    phone: '',
    email: '',
    address: '',
    description: '',
    is_active: true
  });

  const fetchShops = async () => {
    setLoading(true);
    try {
      const data = await apiCall('/vendors/admin/shops/', 'GET');
      setShops(data);
    } catch (error) {
      toast.error('Failed to fetch shops');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShops();
  }, []);

  const handleToggleStatus = async (shop: Shop) => {
    try {
      await apiCall(`/vendors/admin/shops/${shop.id}/`, 'PATCH', { is_active: !shop.is_active });
      toast.success(`Shop ${shop.is_active ? 'deactivated' : 'activated'} successfully`);
      fetchShops();
    } catch (error) {
      toast.error('Failed to update shop status');
    }
  };

  const handleEditClick = (shop: Shop) => {
    setSelectedShop(shop);
    setEditForm({
      shop_name: shop.shop_name,
      phone: shop.phone || '',
      email: shop.email || '',
      address: shop.address || '',
      description: shop.description || '',
      is_active: shop.is_active
    });
    setIsEditOpen(true);
  };

  const handleUpdateShop = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiCall(`/vendors/admin/shops/${selectedShop.id}/`, 'PATCH', editForm);
      toast.success('Shop updated successfully');
      setIsEditOpen(false);
      fetchShops();
    } catch (error) {
      toast.error('Failed to update shop');
    }
  };

  const filteredShops = shops.filter(shop =>
    shop.shop_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    shop.vendor_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredShops.length / itemsPerPage);
  const paginatedShops = filteredShops.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6">
      <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-border/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
          <div>
            <CardTitle className="text-lg font-medium text-primary tracking-tight">Platform Shops</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">All registered vendor shops.</p>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Top Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 border-b border-slate-100">
            <div className="relative max-w-xs flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search shops..." className="pl-9 h-10 bg-slate-50 border-slate-100 rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20 text-xs w-full" />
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
              Shop Report
            </Button>
          </div>

          {/* Table */}
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[1000px] text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-white">
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-10">#</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[30%]">Shop Information</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[22%]">Vendor & Subscription</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[9%]">Products</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[11%]">Status</th>
                  <th className="text-left px-3 py-3 text-[11px] font-semibold text-slate-600 border-r border-border/30 w-[10%]">Plan</th>
                  <th className="text-center px-3 py-3 text-[11px] font-semibold text-slate-600 w-[12%]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="text-center py-16">
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
                      <span className="text-xs text-muted-foreground font-medium">Loading shops...</span>
                    </div>
                  </td></tr>
                ) : paginatedShops.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-16">
                    <span className="text-sm text-muted-foreground italic">No shops found.</span>
                  </td></tr>
                ) : (
                  paginatedShops.map((shop, index) => {
                    const rowNum = (currentPage - 1) * itemsPerPage + index + 1;
                    return (
                      <tr key={shop.id} className={`border-b border-border/30 hover:bg-slate-50/60 transition-colors ${!shop.is_active ? 'opacity-60' : ''}`}>
                        <td className="px-3 py-2.5 text-xs text-slate-500 font-medium border-r border-border/20">{rowNum}</td>
                        <td className="px-3 py-2.5 border-r border-border/20 overflow-hidden">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-muted overflow-hidden shrink-0 border border-border">
                              {shop.logo ? (
                                <img src={shop.logo} alt={shop.shop_name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[10px] font-medium text-muted-foreground">{shop.shop_name?.charAt(0)}</div>
                              )}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-medium text-primary truncate">{shop.shop_name}</span>
                              <span className="text-[10px] text-muted-foreground truncate">/{shop.slug}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 border-r border-border/20 overflow-hidden">
                          <div className="flex flex-col text-xs gap-0.5">
                            <div className="flex items-center gap-1 min-w-0">
                              <span className="font-medium text-slate-700 truncate">{shop.vendor_name}</span>
                              {shop.is_verified && (
                                <div className="bg-blue-500 rounded-full p-0.5 shrink-0" title="Verified">
                                  <svg className="w-2 h-2 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                                </div>
                              )}
                            </div>
                            <span className="text-[10px] text-muted-foreground truncate">{shop.vendor_email}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 border-r border-border/20 text-center"><Badge variant="secondary" className="text-[9px]">{shop.products_count}</Badge></td>
                        <td className="px-3 py-2.5 border-r border-border/20 text-center">
                          <Badge variant={shop.is_active ? 'outline' : 'destructive'} className={`text-[9px] ${shop.is_active ? 'border-green-500 text-green-500 bg-green-50' : ''}`}>
                            {shop.is_active ? 'Live' : 'Deactivated'}
                          </Badge>
                        </td>
                        <td className="px-3 py-2.5 border-r border-border/20 text-center">
                          <Badge variant={shop.is_premium ? "default" : "outline"} className="text-[9px]">{shop.is_premium ? 'Premium' : 'Standard'}</Badge>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-3.5 w-3.5" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild><Link to={`/shop/${shop.slug}`} target="_blank" className="cursor-pointer"><ExternalLink className="h-4 w-4 mr-2" /> Visit Shop</Link></DropdownMenuItem>
                              <DropdownMenuItem className="cursor-pointer" onClick={() => {setSelectedShop(shop); setIsDetailOpen(true);}}><Eye className="h-4 w-4 mr-2" /> View Details</DropdownMenuItem>
                              <DropdownMenuItem className="cursor-pointer" onClick={() => handleEditClick(shop)}><Pencil className="h-4 w-4 mr-2" /> Edit Shop</DropdownMenuItem>
                              <DropdownMenuItem className={`cursor-pointer ${shop.is_active ? 'text-destructive' : 'text-green-600'}`} onClick={() => handleToggleStatus(shop)}>
                                {shop.is_active ? <PowerOff className="h-4 w-4 mr-2" /> : <Power className="h-4 w-4 mr-2" />}
                                {shop.is_active ? 'Deactivate' : 'Activate'}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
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
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Showing {paginatedShops.length} of {filteredShops.length} shops</p>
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

      {/* Shop Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Store className="h-5 w-5 text-primary" /> Shop Overview: {selectedShop?.shop_name}
            </DialogTitle>
          </DialogHeader>
          {selectedShop && (
            <div className="space-y-6 py-4">
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 rounded-2xl bg-muted overflow-hidden border-2 border-primary/10 shrink-0 shadow-sm">
                  {selectedShop.logo ? (
                    <img src={selectedShop.logo} alt={selectedShop.shop_name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-3xl font-medium text-muted-foreground bg-slate-100">
                      {selectedShop.shop_name?.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-medium text-primary">{selectedShop.shop_name}</h3>
                  <p className="text-sm text-muted-foreground flex items-center gap-1"><ExternalLink className="h-3 w-3" /> sharp-shop.com/shop/{selectedShop.slug}</p>
                  <div className="flex gap-2 pt-1">
                    <Badge variant={selectedShop.is_active ? 'outline' : 'destructive'} className={selectedShop.is_active ? 'border-green-500 text-green-500' : ''}>
                      {selectedShop.is_active ? 'LIVE' : 'DEACTIVATED'}
                    </Badge>
                    <Badge variant={selectedShop.is_premium ? 'default' : 'secondary'}>
                      {selectedShop.is_premium ? 'PREMIUM' : 'NORMAL'}
                    </Badge>
                    {selectedShop.is_verified && (
                      <Badge variant="outline" className="border-blue-500 text-blue-500 bg-blue-50">
                        VERIFIED
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-medium text-muted-foreground tracking-widest">Contact Info</Label>
                  <div className="bg-slate-50 p-3 rounded-xl space-y-2 text-sm">
                    <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-primary" /> {selectedShop.phone || 'N/A'}</p>
                    <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-primary" /> {selectedShop.email || 'N/A'}</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-medium text-muted-foreground tracking-widest">Location</Label>
                  <div className="bg-slate-50 p-3 rounded-xl space-y-2 text-sm">
                    <p className="flex items-start gap-2"><MapPin className="h-3.5 w-3.5 text-primary mt-0.5" /> {selectedShop.address || 'N/A'}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-[10px] uppercase font-medium text-muted-foreground tracking-widest">Description</Label>
                <div className="bg-slate-50 p-4 rounded-xl text-sm italic text-muted-foreground">
                  {selectedShop.description || 'No description provided for this shop.'}
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-border">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-medium text-muted-foreground tracking-widest">Products</span>
                  <span className="text-lg font-medium text-primary">{selectedShop.products_count} Total</span>
                </div>
                <Button variant="outline" asChild>
                  <Link to={`/shop/${selectedShop.slug}`} target="_blank">View Public Store</Link>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Shop Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Store Details</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateShop} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="shop_name">Store Name</Label>
              <Input 
                id="shop_name" 
                value={editForm.shop_name} 
                onChange={e => setEditForm({...editForm, shop_name: e.target.value})}
                required 
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input 
                  id="phone" 
                  value={editForm.phone} 
                  onChange={e => setEditForm({...editForm, phone: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input 
                  id="email" 
                  type="email" 
                  value={editForm.email} 
                  onChange={e => setEditForm({...editForm, email: e.target.value})}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input 
                id="address" 
                value={editForm.address} 
                onChange={e => setEditForm({...editForm, address: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea 
                id="description" 
                rows={3}
                value={editForm.description} 
                onChange={e => setEditForm({...editForm, description: e.target.value})}
              />
            </div>
            <div className="flex items-center gap-2 pt-2">
              <input 
                type="checkbox" 
                id="is_active_check" 
                checked={editForm.is_active}
                onChange={e => setEditForm({...editForm, is_active: e.target.checked})}
              />
              <Label htmlFor="is_active_check">Store is active and visible to public</Label>
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
