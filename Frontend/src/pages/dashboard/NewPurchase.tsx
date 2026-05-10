import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Package, CheckCircle, Plus, X, ArrowLeft, Loader2, ShoppingCart, Trash2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { CurrencyInput } from '@/components/CurrencyInput';

interface Product {
  id: number;
  name: string;
  barcode?: string;
  price: string;
  quantity: number;
}

interface CartItem {
  id: string;
  product_id: string; 
  item_name: string;
  quantity: string;
  unit_cost: string;
  line_total: string;
  batch_no: string;
  expiry_date: string;
}

interface InputRow {
  search: string;
  quantity: string;
  unit_cost: string | number;
  line_total: string | number;
  batch_no: string;
  expiry_date: string;
  activeInput: 'none' | 'unit_cost' | 'line_total';
}

export default function NewPurchase() {
  const { supplierId } = useParams();
  const navigate = useNavigate();

  const [supplierName, setSupplierName] = useState<string>('');
  const [products, setProducts] = useState<Product[]>([]);
  const [cartSessionId, setCartSessionId] = useState<number | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  
  const [inputRows, setInputRows] = useState<InputRow[]>([
    { search: '', quantity: '1', unit_cost: '', line_total: '', batch_no: '', expiry_date: '', activeInput: 'none' }
  ]);

  const [supplierInvoiceNo, setSupplierInvoiceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const initData = useCallback(async () => {
    setLoading(true);
    try {
      const supplierData = await apiCall(`/suppliers/list/${supplierId}/`, 'GET');
      setSupplierName(supplierData.full_name || supplierData.business_name || 'Supplier');

      const productsData = await apiCall('/products/vendor/?type=inventory', 'GET');
      setProducts(Array.isArray(productsData) ? productsData : []);

      const sessionsData = await apiCall(`/suppliers/cart-sessions/?supplier=${supplierId}&status=Pending`, 'GET');
      if (sessionsData && sessionsData.length > 0) {
        const session = sessionsData[0];
        setCartSessionId(session.id);
        setSupplierInvoiceNo(session.supplier_invoice_no || '');
        setNotes(session.notes || '');
        if (session.items && session.items.length > 0) {
          setCartItems(session.items.map((item: any) => ({
            id: String(item.id),
            product_id: String(item.product),
            item_name: item.product_name || '',
            quantity: String(item.quantity),
            unit_cost: String(item.unit_cost),
            line_total: String(item.subtotal),
            batch_no: item.batch_no || '',
            expiry_date: item.expiry_date || '',
          })));
        }
      } else {
        const newSession = await apiCall('/suppliers/cart-sessions/', 'POST', {
          supplier: supplierId,
          status: 'Pending'
        });
        setCartSessionId(newSession.id);
      }
    } catch {
      toast.error('Failed to initialize purchase cart');
    } finally {
      setLoading(false);
    }
  }, [supplierId]);

  useEffect(() => { initData(); }, [initData]);

  const addRow = () => {
    setInputRows([...inputRows, { search: '', quantity: '1', unit_cost: '', line_total: '', batch_no: '', expiry_date: '', activeInput: 'none' }]);
  };

  const removeInputRow = (index: number) => {
    if (inputRows.length > 1) {
      setInputRows(inputRows.filter((_, i) => i !== index));
    } else {
      setInputRows([{ search: '', quantity: '1', unit_cost: '', line_total: '', batch_no: '', expiry_date: '', activeInput: 'none' }]);
    }
  };

  const updateRow = (index: number, field: keyof InputRow, value: string | number) => {
    const newRows = [...inputRows];
    const row = { ...newRows[index] };

    if (field === 'activeInput') {
      row.activeInput = value as 'none' | 'unit_cost' | 'line_total';
    } else {
      (row as any)[field] = value;
    }

    // Bidirectional Pricing Calculation
    const qty = parseFloat(row.quantity) || 0;
    if (qty > 0) {
      if (row.activeInput === 'unit_cost' && field === 'unit_cost') {
        const unit = typeof value === 'number' ? value : parseFloat(value) || 0;
        row.line_total = value === '' ? '' : (unit * qty);
      } else if (row.activeInput === 'line_total' && field === 'line_total') {
        const total = typeof value === 'number' ? value : parseFloat(value) || 0;
        row.unit_cost = value === '' ? '' : (total / qty).toFixed(2);
      } else if (field === 'quantity') {
        if (row.activeInput === 'unit_cost' && row.unit_cost !== '') {
          row.line_total = (parseFloat(String(row.unit_cost)) * qty);
        } else if (row.activeInput === 'line_total' && row.line_total !== '') {
          row.unit_cost = (parseFloat(String(row.line_total)) / qty).toFixed(2);
        }
      }
    }

    newRows[index] = row;
    setInputRows(newRows);
  };

  const resolveProduct = (search: string): Product | undefined => {
    if (!search) return undefined;
    const byDisplay = products.find(p => {
      const display = `${p.name} -- ${p.barcode || 'None'} -- ${p.quantity} -- ${p.price}`;
      return display === search;
    });
    if (byDisplay) return byDisplay;
    const byBarcode = products.find(p => p.barcode && p.barcode.trim() === search.trim());
    if (byBarcode) return byBarcode;
    return products.find(p => p.name.toLowerCase() === search.toLowerCase());
  };

  const addToCart = () => {
    const validRows = inputRows.filter(row => {
      const prod = resolveProduct(row.search);
      return prod && parseFloat(row.quantity) > 0 && (parseFloat(String(row.unit_cost)) > 0 || parseFloat(String(row.line_total)) > 0);
    });

    if (validRows.length === 0) {
      toast.error('Please select at least one valid product with quantity and cost');
      return;
    }

    const newItems: CartItem[] = validRows.map(row => {
      const prod = resolveProduct(row.search)!;
      return {
        id: Math.random().toString(36).substr(2, 9),
        product_id: String(prod.id),
        item_name: prod.name,
        quantity: row.quantity,
        unit_cost: String(row.unit_cost || '0'),
        line_total: String(row.line_total || '0'),
        batch_no: row.batch_no,
        expiry_date: row.expiry_date,
      };
    });

    setCartItems(prev => [...prev, ...newItems]);
    setInputRows([{ search: '', quantity: '1', unit_cost: '', line_total: '', batch_no: '', expiry_date: '', activeInput: 'none' }]);
    toast.success('Items added to cart');
  };

  const removeItem = (id: string) => {
    setCartItems(prev => prev.filter(item => item.id !== id));
  };

  const grandTotal = cartItems.reduce((sum, item) => sum + (parseFloat(item.line_total) || 0), 0);

  const handleCheckout = async () => {
    if (!cartSessionId) return;
    if (!supplierInvoiceNo.trim()) {
      toast.error('Invoice / Reference No. is required');
      return;
    }
    if (cartItems.length === 0) {
      toast.error('Please add at least one item to the cart');
      return;
    }

    setSaving(true);
    try {
      await apiCall(`/suppliers/cart-sessions/${cartSessionId}/`, 'PATCH', {
        supplier_invoice_no: supplierInvoiceNo,
        notes,
      });

      const sessionData = await apiCall(`/suppliers/cart-sessions/${cartSessionId}/`, 'GET');
      if (sessionData.items) {
        for (const itm of sessionData.items) {
          await apiCall(`/suppliers/cart-items/${itm.id}/`, 'DELETE');
        }
      }

      for (const item of cartItems) {
        await apiCall('/suppliers/cart-items/', 'POST', {
          cart_session: cartSessionId,
          product: parseInt(item.product_id),
          quantity: parseFloat(item.quantity),
          unit_cost: parseFloat(item.unit_cost) || 0,
          subtotal: parseFloat(item.line_total) || 0,
          batch_no: item.batch_no || null,
          expiry_date: item.expiry_date || null,
        });
      }

      await apiCall(`/suppliers/cart-sessions/${cartSessionId}/`, 'PATCH', { status: 'Checked Out' });
      toast.success('Purchase completed successfully!');
      navigate('/dashboard/purchases');
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Failed to checkout purchase');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pb-20 pt-4 px-4 sm:px-6">
      {/* Header section */}
      <div className="flex items-start gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard/suppliers')} className="mt-1">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-xl font-medium text-slate-800 tracking-tight">New Purchase</h1>
          <p className="text-slate-500 font-medium text-xs">
            Purchasing from: <span className="text-slate-900 font-medium">{supplierName}</span>
          </p>
        </div>
      </div>

      {/* ── Metadata Card ────────────────── */}
      <Card className="border-slate-200 shadow-sm rounded-xl">
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">REF/INV NO. <span className="text-red-500">*</span></Label>
            <Input
              placeholder="Required"
              value={supplierInvoiceNo}
              onChange={e => setSupplierInvoiceNo(e.target.value)}
              className="h-10 bg-slate-50/50 border-slate-100 rounded-lg text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">NOTES / REMARKS</Label>
            <Input
              placeholder="Optional"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="h-10 bg-slate-50/50 border-slate-100 rounded-lg text-xs"
            />
          </div>
        </CardContent>
      </Card>

      {/* ── ADD ITEMS CARD ────────────────── */}
      <Card className="border-slate-200 shadow-sm rounded-xl">
        <CardContent className="p-4 space-y-4">
          <h2 className="text-xs font-medium text-slate-800 uppercase tracking-wider">Add Items</h2>
          
          <div className="space-y-4">
            {inputRows.map((row, index) => (
              <div key={index} className="flex flex-wrap lg:flex-nowrap items-end gap-3 lg:gap-2 pb-4 border-b border-slate-50 lg:border-none last:pb-0 relative group">
                <div className="flex-1 min-w-[180px] lg:min-w-[200px] space-y-1.5">
                  <Label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">Item</Label>
                  <Input
                    list={`product-search-list-${index}`}
                    placeholder="Search name or barcode..."
                    value={row.search}
                    onChange={e => updateRow(index, 'search', e.target.value)}
                    className="bg-slate-50/50 border-slate-100 h-10 rounded-lg text-xs"
                  />
                  <datalist id={`product-search-list-${index}`}>
                    {products.map(p => (
                      <option key={p.id} value={`${p.name} -- ${p.barcode || 'None'} -- ${p.quantity} -- ${p.price}`} />
                    ))}
                  </datalist>
                </div>

                <div className="w-[70px] lg:w-[80px] flex-none space-y-1.5">
                  <Label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest text-center">Qty</Label>
                  <Input
                    type="number"
                    value={row.quantity}
                    onFocus={e => e.target.select()}
                    onChange={e => updateRow(index, 'quantity', e.target.value)}
                    className="bg-slate-50/50 border-slate-100 h-10 rounded-lg text-xs text-center"
                  />
                </div>

                <div className="w-[110px] lg:w-[120px] flex-none space-y-1.5">
                  <Label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">Unit Cost (₦)</Label>
                  <CurrencyInput
                    placeholder="0.00"
                    value={row.unit_cost}
                    readOnly={row.activeInput === 'line_total'}
                    onFocus={() => updateRow(index, 'activeInput', 'unit_cost')}
                    onValueChange={(val) => updateRow(index, 'unit_cost', val || '')}
                    className={`h-10 rounded-lg text-xs w-full px-3 ${row.activeInput === 'line_total' ? 'bg-slate-100 opacity-60' : 'bg-slate-50/50 border-slate-100'}`}
                  />
                </div>

                <div className="w-[110px] lg:w-[120px] flex-none space-y-1.5">
                  <Label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">Line Total (₦)</Label>
                  <CurrencyInput
                    placeholder="0.00"
                    value={row.line_total}
                    readOnly={row.activeInput === 'unit_cost'}
                    onFocus={() => updateRow(index, 'activeInput', 'line_total')}
                    onValueChange={(val) => updateRow(index, 'line_total', val || '')}
                    className={`h-10 rounded-lg text-xs w-full px-3 ${row.activeInput === 'unit_cost' ? 'bg-slate-100 opacity-60' : 'bg-slate-50/50 border-slate-100'}`}
                  />
                </div>

                <div className="w-[100px] lg:w-[120px] flex-none space-y-1.5">
                    <Label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">Batch No</Label>
                    <Input
                      placeholder="Optional"
                      value={row.batch_no}
                      onChange={e => updateRow(index, 'batch_no', e.target.value)}
                      className="h-10 bg-slate-50/50 border-slate-100 rounded-lg text-xs"
                    />
                 </div>

                 <div className="w-[120px] lg:w-[140px] flex-none space-y-1.5">
                    <Label className="text-[10px] font-medium text-slate-400 uppercase tracking-widest">Expiry Date</Label>
                    <Input
                      type="date"
                      value={row.expiry_date}
                      onChange={e => updateRow(index, 'expiry_date', e.target.value)}
                      className="h-10 bg-slate-50/50 border-slate-100 rounded-lg text-xs px-2"
                    />
                 </div>

                 {inputRows.length > 1 && (
                   <Button variant="ghost" size="icon" onClick={() => removeInputRow(index)} className="h-10 w-10 text-slate-300 hover:text-red-500 transition-colors">
                     <X className="h-4 w-4" />
                   </Button>
                 )}
              </div>
            ))}

            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={addRow} className="h-9 px-4 rounded-lg font-medium text-[11px] gap-2 border-slate-200">
                <Plus className="h-3.5 w-3.5" /> Add Row
              </Button>
              <Button onClick={addToCart} className="h-9 px-4 rounded-lg font-medium text-[11px] gap-2 bg-[#001f3f] hover:bg-[#001f3f]/90 text-white shadow-sm">
                <ShoppingCart className="h-3.5 w-3.5" /> Add to Cart
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── CART CARD ────────────────── */}
      <Card className="border-slate-200 shadow-sm rounded-xl overflow-hidden">
        <CardContent className="p-0">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-xs font-medium text-slate-800 uppercase tracking-wider">Cart ({cartItems.length} items)</h2>
          </div>
          
          <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow className="border-none hover:bg-transparent">
                  <TableHead className="text-[10px] font-medium text-slate-500 uppercase tracking-widest h-9 w-16 px-4">SN</TableHead>
                  <TableHead className="text-[10px] font-medium text-slate-500 uppercase tracking-widest h-9 px-4 min-w-[200px]">Item</TableHead>
                  <TableHead className="text-[10px] font-medium text-slate-500 uppercase tracking-widest h-9 px-4">Qty</TableHead>
                  <TableHead className="text-[10px] font-medium text-slate-500 uppercase tracking-widest h-9 px-4">Price</TableHead>
                  <TableHead className="text-[10px] font-medium text-slate-500 uppercase tracking-widest h-9 px-4">Total</TableHead>
                  <TableHead className="text-[10px] font-medium text-slate-500 uppercase tracking-widest h-9 text-center px-4">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cartItems.map((item, index) => (
                  <TableRow key={item.id} className="border-b border-slate-50 hover:bg-slate-50/30">
                    <TableCell className="py-3 text-slate-500 text-xs px-4">{index + 1}</TableCell>
                    <TableCell className="py-3 font-normal text-slate-800 text-xs px-4">
                      {item.item_name}
                      {(item.batch_no || item.expiry_date) && (
                        <span className="block text-[9px] text-slate-400 mt-0.5">
                          {item.batch_no && `B: ${item.batch_no}`} {item.expiry_date && ` · Exp: ${item.expiry_date}`}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="py-3 text-slate-600 text-xs px-4">{item.quantity}</TableCell>
                    <TableCell className="py-3 text-slate-600 text-xs px-4">₦{parseFloat(item.unit_cost).toLocaleString()}</TableCell>
                    <TableCell className="py-3 text-slate-900 font-medium text-xs px-4">₦{parseFloat(item.line_total).toLocaleString()}</TableCell>
                    <TableCell className="py-3 text-center px-4">
                      <Button variant="ghost" size="icon" onClick={() => removeItem(item.id)} className="text-slate-300 hover:text-red-500 h-7 w-7 transition-colors">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {cartItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-slate-400 font-medium text-xs">
                      Cart is empty
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
              {cartItems.length > 0 && (
                <TableFooter className="bg-slate-50 border-t border-slate-100">
                  <TableRow className="hover:bg-slate-50 border-none">
                    <TableCell colSpan={4} className="h-10 font-medium uppercase tracking-widest text-[9px] text-slate-500 px-4 pl-6">Grand Total</TableCell>
                    <TableCell className="h-10 text-sm font-bold text-slate-900 px-4">₦{grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                    <TableCell className="px-4" />
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row justify-start gap-3">
            <Button 
              onClick={handleCheckout} 
              disabled={saving || cartItems.length === 0}
              className="h-10 px-6 rounded-lg font-medium text-xs gap-2 bg-[#001f3f] hover:bg-[#001f3f]/90 text-white shadow-sm flex-1 sm:flex-none"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
              Confirm Purchase
            </Button>
            <Button 
              variant="outline"
              onClick={() => { if(window.confirm('Clear cart?')) setCartItems([]); }} 
              disabled={saving || cartItems.length === 0}
              className="h-10 px-6 rounded-lg font-medium text-xs gap-2 border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-all shadow-sm flex-1 sm:flex-none"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
