import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Save, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';

interface Category {
  id: number;
  name: string;
}

interface ItemRow {
  name: string;
  price: string;
  inventory_category: string;
  barcode: string;
  reorder_level: string;
  is_active: boolean;
}

export default function NewItem() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  
  // Array of items to allow multiple additions
  const [rows, setRows] = useState<ItemRow[]>([
    { name: '', price: '', inventory_category: '', barcode: '', reorder_level: '10', is_active: true }
  ]);

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const cats = await apiCall('/inventory/categories/', 'GET');
        setCategories(Array.isArray(cats) ? cats : []);
      } catch (err) {
        toast.error('Failed to load categories');
      }
    };
    fetchCats();
  }, []);

  const addRow = () => {
    setRows([...rows, { name: '', price: '', inventory_category: '', barcode: '', reorder_level: '10', is_active: true }]);
  };

  const removeRow = (index: number) => {
    if (rows.length > 1) {
      setRows(rows.filter((_, i) => i !== index));
    }
  };

  const updateRow = (index: number, field: keyof ItemRow, value: any) => {
    const newRows = [...rows];
    newRows[index] = { ...newRows[index], [field]: value };
    setRows(newRows);
  };

  const handleSave = async () => {
    // Validation
    const invalid = rows.some(r => !r.name || !r.price);
    if (invalid) {
      toast.error('Item name and rate are required for all rows');
      return;
    }

    setSaving(true);
    let successCount = 0;
    
    try {
      // Loop through each row and call the API
      for (const row of rows) {
        const formData = new FormData();
        formData.append('name', row.name);
        formData.append('price', row.price);
        if (row.inventory_category) formData.append('inventory_category', row.inventory_category);
        if (row.barcode) formData.append('barcode', row.barcode);
        formData.append('reorder_level', row.reorder_level || '10');
        formData.append('is_active', String(row.is_active));
        formData.append('description', 'Inventory Item');
        formData.append('product_type', 'inventory');

        await apiCall('/products/create/', 'POST', formData);
        successCount++;
      }

      toast.success(`Successfully added ${successCount} items`);
      navigate('/dashboard/items');
    } catch (err: any) {
      toast.error(`Error after adding ${successCount} items: ` + (err.message || 'Operation failed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Area */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate('/dashboard/items')}
            className="h-8 w-8 p-0 hover:bg-slate-100 rounded-full"
          >
            <ChevronLeft className="h-5 w-5 text-slate-500" />
          </Button>
          <div>
            <h1 className="text-xl font-bold text-primary tracking-tight">Bulk Add Items</h1>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Add multiple inventory items at once</p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {rows.map((row, index) => (
          <Card key={index} className="border border-border/40 shadow-sm bg-white overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row items-end gap-6 relative">
                {/* Index badge */}
                <div className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-400 border border-slate-200">
                  {index + 1}
                </div>

                {/* Item Name */}
                <div className="flex-1 space-y-2 w-full">
                  <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Item Name</Label>
                  <Input 
                    placeholder="Add Item"
                    value={row.name}
                    onChange={e => updateRow(index, 'name', e.target.value)}
                    className="h-11 bg-white border-slate-200 rounded-sm text-sm focus-visible:ring-primary/20 shadow-sm"
                  />
                </div>

                {/* Item Rate */}
                <div className="w-full md:w-32 space-y-2">
                  <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Rate (₦)</Label>
                  <Input 
                    type="number"
                    placeholder="0.00"
                    value={row.price}
                    onChange={e => updateRow(index, 'price', e.target.value)}
                    className="h-11 bg-white border-slate-200 rounded-sm text-sm focus-visible:ring-primary/20 shadow-sm"
                  />
                </div>

                {/* Item Category */}
                <div className="w-full md:w-48 space-y-2">
                  <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Category</Label>
                  <select 
                    value={row.inventory_category}
                    onChange={e => updateRow(index, 'inventory_category', e.target.value)}
                    className="w-full h-11 px-3 rounded-sm border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-primary/20 shadow-sm"
                  >
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                {/* Bar Code */}
                <div className="w-full md:w-40 space-y-2">
                  <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bar Code</Label>
                  <Input 
                    placeholder="0"
                    value={row.barcode}
                    onChange={e => updateRow(index, 'barcode', e.target.value)}
                    className="h-11 bg-white border-slate-200 rounded-sm text-sm focus-visible:ring-primary/20 shadow-sm"
                  />
                </div>

                {/* Reorder Level */}
                <div className="w-full md:w-32 space-y-2">
                  <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Reorder Lvl</Label>
                  <Input 
                    type="number"
                    placeholder="10"
                    value={row.reorder_level}
                    onChange={e => updateRow(index, 'reorder_level', e.target.value)}
                    className="h-11 bg-white border-slate-200 rounded-sm text-sm focus-visible:ring-primary/20 shadow-sm"
                  />
                </div>

                {/* Trackable */}
                <div className="w-full md:w-32 space-y-2 hidden">
                  <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Trackable</Label>
                  <select 
                    value={row.is_active ? 'yes' : 'no'}
                    onChange={e => updateRow(index, 'is_active', e.target.value === 'yes')}
                    className="w-full h-11 px-3 rounded-sm border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-primary/20 shadow-sm"
                  >
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </select>
                </div>

                {/* Remove button */}
                {rows.length > 1 && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => removeRow(index)}
                    className="h-11 w-11 p-0 text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="h-5 w-5" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex gap-4 mt-8 py-6 sticky bottom-0 bg-slate-50/80 backdrop-blur-sm px-4 -mx-4 border-t border-slate-200 z-10">
        <Button 
          onClick={handleSave}
          disabled={saving}
          className="bg-primary hover:bg-primary/90 text-white px-10 h-12 rounded-sm font-bold uppercase tracking-wider text-[11px] shadow-lg shadow-primary/20 flex items-center gap-2"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Processing...' : `Save ${rows.length} Item${rows.length > 1 ? 's' : ''}`}
        </Button>
        <Button 
          onClick={addRow}
          variant="outline"
          className="bg-white hover:bg-slate-50 text-slate-900 border-slate-200 px-8 h-12 rounded-full font-semibold text-xs shadow-sm flex items-center gap-2 transition-all active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Add field
        </Button>
      </div>
    </div>
  );
}
