import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Save } from 'lucide-react';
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

interface ItemForm {
  name: string;
  price: string;
  inventory_category: string;
  barcode: string;
  reorder_level: string;
  is_active: boolean;
  is_master_visible: boolean;
}

export default function EditItem() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [row, setRow] = useState<ItemForm>({
    name: '', price: '', inventory_category: '', barcode: '', reorder_level: '10', is_active: true, is_master_visible: false
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [catsRes, itemRes] = await Promise.all([
          apiCall('/inventory/categories/', 'GET'),
          apiCall(`/inventory/items/${id}/`, 'GET')
        ]);
        
        const cats = Array.isArray(catsRes) ? catsRes : (catsRes?.results || []);
        setCategories(cats);
        
        if (itemRes) {
          setRow({
            name: itemRes.name || '',
            price: itemRes.price || '',
            inventory_category: itemRes.inventory_category?.toString() || itemRes.category?.toString() || '',
            barcode: itemRes.barcode || '',
            reorder_level: itemRes.reorder_level?.toString() || '10',
            is_active: itemRes.is_active ?? true,
            is_master_visible: itemRes.is_master_visible ?? false
          });
        }
      } catch (err) {
        toast.error('Failed to load item details');
      } finally {
        setLoading(false);
      }
    };
    if (id) {
      fetchData();
    }
  }, [id]);

  const updateField = (field: keyof ItemForm, value: any) => {
    setRow(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!row.name || !row.price) {
      toast.error('Item name and rate are required');
      return;
    }

    setSaving(true);
    
    try {
      const formData = new FormData();
      formData.append('name', row.name);
      formData.append('price', row.price);
      if (row.inventory_category) formData.append('inventory_category', row.inventory_category);
      if (row.barcode) formData.append('barcode', row.barcode);
      formData.append('reorder_level', row.reorder_level || '10');
      formData.append('is_active', String(row.is_active));
      formData.append('is_master_visible', String(row.is_master_visible));

      await apiCall(`/inventory/items/${id}/`, 'PUT', formData);
      toast.success('Item updated successfully');
      navigate('/dashboard/items');
    } catch (err: any) {
      toast.error('Failed to update item: ' + (err.message || 'Operation failed'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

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
            <h1 className="text-xl font-bold text-primary tracking-tight">Edit Item</h1>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">Update inventory item details</p>
          </div>
        </div>
      </div>

      <Card className="border border-border/40 shadow-sm bg-white overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row items-end gap-6 relative">
            {/* Item Name */}
            <div className="flex-1 space-y-2 w-full">
              <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Item Name</Label>
              <Input 
                placeholder="Item Name"
                value={row.name}
                onChange={e => updateField('name', e.target.value)}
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
                onChange={e => updateField('price', e.target.value)}
                className="h-11 bg-white border-slate-200 rounded-sm text-sm focus-visible:ring-primary/20 shadow-sm"
              />
            </div>

            {/* Item Category */}
            <div className="w-full md:w-48 space-y-2">
              <Label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Category</Label>
              <select 
                value={row.inventory_category}
                onChange={e => updateField('inventory_category', e.target.value)}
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
                onChange={e => updateField('barcode', e.target.value)}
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
                onChange={e => updateField('reorder_level', e.target.value)}
                className="h-11 bg-white border-slate-200 rounded-sm text-sm focus-visible:ring-primary/20 shadow-sm"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-4 mt-8 py-6 sticky bottom-0 bg-slate-50/80 backdrop-blur-sm px-4 -mx-4 border-t border-slate-200 z-10">
        <Button 
          onClick={handleSave}
          disabled={saving}
          className="bg-primary hover:bg-primary/90 text-white px-10 h-12 rounded-sm font-bold uppercase tracking-wider text-[11px] shadow-lg shadow-primary/20 flex items-center gap-2"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Processing...' : `Save Item`}
        </Button>
      </div>
    </div>
  );
}
