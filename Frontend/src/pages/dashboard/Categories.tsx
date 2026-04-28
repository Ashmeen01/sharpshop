import { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  LayoutGrid,
  CheckCircle2,
  X,
  Layers,
  FileText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';

interface CategoryRow {
  id: string | number;
  name: string;
  slug: string;
  description?: string;
  image: string | null;
  product_count: number;
  is_active: boolean;
  created_at: string;
}

export default function Categories() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryRow | null>(null);

  // Bulk Add State
  const [rows, setRows] = useState<any[]>([
    { id: '1', name: '', description: '', is_active: true }
  ]);
  const [submitting, setSubmitting] = useState(false);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const data = await apiCall('/products/categories/', 'GET');
      setCategories(data);
    } catch (error) {
      toast.error('Failed to fetch categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const addRow = () => {
    setRows([...rows, { 
      id: Math.random().toString(36).substr(2, 9), 
      name: '', 
      description: '', 
      is_active: true 
    }]);
  };

  const removeRow = (id: string) => {
    if (rows.length === 1) return;
    setRows(rows.filter(row => row.id !== id));
  };

  const updateRow = (id: string, field: keyof CategoryRow, value: any) => {
    setRows(rows.map(row => row.id === id ? { ...row, [field]: value } : row));
  };

  const handleSubmitBulk = async () => {
    const invalid = rows.some(r => !r.name);
    if (invalid) {
      toast.error('Please fill in names for all categories');
      return;
    }

    setSubmitting(true);
    let successCount = 0;
    
    // Note: Backend might need a bulk create endpoint or we loop
    // For now, let's assume single create per row since we don't have bulk API yet
    for (const row of rows) {
      try {
        // We'll need a POST endpoint for categories. 
        // Let's check if we have one or create it.
        // If not, I'll have to add it to the backend.
        await apiCall('/products/categories/create/', 'POST', row); 
        successCount++;
      } catch (error) {
        console.error(`Failed to create ${row.name}`, error);
      }
    }

    setSubmitting(false);
    if (successCount > 0) {
      toast.success(`${successCount} categories created`);
      setIsAddOpen(false);
      setRows([{ id: '1', name: '', description: '', is_active: true }]);
      fetchCategories();
    }
  };

  const filteredCategories = (categories || []).filter(cat =>
    cat.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-primary tracking-tight">Product Categories</h2>
          <p className="text-sm text-muted-foreground font-medium">Organize your products into logical groups.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-full sm:w-[250px] bg-white border-border/50"
            />
          </div>
          
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20">
                <Plus className="h-4 w-4 mr-2" />
                Add Categories
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-[95vw] md:max-w-3xl max-h-[90vh] overflow-y-auto p-0 border-none bg-secondary/20">
              <div className="bg-white p-6 rounded-t-lg sticky top-0 z-10 border-b">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Layers className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <DialogTitle className="text-xl font-black text-primary">Manage Categories</DialogTitle>
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-1">Add one or more categories</p>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {rows.map((row, index) => (
                  <Card key={row.id} className="border border-border/50 shadow-sm relative overflow-visible">
                    <CardHeader className="py-3 px-4 bg-slate-50/50 flex flex-row items-center justify-between border-b border-border/30">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="h-5 w-5 rounded-full p-0 flex items-center justify-center font-bold">
                          {index + 1}
                        </Badge>
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Category Details</span>
                      </div>
                      {rows.length > 1 && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-6 w-6 text-destructive hover:bg-destructive/10" 
                          onClick={() => removeRow(row.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent className="p-4 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                        <div className="md:col-span-5 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Category Name *</Label>
                          <Input 
                            value={row.name}
                            onChange={e => updateRow(row.id, 'name', e.target.value)}
                            placeholder="e.g. Fashion, Electronics"
                            className="bg-slate-50 border-border/40 focus:bg-white transition-all h-10 font-bold text-primary"
                          />
                        </div>
                        <div className="md:col-span-7 space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase text-muted-foreground">Description</Label>
                          <Input 
                            value={row.description}
                            onChange={e => updateRow(row.id, 'description', e.target.value)}
                            placeholder="Briefly describe this category..."
                            className="bg-slate-50 border-border/40 focus:bg-white transition-all h-10 font-medium"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border/30">
                  <Button 
                    variant="outline" 
                    onClick={addRow}
                    className="w-full sm:w-auto font-black border-primary text-primary hover:bg-primary/5 flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" /> Add Another Category
                  </Button>
                  
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <Button 
                      variant="ghost" 
                      onClick={() => setIsAddOpen(false)}
                      className="flex-1 sm:flex-none font-bold text-muted-foreground"
                    >
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleSubmitBulk}
                      disabled={submitting}
                      className="flex-1 sm:flex-none bg-primary hover:bg-primary/90 font-black px-8 shadow-lg shadow-primary/20"
                    >
                      {submitting ? 'Creating...' : `Create ${rows.length} Categories`}
                    </Button>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50">
                  <TableHead className="font-bold uppercase text-[10px] tracking-widest text-slate-500 py-4 pl-6">Category Name</TableHead>
                  <TableHead className="font-bold uppercase text-[10px] tracking-widest text-slate-500">Slug</TableHead>
                  <TableHead className="font-bold uppercase text-[10px] tracking-widest text-slate-500">Description</TableHead>
                  <TableHead className="font-bold uppercase text-[10px] tracking-widest text-slate-500">Status</TableHead>
                  <TableHead className="font-bold uppercase text-[10px] tracking-widest text-slate-500 text-right pr-6">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-20">Loading categories...</TableCell>
                  </TableRow>
                ) : filteredCategories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-20">No categories found.</TableCell>
                  </TableRow>
                ) : (
                  filteredCategories.map(cat => (
                    <TableRow key={cat.id} className="group hover:bg-slate-50/30">
                      <TableCell className="pl-6 py-4 font-black text-primary">{cat.name}</TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">{cat.slug}</TableCell>
                      <TableCell className="text-sm text-slate-600 max-w-xs truncate">{cat.description || 'No description'}</TableCell>
                      <TableCell>
                        <Badge variant={cat.is_active ? 'default' : 'secondary'} className="text-[10px] font-bold">
                          {cat.is_active ? 'Active' : 'Hidden'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-primary">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
