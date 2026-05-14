import { useState, useEffect } from 'react';
import { Plus, Search, Trash2, LayoutGrid, ChevronLeft, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';

interface CategoryRow {
  id: string | number;
  name: string;
  description?: string;
  created_at?: string;
}

export default function InventoryCategories() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [view, setView] = useState<'list' | 'add'>('list');

  // Edit dialog state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryRow | null>(null);

  // Add form state (multiple rows)
  const [rows, setRows] = useState<{ id: string; name: string }[]>([{ id: '1', name: '' }]);
  const [submitting, setSubmitting] = useState(false);

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const data = await apiCall('/inventory/categories/', 'GET');
      setCategories(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Failed to fetch categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCategories(); }, []);
  
  const filteredCategories = categories.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // ── Row helpers ───────────────────────────────────────────────────────────

  const addRow = () => {
    setRows(prev => [...prev, { id: Math.random().toString(36).substr(2, 9), name: '' }]);
  };

  const removeRow = (id: string) => {
    if (rows.length === 1) return;
    setRows(prev => prev.filter(r => r.id !== id));
  };

  const updateRowName = (id: string, name: string) => {
    setRows(prev => prev.map(r => r.id === id ? { ...r, name } : r));
  };

  // ── Submit ────────────────────────────────────────────────────────────────

  const handleSubmitBulk = async () => {
    if (rows.some(r => !r.name.trim())) {
      toast.error('Please fill in names for all categories');
      return;
    }
    setSubmitting(true);
    let successCount = 0;
    let errors: string[] = [];

    for (const row of rows) {
      try {
        await apiCall('/inventory/categories/', 'POST', { name: row.name });
        successCount++;
      } catch (err: any) {
        console.error(`Failed to create ${row.name}`, err);
        const errorMsg = err.name?.[0] || err.error || err.message || `Failed to create "${row.name}"`;
        errors.push(errorMsg);
      }
    }

    setSubmitting(false);

    if (successCount > 0) {
      toast.success(`${successCount} ${successCount === 1 ? 'category' : 'categories'} created`);
    }

    if (errors.length > 0) {
      // Show first few unique errors to avoid toast spam
      const uniqueErrors = Array.from(new Set(errors));
      uniqueErrors.slice(0, 3).forEach(msg => toast.error(msg));
    }

    if (successCount > 0) {
      setView('list');
      setRows([{ id: '1', name: '' }]);
      fetchCategories();
    }
  };

  // ── Delete ────────────────────────────────────────────────────────────────

  const handleDeleteCategory = async (id: number | string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      await apiCall(`/inventory/categories/${id}/`, 'DELETE');
      toast.success('Category deleted');
      fetchCategories();
    } catch {
      toast.error('Failed to delete category');
    }
  };

  const ITEMS_PER_PAGE = 20;
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / ITEMS_PER_PAGE));
  const paginated = filteredCategories.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  // ── Add view ──────────────────────────────────────────────────────────────

  if (view === 'add') {
    return (
      <div className="space-y-6 animate-in fade-in duration-500 max-w-[1400px] mx-auto p-4 md:p-0">
        <div className="pt-4">
          <Button
            onClick={() => { setView('list'); setRows([{ id: '1', name: '' }]); }}
            className="bg-primary hover:bg-primary/90 text-white rounded-lg h-11 px-6 font-bold shadow-lg shadow-primary/20 transition-all active:scale-95"
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            <span className="text-[11px] font-black uppercase tracking-widest">Back to Categories</span>
          </Button>
        </div>

        <div className="w-full max-w-2xl">
          <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 py-6 px-8">
              <CardTitle className="text-xl font-light text-slate-800 tracking-tight">Create New Categories</CardTitle>
              <CardDescription className="text-xs font-medium text-slate-400">Add multiple internal inventory categories at once.</CardDescription>
            </CardHeader>
            <CardContent className="p-8 space-y-6">
              {rows.map((row) => (
                <div key={row.id} className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Category Name</Label>
                  <div className="flex items-center gap-3">
                    <Input
                      value={row.name}
                      onChange={e => updateRowName(row.id, e.target.value)}
                      placeholder="e.g. Textiles, Hardware, etc."
                      className="bg-white border-slate-200 h-11 text-slate-800 rounded-xl shadow-sm focus:ring-primary/10 placeholder:text-slate-300 text-sm font-medium"
                    />
                    {rows.length > 1 && (
                      <Button
                        variant="ghost"
                        onClick={() => removeRow(row.id)}
                        className="text-red-500 hover:text-red-600 hover:bg-red-50 h-11 w-11 p-0 rounded-xl flex-shrink-0 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}

              <div className="flex flex-col sm:flex-row items-center gap-4 pt-4 border-t border-slate-50">
                <Button
                  onClick={handleSubmitBulk}
                  disabled={submitting}
                  className="bg-primary hover:bg-primary/90 text-white rounded-xl h-12 px-10 font-bold shadow-lg shadow-primary/20 w-full sm:w-auto transition-all active:scale-95"
                >
                  <span className="text-[11px] font-black uppercase tracking-widest">{submitting ? 'Saving...' : 'Confirm Registration'}</span>
                </Button>
                <Button
                  onClick={addRow}
                  variant="outline"
                  className="border-slate-200 text-slate-500 hover:bg-slate-50 h-12 px-8 font-bold rounded-xl w-full sm:w-auto transition-all"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  <span className="text-[11px] font-black uppercase tracking-widest">Add Another Field</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // ── List view ─────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
      </div>
    );
  }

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
          <h1 className="text-3xl font-light text-slate-800 tracking-tight group-hover:text-primary transition-colors">Inventory Categories</h1>
          <p className="text-[10px] font-semibold text-primary/40 uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-all mt-1">Export Categories Report</p>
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
                  onClick={() => setView('add')}
                  className="h-11 px-6 bg-primary hover:bg-primary/90 text-white rounded-lg shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto"
                >
                  <Plus className="h-4 w-4" />
                  <span className="text-[11px] font-black uppercase tracking-widest">Add New Category</span>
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
                  Visualizing <span className="text-slate-900 font-semibold">{filteredCategories.length}</span> classification units
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative group w-full max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Filter categories by name..." 
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                />
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Categorization Registry</span>
                </div>
              </div>
            </div>
            
            <div className="w-full overflow-x-auto">
              <Table className="border-none min-w-[700px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-b border-slate-200 hover:bg-transparent">
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 w-[50px] text-center border-r border-slate-100 uppercase">SN</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 border-r border-slate-100 text-left uppercase">Category Title</TableHead>
                    <TableHead className="text-[11px] font-semibold text-slate-500 h-11 px-3 text-center uppercase">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <LayoutGrid className="h-10 w-10 text-slate-100" />
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest italic">No categories found</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginated.map((cat, index) => {
                      const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                      return (
                        <TableRow key={cat.id} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                          <TableCell className="px-3 py-3 text-slate-400 text-xs text-center border-r border-slate-100 font-normal">{rowNum}</TableCell>
                          <TableCell className="px-3 py-3 font-normal text-slate-700 text-xs border-r border-slate-100 truncate max-w-[400px]">
                            {cat.name}
                          </TableCell>
                          <TableCell className="px-2 py-3 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => { setEditingCategory(cat); setIsEditOpen(true); }}
                                className="text-amber-500 hover:text-amber-600 transition-colors p-1.5 hover:bg-amber-50 rounded-full"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteCategory(cat.id)}
                                className="text-red-500 hover:text-red-600 transition-colors p-1.5 hover:bg-red-50 rounded-full"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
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

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-md p-8 rounded-[2rem]">
          <DialogHeader className="space-y-3">
            <DialogTitle className="text-2xl font-light text-primary tracking-tight">Edit Category</DialogTitle>
          </DialogHeader>
          {editingCategory && (
            <div className="space-y-6 py-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Category Name</Label>
                <Input
                  value={editingCategory.name}
                  onChange={e => setEditingCategory({ ...editingCategory, name: e.target.value })}
                  className="h-12 bg-slate-50 border-none rounded-xl text-slate-800 font-medium"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Description (Optional)</Label>
                <Textarea
                  value={editingCategory.description || ''}
                  onChange={e => setEditingCategory({ ...editingCategory, description: e.target.value })}
                  className="bg-slate-50 border-none rounded-xl text-slate-800 font-medium min-h-[100px]"
                />
              </div>
            </div>
          )}
          <DialogFooter className="pt-4 gap-3">
            <Button variant="ghost" onClick={() => setIsEditOpen(false)} className="rounded-xl h-12 flex-1 font-bold text-slate-400">Cancel</Button>
            <Button
              className="bg-primary hover:bg-primary/90 text-white font-bold rounded-xl h-12 flex-1 shadow-lg shadow-primary/20 transition-all"
              onClick={async () => {
                if (!editingCategory) return;
                try {
                  await apiCall(`/inventory/categories/${editingCategory.id}/`, 'PATCH', editingCategory);
                  toast.success('Category updated');
                  setIsEditOpen(false);
                  fetchCategories();
                } catch {
                  toast.error('Failed to update');
                }
              }}
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
