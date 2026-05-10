import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, History, Trash2, Edit2, Search, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiCall } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Product {
  id: number;
  name: string;
  barcode?: string;
  quantity: number | string;
  price: number | string;
}

interface ShelfItem {
  id: number;
  product: number;
  product_name: string;
  product_code: string;
  quantity: string;
  price: string;
}

interface AdjustmentHistory {
  id: number;
  previous_quantity: string;
  new_quantity: string;
  adjusted_by_name: string;
  note: string;
  created_at: string;
}

interface ApiError {
  product?: string[];
  error?: string;
  [key: string]: string | string[] | undefined;
}

export default function ShelfDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [shelfName, setShelfName] = useState('');
  const [items, setItems] = useState<ShelfItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Item State
  const [entries, setEntries] = useState<string[]>(['']);
  const [isAddingItem, setIsAddingItem] = useState(false);

  // Adjustment Modal State
  const [isAdjModalOpen, setIsAdjModalOpen] = useState(false);
  const [currentAdjItem, setCurrentAdjItem] = useState<ShelfItem | null>(null);
  const [adjQuantity, setAdjQuantity] = useState('');
  const [adjNote, setAdjNote] = useState('');
  const [isAdjusting, setIsAdjusting] = useState(false);

  // History Modal State
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyData, setHistoryData] = useState<AdjustmentHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    fetchShelfData();
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchShelfData = async () => {
    try {
      setLoading(true);
      const shelf = await apiCall(`/inventory/shelves/${id}/`);
      setShelfName(shelf.name);
      
      const shelfItems = await apiCall(`/inventory/shelf-items/?shelf=${id}`);
      setItems(shelfItems);
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to load shelf data', variant: 'destructive' });
      navigate('/dashboard/shelves');
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      // Fetch vendor products for inventory selection
      const prods = await apiCall('/products/vendor/');
      setProducts(Array.isArray(prods) ? prods : prods.results || []);
    } catch (err) {
      // ignore or log
    }
  };

  const updateEntry = (index: number, value: string) => {
    const newEntries = [...entries];
    newEntries[index] = value;
    setEntries(newEntries);
  };

  const handleAddEntryField = () => {
    setEntries([...entries, '']);
  };

  const removeEntryField = (index: number) => {
    if (entries.length > 1) {
      const newEntries = [...entries];
      newEntries.splice(index, 1);
      setEntries(newEntries);
    }
  };

  const handleAddItems = async () => {
    const validEntries = entries.filter(e => e !== '');
    if (validEntries.length === 0) {
      toast({ title: 'Validation Error', description: 'Please select at least one product', variant: 'destructive' });
      return;
    }
    
    setIsAddingItem(true);
    try {
      const promises = validEntries.map(entryValue => {
        // Try to find product ID from the entryValue
        // The value in datalist will be "NAME -- BARCODE -- QTY -- PRICE"
        // But we might have just typed a barcode or name.
        // We need to find the product that matches this value exactly, 
        // or matches the barcode, or matches the name.
        
        let targetProduct = products.find(p => {
          const displayString = `${p.name} -- ${p.barcode || 'None'} -- ${p.quantity} -- ${p.price}`;
          return displayString === entryValue;
        });

        if (!targetProduct) {
          // Try searching by barcode or id directly
          targetProduct = products.find(p => p.barcode === entryValue || p.id.toString() === entryValue);
        }

        if (!targetProduct) {
          throw new Error(`Product not found: ${entryValue}`);
        }

        return apiCall('/inventory/shelf-items/', 'POST', { shelf: id, product: targetProduct.id });
      });

      await Promise.all(promises);
      toast({ title: 'Success', description: 'Items added to shelf' });
      setEntries(['']);
      fetchShelfData();
    } catch (err: unknown) {
      const error = err as Error | ApiError;
      const errorMsg = (error as ApiError).product ? (error as ApiError).product![0] : error.message || 'Failed to add one or more items';
      toast({ title: 'Error', description: errorMsg, variant: 'destructive' });
    } finally {
      setIsAddingItem(false);
    }
  };

  const handleRemoveItem = async (itemId: number) => {
    if (!window.confirm("Are you sure you want to remove this item from the shelf?")) return;
    try {
      await apiCall(`/inventory/shelf-items/${itemId}/`, 'DELETE');
      toast({ title: 'Success', description: 'Item removed' });
      fetchShelfData();
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to remove item', variant: 'destructive' });
    }
  };

  const openAdjustModal = (item: ShelfItem) => {
    setCurrentAdjItem(item);
    setAdjQuantity(item.quantity);
    setAdjNote('');
    setIsAdjModalOpen(true);
  };

  const submitAdjustment = async () => {
    if (!currentAdjItem) return;
    if (!adjQuantity || parseFloat(adjQuantity) < 0) {
      toast({ title: 'Validation', description: 'Quantity must be zero or greater', variant: 'destructive' });
      return;
    }

    setIsAdjusting(true);
    try {
      await apiCall(`/inventory/shelf-items/${currentAdjItem.id}/adjust/`, 'POST', {
        quantity: adjQuantity,
        note: adjNote
      });
      toast({ title: 'Success', description: 'Quantity adjusted successfully' });
      setIsAdjModalOpen(false);
      fetchShelfData();
    } catch (err: unknown) {
      const error = err as ApiError;
      toast({ title: 'Error', description: error.error || 'Failed to adjust quantity', variant: 'destructive' });
    } finally {
      setIsAdjusting(false);
    }
  };

  const viewHistory = async (item: ShelfItem) => {
    setIsHistoryModalOpen(true);
    setLoadingHistory(true);
    setHistoryData([]);
    try {
      const data = await apiCall(`/inventory/shelf-items/${item.id}/history/`);
      setHistoryData(data);
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to load history', variant: 'destructive' });
    } finally {
      setLoadingHistory(false);
    }
  };

  const ITEMS_PER_PAGE = 20;
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(items.length / ITEMS_PER_PAGE));
  const paginated = items.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => navigate('/dashboard/shelves')} className="h-10 w-10 border-slate-200 text-slate-500 hover:bg-slate-50">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-medium tracking-tight text-primary uppercase">Shelf: {shelfName}</h1>
          <p className="text-muted-foreground mt-1 text-xs font-medium uppercase tracking-wider">Manage items and inventory on this shelf.</p>
        </div>
      </div>

      {/* Entry Form */}
      <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-border/50 py-3">
          <CardTitle className="text-[11px] font-bold text-primary uppercase tracking-widest flex items-center gap-2">
            <Plus className="h-3.5 w-3.5" /> Entry Form
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="w-full space-y-6">
            {entries.map((entryValue, index) => (
              <div key={index} className="flex flex-col md:flex-row gap-4 items-center justify-between border-b border-slate-100 pb-4 last:border-0 last:pb-0">
                <div className="w-full md:w-auto">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Item Search (Name / Barcode)</label>
                </div>
                
                <div className="flex-1 flex items-center gap-3 w-full md:justify-end">
                  <div className="relative w-full md:max-w-3xl">
                    <Input
                      list="product-list"
                      value={entryValue}
                      onChange={(e) => updateEntry(index, e.target.value)}
                      placeholder="Search by name or scan barcode..."
                      className="w-full bg-slate-50/50 border-slate-100 h-11 text-sm rounded-sm focus-visible:ring-1 focus-visible:ring-primary/20 shadow-sm"
                    />
                    <datalist id="product-list">
                      {products.map(p => (
                        <option 
                          key={p.id} 
                          value={`${p.name} -- ${p.barcode || 'None'} -- ${p.quantity} -- ${p.price}`}
                        />
                      ))}
                    </datalist>
                  </div>
                  
                  {entries.length > 1 && (
                    <Button variant="ghost" size="icon" onClick={() => removeEntryField(index)} className="text-red-400 hover:bg-red-50 hover:text-red-600 h-11 w-11 shrink-0">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
            
            <div className="flex gap-3 pt-2 justify-end">
              <Button onClick={handleAddItems} disabled={isAddingItem || entries.filter(e => e !== '').length === 0} className="h-11 px-8 text-[11px] font-bold uppercase tracking-widest rounded-sm bg-primary hover:bg-primary/90 text-white transition-all shadow-md active:scale-[0.98]">
                {isAddingItem ? 'Saving...' : 'Save Items'}
              </Button>
              <Button variant="outline" onClick={handleAddEntryField} className="h-11 px-6 text-[11px] font-bold uppercase tracking-widest rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50">
                Add field
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Item List */}
      <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-border/50 py-3">
          <CardTitle className="text-[11px] font-bold text-primary uppercase tracking-widest">Shelf Item List</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {/* Top Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 border-b border-slate-100">
            <div className="hidden sm:block text-[10px] text-slate-400 font-medium uppercase tracking-wider">
              {items.length} items in this shelf
            </div>
            <div className="flex items-center gap-1 print:hidden ml-auto">
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>First</Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const page = i + 1;
                return (<Button key={page} variant={currentPage === page ? 'default' : 'outline'} size="sm" className={`h-9 w-9 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`} onClick={() => setCurrentPage(page)}>{page}</Button>);
              })}
              <Button variant="outline" size="sm" className="h-9 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>Last</Button>
            </div>
          </div>

          <div className="flex justify-center py-6 border-b border-border/30">
            <Button variant="link" className="text-primary font-medium uppercase tracking-widest text-[10px] underline decoration-2 underline-offset-8">
              Shelf Inventory Report
            </Button>
          </div>

          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/50 border-b border-border/60">
                <TableHead className="font-semibold text-slate-600 uppercase text-[10px] px-4 py-4 border-r border-border/30 w-16 text-center">SN</TableHead>
                <TableHead className="font-semibold text-slate-600 uppercase text-[10px] px-4 py-4 border-r border-border/30">Item Name</TableHead>
                <TableHead className="font-semibold text-slate-600 uppercase text-[10px] px-4 py-4 border-r border-border/30">Item Code</TableHead>
                <TableHead className="font-semibold text-slate-600 uppercase text-[10px] px-4 py-4 border-r border-border/30 text-center">QTY</TableHead>
                <TableHead className="font-semibold text-slate-600 uppercase text-[10px] px-4 py-4 border-r border-border/30 text-right">Price</TableHead>
                <TableHead className="font-semibold text-slate-600 uppercase text-[10px] px-4 py-4 border-r border-border/30 text-center">Adjustment</TableHead>
                <TableHead className="font-semibold text-slate-600 uppercase text-[10px] px-4 py-4 border-r border-border/30 text-center">History</TableHead>
                <TableHead className="text-center font-semibold text-slate-600 uppercase text-[10px] px-4 py-4">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-16 text-center">
                    <div className="flex justify-center">
                      <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
                    </div>
                  </TableCell>
                </TableRow>
              ) : paginated.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Search className="h-10 w-10 text-muted-foreground/25" />
                      <span className="text-sm text-muted-foreground italic">No items found on this shelf.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginated.map((item, idx) => {
                  const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1;
                  return (
                    <TableRow key={item.id} className="hover:bg-slate-50/50 transition-colors border-b border-border/30">
                      <TableCell className="px-4 py-3 text-center border-r border-border/20 text-[10px] text-slate-400 font-medium">{rowNum}</TableCell>
                      <TableCell className="px-4 py-3 font-bold text-primary uppercase text-xs border-r border-border/20">{item.product_name}</TableCell>
                      <TableCell className="px-4 py-3 text-slate-500 font-mono text-[10px] border-r border-border/20 uppercase tracking-tighter">{item.product_code}</TableCell>
                      <TableCell className="px-4 py-3 text-center border-r border-border/20">
                        <span className="font-black text-slate-900 text-xs">{parseFloat(item.quantity).toFixed(2)}</span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-right border-r border-border/20 font-bold text-xs text-slate-800">₦{parseFloat(item.price).toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                      <TableCell className="px-4 py-3 text-center border-r border-border/20">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => openAdjustModal(item)} 
                          className="h-8 px-3 text-[10px] font-bold uppercase tracking-wider text-amber-600 border-amber-100 bg-amber-50/50 hover:bg-amber-100 transition-all"
                        >
                          <Edit2 className="mr-1.5 h-3 w-3" /> Adjustment
                        </Button>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-center border-r border-border/20">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => navigate(`/dashboard/shelves/items/${item.id}/history`)} 
                          className="h-8 px-3 text-[10px] font-bold uppercase tracking-wider text-blue-600 border-blue-100 bg-blue-50/50 hover:bg-blue-100 transition-all"
                        >
                          <History className="mr-1.5 h-3 w-3" /> History
                        </Button>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-center">
                        <Button variant="ghost" size="icon" onClick={() => handleRemoveItem(item.id)} className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50" title="Remove from Shelf">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {/* Bottom Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-4 border-t border-slate-100 bg-white">
            <div className="hidden sm:block text-[10px] text-slate-400 font-medium uppercase tracking-wider">
              Showing {paginated.length} of {items.length} records
            </div>
            <div className="flex items-center gap-1 print:hidden ml-auto">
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

      {/* Adjust Quantity Modal */}
      <Dialog open={isAdjModalOpen} onOpenChange={setIsAdjModalOpen}>
        <DialogContent className="max-w-md p-6">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-lg font-medium">Stock Adjustment Form</DialogTitle>
            <DialogDescription className="text-sm">
              Adjusting stock for <strong className="text-primary">{currentAdjItem?.product_name}</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500 uppercase">New Quantity</label>
              <Input 
                type="number" 
                step="0.01" 
                min="0"
                value={adjQuantity} 
                onChange={(e) => setAdjQuantity(e.target.value)} 
                className="h-9 text-sm px-3"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500 uppercase">Description / Note</label>
              <Input 
                placeholder="Reason for adjustment" 
                value={adjNote} 
                onChange={(e) => setAdjNote(e.target.value)} 
                className="h-9 text-sm px-3"
              />
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsAdjModalOpen(false)} className="h-9 text-sm px-4">Cancel</Button>
            <Button onClick={submitAdjustment} disabled={isAdjusting} className="h-9 text-sm px-4">
              {isAdjusting ? 'Saving...' : 'Save Adjustment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
