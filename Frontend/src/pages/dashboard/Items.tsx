import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Edit, Trash2, Package, Plus, Loader2, AlertTriangle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Product {
  id: number;
  name: string;
  inventory_category?: number;
  inventory_category_name?: string;
  category?: number;
  category_name?: string;
  price: string;
  quantity: number;
  reorder_level: number;
  is_active: boolean;
  is_master_visible: boolean;
  barcode?: string;
}

interface Category {
  id: number;
  name: string;
}

interface ShelfItem {
  product: number;
  shelf: number;
  shelf_name?: string;
}

interface ShelfInfo {
  id: number;
  name: string;
}

// ─── Items Page ───────────────────────────────────────────────────────────────

const ITEMS_PER_PAGE = 30;

export default function Items() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [shelfMap, setShelfMap] = useState<Record<number, string>>({});   // productId → shelf names
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Edit dialog state
  const [editOpen, setEditOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  // ── Fetch ────────────────────────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [prods, cats, shelfItems, shelves] = await Promise.all([
        apiCall('/products/vendor/?type=inventory', 'GET'),
        apiCall('/inventory/categories/', 'GET'),
        apiCall('/inventory/shelf-items/', 'GET'),
        apiCall('/inventory/shelves/', 'GET'),
      ]);

      setProducts(Array.isArray(prods) ? prods : []);
      setCategories(Array.isArray(cats) ? cats : []);

      // Build shelfId → shelfName lookup
      const shelfNameMap: Record<number, string> = {};
      if (Array.isArray(shelves)) {
        (shelves as ShelfInfo[]).forEach(s => { shelfNameMap[s.id] = s.name; });
      }

      // Build productId → comma-separated shelf names
      const productShelfMap: Record<number, string[]> = {};
      if (Array.isArray(shelfItems)) {
        (shelfItems as ShelfItem[]).forEach(si => {
          const shelfName = shelfNameMap[si.shelf] || `Shelf ${si.shelf}`;
          if (!productShelfMap[si.product]) productShelfMap[si.product] = [];
          if (!productShelfMap[si.product].includes(shelfName)) {
            productShelfMap[si.product].push(shelfName);
          }
        });
      }

      const finalMap: Record<number, string> = {};
      Object.entries(productShelfMap).forEach(([pid, names]) => {
        finalMap[Number(pid)] = names.join(', ');
      });
      setShelfMap(finalMap);
    } catch (err) {
      toast.error('Failed to load item list');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── DELETE ───────────────────────────────────────────────────────────────

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this item?')) return;
    try {
      await apiCall(`/marketplace/manage/products/${id}/`, 'DELETE');
      toast.success('Item deleted');
      fetchData();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to delete item');
    }
  };

  // ── Edit ─────────────────────────────────────────────────────────────────

  const openEdit = (p: Product) => {
    setEditProduct({ ...p });
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editProduct) return;
    setSaving(true);
    try {
      const catId = categories.find(c => c.name === editProduct.category_name)?.id ?? editProduct.category;
      const formData = new FormData();
      formData.append('name', editProduct.name);
      if (catId) {
        formData.append('category', String(catId));
      }
      formData.append('price', editProduct.price);
      formData.append('reorder_level', String(editProduct.reorder_level ?? 10));
      if (editProduct.inventory_category) {
        formData.append('inventory_category', String(editProduct.inventory_category));
      }
      formData.append('is_active', String(editProduct.is_active));
      formData.append('is_master_visible', String(editProduct.is_master_visible));
      await apiCall(`/products/${editProduct.id}/update/`, 'PUT', formData);
      toast.success('Item updated');
      setEditOpen(false);
      fetchData();
    } catch {
      toast.error('Failed to update item');
    } finally {
      setSaving(false);
    }
  };

  const handleViewLedger = async (productId: number) => {
    try {
      const token = sessionStorage.getItem('access_token');
      const response = await fetch(`/api/inventory/products/${productId}/ledger-pdf/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to generate ledger PDF');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
      setTimeout(() => window.URL.revokeObjectURL(url), 10000);
    } catch (err: unknown) {
      toast.error('Failed to generate ledger');
    }
  };

  const handleExportReport = async () => {
    try {
      const token = sessionStorage.getItem('access_token');
      const response = await fetch(`/api/inventory/report/inventory/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to generate inventory report');
      
      const blob = await response.blob();
      const pdfBlob = new Blob([blob], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(pdfBlob);
      
      const newTab = window.open(url, '_blank');
      if (!newTab) {
        toast.error('Pop-up blocked. Please allow pop-ups for this site.');
      }
      
      setTimeout(() => window.URL.revokeObjectURL(url), 10000);
    } catch (err: unknown) {
      toast.error('Failed to generate report');
    }
  };

  // ── Filter & Paginate ─────────────────────────────────────────────────────

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.category_name ?? '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Count stock-status items for the banner
  const outOfStockCount = products.filter(p => p.quantity === 0).length;
  const lowStockCount  = products.filter(p => p.quantity > 0 && p.quantity <= (p.reorder_level ?? 10)).length;

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-[1400px] mx-auto p-4 md:p-0">
      {/* PROFESSIONAL HEADER SECTION */}
        <div className="flex flex-col items-center gap-2">
          <h1 className="text-3xl font-light text-slate-800 tracking-tight">Item Inventory</h1>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={handleExportReport}
            className="h-7 px-4 text-[10px] font-black text-primary uppercase tracking-[0.2em] hover:bg-primary/5 rounded-full border border-primary/10 transition-all"
          >
            Export PDF Report
          </Button>
        </div>

      {/* STOCK ALERT BANNERS */}
      {outOfStockCount > 0 && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-800 shadow-sm">
          <XCircle className="h-4 w-4 text-red-500 shrink-0" />
          <p className="text-[11px] font-semibold uppercase tracking-wide">
            {outOfStockCount} item{outOfStockCount > 1 ? 's are' : ' is'} out of stock — immediate restock needed!
          </p>
        </div>
      )}
      {lowStockCount > 0 && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 shadow-sm">
          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
          <p className="text-[11px] font-semibold uppercase tracking-wide">
            {lowStockCount} item{lowStockCount > 1 ? 's are' : ' is'} at or below reorder level — restock soon!
          </p>
        </div>
      )}

      <div className="w-full space-y-4">
        <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
          <CardContent className="p-0">
            
            {/* UNIQUE HORIZONTAL TOOLBAR */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 px-4 md:px-8 py-6 md:py-8 border-b border-slate-100 bg-white">
              <div className="flex flex-col gap-2 w-full lg:w-auto">
                <Button 
                  onClick={() => navigate('/dashboard/items/new')}
                  className="h-11 px-6 bg-primary hover:bg-primary/90 text-white rounded-lg shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto"
                >
                  <Plus className="h-4 w-4" />
                  <span className="text-[11px] font-black uppercase tracking-widest">Add New Item</span>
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
                  Visualizing <span className="text-slate-900 font-semibold">{filtered.length}</span> inventory records
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative group w-full max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Filter items by name, category, or code..." 
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                />
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-red-500" />
                  <span className="text-[9px] font-bold text-red-500 uppercase tracking-widest">Out of stock</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                  <span className="text-[9px] font-bold text-amber-500 uppercase tracking-widest">Low stock</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Live Inventory</span>
                </div>
              </div>
            </div>
            
            <div className="w-full overflow-x-auto">
              <Table className="border-none min-w-[1000px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-b border-slate-200 hover:bg-transparent">
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 w-[50px] text-center border-r border-slate-100 uppercase">#</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Item Name</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Code</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Rate</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-center uppercase">Qty</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-center uppercase">Reorder Lvl</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Category</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Shelf</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-center uppercase">History</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 text-center uppercase">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <Package className="h-10 w-10 text-slate-100" />
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest italic">No items found</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginated.map((product, index) => {
                      const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                      const shelfLabel = shelfMap[product.id] || 'None';
                      const reorderLevel = product.reorder_level ?? 10;
                      const isOutOfStock = product.quantity === 0;
                      const isLowStock  = !isOutOfStock && product.quantity <= reorderLevel;

                      return (
                        <TableRow
                          key={product.id}
                          className={`border-b border-slate-100 transition-colors ${
                            isOutOfStock
                              ? 'bg-red-50/50 hover:bg-red-50/80'
                              : isLowStock
                              ? 'bg-amber-50/40 hover:bg-amber-50/70'
                              : index % 2 === 0 ? 'bg-white hover:bg-slate-50/50' : 'bg-slate-50/20 hover:bg-slate-50/50'
                          }`}
                        >
                          <TableCell className="px-3 py-3 text-slate-400 text-xs text-center border-r border-slate-100 font-normal">{rowNum}</TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-700 text-xs border-r border-slate-100 truncate max-w-[200px]">
                            {product.name}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-600 text-xs border-r border-slate-100">
                            {product.barcode || '—'}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-black text-xs border-r border-slate-100 text-left">
                            ₦{parseFloat(product.price).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
                          </TableCell>

                          {/* QTY CELL — three-tier status */}
                          <TableCell className="px-3 py-3 border-r border-slate-100 text-center">
                            {isOutOfStock ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 border border-red-300 text-red-700 font-bold text-[11px]">
                                <XCircle className="h-3 w-3 shrink-0" />
                                0
                              </span>
                            ) : isLowStock ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-700 font-bold text-[11px]">
                                <AlertTriangle className="h-3 w-3 shrink-0" />
                                {product.quantity}
                              </span>
                            ) : (
                              <span className="font-normal text-black text-xs">{product.quantity}</span>
                            )}
                          </TableCell>

                          {/* REORDER LEVEL CELL */}
                          <TableCell className="px-3 py-3 font-normal text-slate-500 text-xs border-r border-slate-100 text-center">
                            {reorderLevel}
                          </TableCell>

                          <TableCell className="px-3 py-3 font-normal text-slate-600 text-xs border-r border-slate-100">
                            {product.inventory_category_name || 'General'}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-600 text-xs border-r border-slate-100">
                            {shelfLabel}
                          </TableCell>
                          <TableCell className="px-2 py-3 border-r border-slate-100 text-center">
                            <div className="flex flex-col gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleViewLedger(product.id)}
                                className="h-6 px-2 text-[9px] font-semibold uppercase tracking-wide bg-slate-50 text-slate-600 border-slate-200 hover:bg-primary/5 hover:text-primary transition-all rounded-sm"
                              >
                                Ledger
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-6 px-2 text-[9px] font-semibold uppercase tracking-wide bg-slate-50 text-slate-600 border-slate-200 hover:bg-primary/5 hover:text-primary transition-all rounded-sm"
                              >
                                Batch
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell className="px-2 py-3 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => openEdit(product)}
                                className="text-amber-500 hover:text-amber-600 transition-colors p-1.5 hover:bg-amber-50 rounded-full"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(product.id)}
                                className="text-red-500 hover:text-red-600 transition-colors p-1.5 hover:bg-red-50 rounded-full"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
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

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-primary">Edit Item</DialogTitle>
          </DialogHeader>

          {editProduct && (
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label className="text-[11px] font-semibold uppercase text-muted-foreground tracking-wider">
                  Item Name
                </Label>
                <Input
                  value={editProduct.name}
                  onChange={e => setEditProduct(p => p ? { ...p, name: e.target.value } : p)}
                  className="h-9 text-sm bg-slate-50"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] font-semibold uppercase text-muted-foreground tracking-wider">
                  Price (₦)
                </Label>
                <Input
                  type="number"
                  value={editProduct.price}
                  onChange={e => setEditProduct(p => p ? { ...p, price: e.target.value } : p)}
                  className="h-9 text-sm bg-slate-50"
                />
              </div>

              {/* REORDER LEVEL INPUT */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-semibold uppercase text-muted-foreground tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="h-3 w-3 text-amber-500" />
                  Reorder Level
                </Label>
                <Input
                  type="number"
                  min={0}
                  value={editProduct.reorder_level ?? 10}
                  onChange={e => setEditProduct(p => p ? { ...p, reorder_level: Number(e.target.value) } : p)}
                  className="h-9 text-sm bg-slate-50"
                  placeholder="Default: 10"
                />
                <p className="text-[10px] text-slate-400">
                  A warning will show when stock reaches this quantity.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] font-semibold uppercase text-muted-foreground tracking-wider">
                  Category
                </Label>
                <select
                  className="w-full h-9 px-3 rounded-md border border-slate-200 bg-slate-50 text-sm focus:ring-1 focus:ring-primary/20"
                  value={editProduct.inventory_category || ''}
                  onChange={e => setEditProduct(p => p ? { ...p, inventory_category: Number(e.target.value) || undefined } : p)}
                >
                  <option value="">Select Category</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="ghost" size="sm" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSaveEdit}
              disabled={saving}
              className="bg-primary hover:bg-primary/90 text-white font-semibold"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
