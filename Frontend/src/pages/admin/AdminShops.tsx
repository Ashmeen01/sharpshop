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
      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)} 
            className="pl-9" 
            placeholder="Search shops..." 
          />
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex justify-center mb-6">
            <span className="text-xs font-bold tracking-widest text-primary uppercase border-b-2 border-primary pb-1">
              Store Directory
            </span>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Shop Information</TableHead>
                  <TableHead>Vendor & Subscription</TableHead>
                  <TableHead>Products</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10">Loading shops...</TableCell>
                  </TableRow>
                ) : paginatedShops.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10">No shops found.</TableCell>
                  </TableRow>
                ) : (
                  paginatedShops.map((shop) => (
                    <TableRow key={shop.id} className={`group ${!shop.is_active ? 'opacity-60' : ''}`}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-muted overflow-hidden shrink-0 border border-border">
                            {shop.logo ? (
                              <img src={shop.logo} alt={shop.shop_name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs font-bold text-muted-foreground">
                                {shop.shop_name?.charAt(0)}
                              </div>
                            )}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-primary">{shop.shop_name}</span>
                            <span className="text-xs text-muted-foreground">/{shop.slug}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col text-xs gap-1">
                          <div className="flex items-center gap-1">
                            <span className="font-medium">{shop.vendor_name}</span>
                            {shop.is_verified && (
                              <div className="bg-blue-500 rounded-full p-0.5" title="Verified Vendor">
                                <svg className="w-2 h-2 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                                </svg>
                              </div>
                            )}
                          </div>
                          <span className="text-muted-foreground">{shop.vendor_email}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-bold">
                          {shop.products_count}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={shop.is_active ? 'outline' : 'destructive'} className={`text-[10px] ${shop.is_active ? 'border-green-500 text-green-500 bg-green-50' : ''}`}>
                          {shop.is_active ? 'Live' : 'Deactivated'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={shop.is_premium ? "default" : "outline"} className="text-[10px] w-fit">
                          {shop.is_premium ? 'Premium' : 'Standard'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link to={`/shop/${shop.slug}`} target="_blank" className="cursor-pointer">
                                <ExternalLink className="h-4 w-4 mr-2" /> Visit Shop
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => {setSelectedShop(shop); setIsDetailOpen(true);}}>
                              <Eye className="h-4 w-4 mr-2" /> View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer" onClick={() => handleEditClick(shop)}>
                              <Pencil className="h-4 w-4 mr-2" /> Edit Shop
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              className={`cursor-pointer ${shop.is_active ? 'text-destructive' : 'text-green-600'}`}
                              onClick={() => handleToggleStatus(shop)}
                            >
                              {shop.is_active ? <PowerOff className="h-4 w-4 mr-2" /> : <Power className="h-4 w-4 mr-2" />}
                              {shop.is_active ? 'Deactivate Shop' : 'Activate Shop'}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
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
                    <div className="w-full h-full flex items-center justify-center text-3xl font-black text-muted-foreground bg-slate-100">
                      {selectedShop.shop_name?.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-black text-primary">{selectedShop.shop_name}</h3>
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
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Contact Info</Label>
                  <div className="bg-slate-50 p-3 rounded-xl space-y-2 text-sm">
                    <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-primary" /> {selectedShop.phone || 'N/A'}</p>
                    <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-primary" /> {selectedShop.email || 'N/A'}</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Location</Label>
                  <div className="bg-slate-50 p-3 rounded-xl space-y-2 text-sm">
                    <p className="flex items-start gap-2"><MapPin className="h-3.5 w-3.5 text-primary mt-0.5" /> {selectedShop.address || 'N/A'}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Description</Label>
                <div className="bg-slate-50 p-4 rounded-xl text-sm italic text-muted-foreground">
                  {selectedShop.description || 'No description provided for this shop.'}
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-border">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Products</span>
                  <span className="text-lg font-black text-primary">{selectedShop.products_count} Total</span>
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
