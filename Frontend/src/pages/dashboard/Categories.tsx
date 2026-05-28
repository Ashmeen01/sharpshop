import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Layers, Edit, Trash2, X, LayoutGrid, ShieldOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';

interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
}

interface CategoryRow {
  id: string;
  name: string;
  description: string;
}

const ITEMS_PER_PAGE = 20;

export default function Categories() {
  const { user } = useAuth();
  const navigate = useNavigate();
  // Fixed: use is_staff or lowercase 'admin' role (consistent with the rest of the app)
  const isStaff = !!(user?.is_staff || user?.role === 'admin');
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Bulk creation state
  const [rows, setRows] = useState<CategoryRow[]>([
    { id: crypto.randomUUID(), name: '', description: '' }
  ]);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const data = await apiCall('/products/categories/', 'GET');
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  // Guard: redirect non-admin vendors away from this page
  useEffect(() => {
    if (user && !isStaff) {
      navigate('/dashboard/products', { replace: true });
    }
  }, [user, isStaff, navigate]);

  useEffect(() => {
    if (isStaff) fetchCategories();
  }, [isStaff]);

  const addRow = () => {
    setRows([...rows, { id: crypto.randomUUID(), name: '', description: '' }]);
  };

  const removeRow = (id: string) => {
    if (rows.length > 1) {
      setRows(rows.filter(row => row.id !== id));
    }
  };

  const updateRow = (id: string, field: keyof CategoryRow, value: string) => {
    setRows(rows.map(row => row.id === id ? { ...row, [field]: value } : row));
  };

  const handleSubmitBulk = async () => {
    const validRows = rows.filter(r => r.name.trim());
    if (validRows.length === 0) {
      toast.error('Please add at least one category name');
      return;
    }

    setSubmitting(true);
    try {
      await apiCall('/products/categories/bulk_create/', 'POST', {
        categories: validRows.map(r => ({
          name: r.name,
          description: r.description
        }))
      });
      toast.success(`${validRows.length} categories created successfully`);
      setIsAddOpen(false);
      setRows([{ id: crypto.randomUUID(), name: '', description: '' }]);
      fetchCategories();
    } catch (err) {
      toast.error('Failed to create categories');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      await apiCall(`/products/categories/${id}/`, 'DELETE');
      toast.success('Category deleted');
      fetchCategories();
    } catch {
      toast.error('Failed to delete category');
    }
  };

  const filteredCategories = categories.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / ITEMS_PER_PAGE));
  const paginated = filteredCategories.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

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
          <h1 className="text-3xl font-light text-slate-800 tracking-tight group-hover:text-primary transition-colors">Product Categories</h1>
          <p className="text-[10px] font-semibold text-primary/40 uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-all mt-1">Export Category Report</p>
        </a>
        <div className="h-[1px] w-full max-w-[600px] bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
      </div>

      <div className="w-full space-y-4">
        <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
          <CardContent className="p-0">
            
            {/* UNIQUE HORIZONTAL TOOLBAR */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 px-4 md:px-8 py-6 md:py-8 border-b border-slate-100 bg-white">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 w-full lg:w-auto">
                {isStaff && (
                  <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
                    <DialogTrigger asChild>
                      <Button 
                        className="h-11 px-6 bg-primary hover:bg-primary/90 text-white rounded-lg shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto"
                      >
                        <Plus className="h-4 w-4" />
                        <span className="text-[11px] font-black uppercase tracking-widest">Add Categories</span>
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-[95vw] md:max-w-3xl max-h-[90vh] overflow-y-auto p-0 border-none bg-secondary/20 rounded-[2rem] shadow-2xl">
                      <div className="bg-white p-8 rounded-t-[2rem] sticky top-0 z-10 border-b border-slate-100">
                        <div className="flex items-center gap-4">
                          <div className="p-3 bg-primary/5 rounded-2xl">
                            <Layers className="h-6 w-6 text-primary" />
                          </div>
                          <div>
                            <DialogTitle className="text-2xl font-light text-primary tracking-tight">Manage Categories</DialogTitle>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">Batch Organizational Strategy</p>
                          </div>
                        </div>
                      </div>

                      <div className="p-8 space-y-6">
                        {rows.map((row, index) => (
                          <Card key={row.id} className="border-slate-100 shadow-sm relative overflow-visible rounded-2xl bg-white/80 backdrop-blur-sm">
                            <CardHeader className="py-3 px-6 bg-slate-50/50 flex flex-row items-center justify-between border-b border-slate-100 rounded-t-2xl">
                              <div className="flex items-center gap-3">
                                <Badge variant="outline" className="h-6 w-6 rounded-lg p-0 flex items-center justify-center font-black text-[10px] border-primary text-primary bg-white">
                                  {index + 1}
                                </Badge>
                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Classification Details</span>
                              </div>
                              {rows.length > 1 && (
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-8 w-8 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all" 
                                  onClick={() => removeRow(row.id)}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              )}
                            </CardHeader>
                            <CardContent className="p-6 space-y-4">
                              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                                <div className="md:col-span-5 space-y-2">
                                  <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Category Name *</Label>
                                  <Input 
                                    value={row.name} 
                                    onChange={(e) => updateRow(row.id, 'name', e.target.value)}
                                    placeholder="e.g. Fashion, Electronics"
                                    className="bg-white border-slate-100 h-11 rounded-xl text-sm font-medium focus:ring-primary/10 transition-all shadow-inner"
                                  />
                                </div>
                                <div className="md:col-span-7 space-y-2">
                                  <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Description</Label>
                                  <Input 
                                    value={row.description} 
                                    onChange={(e) => updateRow(row.id, 'description', e.target.value)}
                                    placeholder="Briefly describe this category..."
                                    className="bg-white border-slate-100 h-11 rounded-xl text-sm font-medium focus:ring-primary/10 transition-all shadow-inner"
                                  />
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                        
                        <Button 
                          variant="outline" 
                          onClick={addRow} 
                          className="w-full border-dashed border-slate-200 text-slate-400 hover:text-primary hover:border-primary/30 hover:bg-primary/5 h-14 rounded-2xl transition-all active:scale-[0.98] group"
                        >
                          <Plus className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" /> 
                          <span className="text-[10px] font-black uppercase tracking-widest">Append Organizational Layer</span>
                        </Button>
                      </div>

                      <div className="p-8 bg-white/80 backdrop-blur-md rounded-b-[2rem] border-t border-slate-100 sticky bottom-0 z-10 flex gap-4">
                        <Button variant="outline" className="flex-1 h-12 rounded-xl font-black uppercase tracking-widest text-[10px] border-slate-200 hover:bg-slate-50" onClick={() => setIsAddOpen(false)}>
                          Cancel
                        </Button>
                        <Button 
                          className="flex-[2] h-12 rounded-xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-primary/20 active:scale-95 transition-all" 
                          onClick={handleSubmitBulk}
                          disabled={submitting}
                        >
                          {submitting ? 'Processing...' : `Commit ${rows.length} Categories`}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}

                <div className="flex flex-col gap-1 border-l-0 sm:border-l sm:pl-6 border-slate-100">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Inventory Segments</span>
                  <span className="text-xl font-light text-primary tracking-tight">{categories.length} Classes</span>
                </div>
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
                  Visualizing <span className="text-slate-900 font-semibold">{filteredCategories.length}</span> active taxonomies
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative group w-full max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Filter by name or description..." 
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                />
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Global Classification Hierarchy</span>
                </div>
              </div>
            </div>
            
            <div className="w-full overflow-x-auto">
              <Table className="border-none min-w-[900px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-b border-slate-200 hover:bg-transparent">
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-4 border-r border-slate-100 text-center uppercase w-[60px]">SN</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-4 border-r border-slate-100 text-left uppercase">Category Name</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-4 border-r border-slate-100 text-left uppercase">Slug</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-4 border-r border-slate-100 text-left uppercase">Description</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-4 border-r border-slate-100 text-left uppercase">Status</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-4 text-center uppercase">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <div className="h-8 w-8 animate-spin rounded-full border-[2px] border-primary border-t-transparent" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Synchronizing records...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : paginated.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <LayoutGrid className="h-10 w-10 text-slate-100" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">No categories found</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginated.map((cat, index) => {
                      const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                      return (
                        <TableRow key={cat.id} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                          <TableCell className="px-4 py-4 text-slate-400 text-xs border-r border-slate-100 text-center font-normal">{rowNum}</TableCell>
                          <TableCell className="px-4 py-4 font-normal text-slate-900 text-xs border-r border-slate-100">{cat.name}</TableCell>
                          <TableCell className="px-4 py-4 font-normal text-slate-500 text-[10px] border-r border-slate-100 italic">{cat.slug}</TableCell>
                          <TableCell className="px-4 py-4 font-normal text-slate-400 text-xs border-r border-slate-100 truncate max-w-[250px]">{cat.description || '—'}</TableCell>
                          <TableCell className="px-4 py-4 border-r border-slate-100">
                            <Badge variant={cat.is_active ? 'default' : 'secondary'} className={`text-[9px] font-semibold uppercase tracking-widest border-none ${cat.is_active ? 'bg-primary/10 text-primary' : 'bg-slate-100 text-slate-400'}`}>
                              {cat.is_active ? 'Active' : 'Hidden'}
                            </Badge>
                          </TableCell>
                          <TableCell className="px-4 py-4 text-center">
                            {isStaff ? (
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  onClick={() => { setEditingCategory(cat); setIsEditOpen(true); }}
                                  className="text-amber-500 hover:text-amber-600 transition-colors p-1.5 hover:bg-amber-50 rounded-full"
                                  title="Edit"
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteCategory(cat.id)}
                                  className="text-red-500 hover:text-red-600 transition-colors p-1.5 hover:bg-red-50 rounded-full"
                                  title="Delete"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-300">—</span>
                            )}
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
                Showing {paginated.length} of {filteredCategories.length} records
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

      {/* Edit Dialog (Existing logic) */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-md rounded-[2rem] p-8 border-none shadow-2xl">
          <DialogHeader className="space-y-3 text-center">
            <div className="w-16 h-16 bg-amber-50 rounded-3xl flex items-center justify-center mx-auto">
              <Edit className="w-8 h-8 text-amber-500" />
            </div>
            <div>
              <DialogTitle className="text-2xl font-light text-primary tracking-tight">Edit Category</DialogTitle>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">Refine Taxonomy</p>
            </div>
          </DialogHeader>
          {editingCategory && (
            <div className="space-y-6 py-6">
              <div className="space-y-2">
                <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Category Name</Label>
                <Input value={editingCategory.name} onChange={e => setEditingCategory({ ...editingCategory, name: e.target.value })} className="h-11 bg-slate-50/50 border-slate-100 rounded-xl shadow-inner text-sm font-medium" />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1">Description</Label>
                <Textarea value={editingCategory.description} onChange={e => setEditingCategory({ ...editingCategory, description: e.target.value })} className="bg-slate-50/50 border-slate-100 rounded-xl shadow-inner text-sm font-medium min-h-[100px] resize-none" />
              </div>
              <div className="flex items-center gap-3 p-4 bg-slate-50/50 rounded-2xl border border-slate-100 shadow-inner">
                <input type="checkbox" id="edit-active" checked={editingCategory.is_active} onChange={e => setEditingCategory({ ...editingCategory, is_active: e.target.checked })} className="rounded-lg border-slate-200 text-primary focus:ring-primary/20 h-5 w-5 cursor-pointer" />
                <Label htmlFor="edit-active" className="text-xs font-semibold text-slate-600 cursor-pointer uppercase tracking-widest">Visibility Active</Label>
              </div>
            </div>
          )}
          <DialogFooter className="gap-3">
            <Button variant="outline" className="flex-1 h-12 rounded-xl font-black text-[10px] uppercase tracking-widest border-slate-200 hover:bg-slate-50" onClick={() => setIsEditOpen(false)}>Cancel</Button>
            <Button className="flex-[2] h-12 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-primary/20 active:scale-95 transition-all" onClick={async () => {
              if (!editingCategory) return;
              try {
                await apiCall(`/products/categories/${editingCategory.id}/`, 'PATCH', editingCategory);
                toast.success('Category updated');
                setIsEditOpen(false);
                fetchCategories();
              } catch {
                toast.error('Failed to update');
              }
            }}>Commit Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
