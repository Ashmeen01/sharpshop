import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Package, Search, Loader2, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface SoldItem {
  id: number;
  product_name: string;
  quantity_sold: string;
  total_cost_price: string;
  total_selling_price: string;
  total_discount: string;
  total_margin: string;
  sale_date: string;
  last_sale?: string;
}

export default function MostSoldItem() {
  const [items, setItems] = useState<SoldItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const url = `/inventory/most-sold/?start_date=${startDate}&end_date=${endDate}&search=${searchQuery}`;
      const result = await apiCall(url, 'GET');
      if (Array.isArray(result)) {
        setItems(result);
        setCurrentPage(1); // Reset to first page on search
      } else {
        setItems([]);
        console.error('Analytics API did not return an array:', result);
      }
    } catch (error) {
      console.error('Analytics Fetch Error:', error);
      toast.error('Failed to load performance data');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, searchQuery]);

  const handleExportReport = async () => {
    try {
      const token = sessionStorage.getItem('access_token');
      const response = await fetch(`/api/inventory/most-sold/pdf/`, {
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

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const safeItems = Array.isArray(items) ? items : [];
  const ITEMS_PER_PAGE = 20;
  const totalPages = Math.max(1, Math.ceil(safeItems.length / ITEMS_PER_PAGE));
  const paginated = safeItems.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  // Totals
  const totals = safeItems.reduce((acc, curr) => ({
    qty: acc.qty + parseFloat(curr.quantity_sold || '0'),
    cost: acc.cost + parseFloat(curr.total_cost_price || '0'),
    selling: acc.selling + parseFloat(curr.total_selling_price || '0'),
    discount: acc.discount + parseFloat(curr.total_discount || '0'),
    margin: acc.margin + parseFloat(curr.total_margin || '0')
  }), { qty: 0, cost: 0, selling: 0, discount: 0, margin: 0 });

  const formatLastSale = (isoStr?: string) => {
    if (!isoStr) return '-';
    try {
      const d = new Date(isoStr);
      const now = new Date();
      if (d.toDateString() === now.toDateString()) {
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
      return d.toLocaleDateString([], { day: '2-digit', month: 'short' });
    } catch (e) {
      return '-';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-[1400px] mx-auto p-4 md:p-0">
      {/* PROFESSIONAL HEADER SECTION */}
        <div className="flex flex-col items-center gap-2">
          <h1 className="text-3xl font-light text-slate-800 tracking-tight">Most Sold Items</h1>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={handleExportReport}
            className="h-7 px-4 text-[10px] font-black text-primary uppercase tracking-[0.2em] hover:bg-primary/5 rounded-full border border-primary/10 transition-all"
          >
            Export PDF Report
          </Button>
        </div>

      <div className="w-full space-y-4">
        <Card className="border-slate-200 shadow-xl shadow-slate-200/50 overflow-hidden rounded-xl bg-white">
          <CardContent className="p-0">
            
            {/* UNIQUE HORIZONTAL TOOLBAR */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 px-4 md:px-8 py-6 md:py-8 border-b border-slate-100 bg-white">
              
              {/* DATE RANGE SELECTOR (SHARPSHOP STYLE) */}
              <div className="flex flex-col gap-3 w-full lg:w-auto">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Analysis Period</span>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                  <div className="flex items-center bg-white/50 rounded-lg px-2 flex-1">
                    <Input 
                      type="date" 
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-9 flex-1 bg-transparent border-none text-xs font-bold text-slate-700 focus-visible:ring-0 cursor-pointer min-w-[110px]"
                    />
                    <div className="h-4 w-[1px] bg-slate-200 mx-2 hidden sm:block" />
                    <Input 
                      type="date" 
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="h-9 flex-1 bg-transparent border-none text-xs font-bold text-slate-700 focus-visible:ring-0 cursor-pointer min-w-[110px]"
                    />
                  </div>
                  <Button 
                    onClick={fetchAnalytics}
                    className="h-9 px-4 bg-primary hover:bg-primary/90 text-white rounded-lg shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all active:scale-95 w-full sm:w-auto"
                  >
                    <Search className="h-3 w-3" />
                    <span className="text-[9px] font-black uppercase tracking-widest">Update</span>
                  </Button>
                </div>
              </div>

              {/* STATS & PAGINATION (STANDARD STYLE) */}
              <div className="flex flex-col items-start lg:items-end gap-3 w-full lg:w-auto">
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(1)} disabled={currentPage === 1 || loading}>First</Button>
                  {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
                    const page = i + 1;
                    return (
                      <Button 
                        key={page} 
                        variant={currentPage === page ? 'default' : 'outline'} 
                        size="sm" 
                        className={`h-8 w-8 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500 hover:bg-slate-50'}`}
                        onClick={() => setCurrentPage(page)}
                        disabled={loading}
                      >
                        {page}
                      </Button>
                    );
                  })}
                  <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500 hover:bg-slate-50" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || loading}>Last</Button>
                </div>
                <p className="text-[10px] font-medium text-slate-400">
                  Visualizing <span className="text-slate-900 font-semibold">{safeItems.length}</span> top performing products
                </p>
              </div>
            </div>

            {/* INTEGRATED SEARCH SUB-BAR */}
            <div className="px-4 md:px-8 py-4 bg-slate-50/30 border-b border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative group w-full max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-primary transition-colors" />
                <Input 
                  placeholder="Filter results by product name..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && fetchAnalytics()}
                  className="pl-12 bg-white border-slate-200 h-10 rounded-xl text-xs font-medium focus:ring-primary/10 placeholder:text-slate-300 shadow-sm"
                />
              </div>
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Live Data Analysis</span>
                </div>
              </div>
            </div>
            
            {/* TABLE */}
            <div className="w-full overflow-x-auto">
              <Table className="border-none min-w-[1000px]">
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-b border-slate-200 hover:bg-transparent">
                    <TableHead className="text-[11px] font-semibold text-black h-11 px-3 border-r border-slate-100 uppercase">SN</TableHead>
                    <TableHead className="text-[11px] font-semibold text-black h-11 px-3 border-r border-slate-100 uppercase">Product Name</TableHead>
                    <TableHead className="text-[11px] font-semibold text-black h-11 px-3 border-r border-slate-100 text-left uppercase">Qty Sold</TableHead>
                    <TableHead className="text-[11px] font-semibold text-black h-11 px-3 border-r border-slate-100 text-left uppercase">Total Cost</TableHead>
                    <TableHead className="text-[11px] font-semibold text-black h-11 px-3 border-r border-slate-100 text-left uppercase">Total Sales</TableHead>
                    <TableHead className="text-[11px] font-semibold text-black h-11 px-3 border-r border-slate-100 text-left uppercase">Discount</TableHead>
                    <TableHead className="text-[11px] font-semibold text-black h-11 px-3 border-r border-slate-100 text-left uppercase">Margin</TableHead>
                    <TableHead className="text-[11px] font-semibold text-black h-11 px-3 text-center uppercase">Last Sale</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-20">
                        <div className="flex flex-col items-center gap-3">
                          <Loader2 className="h-6 w-6 animate-spin text-primary opacity-50" />
                          <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Processing Data...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : paginated.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-20">
                        <div className="flex flex-col items-center gap-2">
                          <Package className="h-10 w-10 text-slate-100" />
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">No records found</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginated.map((item, index) => {
                      const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + index + 1;
                      return (
                        <TableRow key={`${item.id}-${index}`} className={`border-b border-slate-100 hover:bg-slate-50/50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/20'}`}>
                          <TableCell className="px-3 py-3 text-black text-xs text-center border-r border-slate-100 font-normal">{rowNum}</TableCell>
                          <TableCell className="px-3 py-3 font-normal text-black text-xs border-r border-slate-100 truncate max-w-[200px]">
                            {item.product_name}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-black text-xs border-r border-slate-100 text-left">
                            {parseFloat(item.quantity_sold || '0').toLocaleString()}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-black text-xs border-r border-slate-100 text-left">
                            ₦{parseFloat(item.total_cost_price || '0').toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-black text-xs border-r border-slate-100 text-left">
                            ₦{parseFloat(item.total_selling_price || '0').toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-black text-xs border-r border-slate-100 text-left italic">
                            -₦{parseFloat(item.total_discount || '0').toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-normal text-black text-xs border-r border-slate-100 text-left">
                            ₦{parseFloat(item.total_margin || '0').toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell className="px-3 py-3 text-black text-xs text-center italic font-normal">
                            {formatLastSale(item.last_sale)}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
                {!loading && safeItems.length > 0 && (
                  <tfoot className="bg-slate-50/80 border-t-2 border-slate-200">
                    <TableRow>
                      <TableCell colSpan={2} className="px-4 py-4 text-[10px] text-slate-500 font-semibold uppercase text-right border-r border-slate-100">Range Totals</TableCell>
                      <TableCell className="px-3 py-4 text-xs text-slate-900 font-normal border-r border-slate-100 text-left">
                        {totals.qty.toLocaleString()}
                      </TableCell>
                      <TableCell className="px-3 py-4 text-xs text-slate-900 font-normal border-r border-slate-100 text-left">
                        ₦{totals.cost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="px-3 py-4 text-xs text-slate-900 font-normal border-r border-slate-100 text-left">
                        ₦{totals.selling.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="px-3 py-4 text-xs text-slate-900 font-normal border-r border-slate-100 text-left italic">
                        -₦{totals.discount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="px-3 py-4 text-xs text-slate-900 font-normal border-r border-slate-100 text-left">
                        ₦{totals.margin.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="px-4 py-4"></TableCell>
                    </TableRow>
                  </tfoot>
                )}
              </Table>
            </div>

            {/* FOOTER PAGINATION */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <div className="hidden sm:block text-[10px] text-slate-400 font-semibold uppercase tracking-widest">
                Showing {paginated.length} of {safeItems.length} records
              </div>
              <div className="flex items-center gap-1 ml-auto">
                <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500" onClick={() => setCurrentPage(1)} disabled={currentPage === 1 || loading}>First</Button>
                {Array.from({ length: Math.min(totalPages, 3) }, (_, i) => {
                  const page = i + 1;
                  return (
                    <Button 
                      key={page} 
                      variant={currentPage === page ? 'default' : 'outline'} 
                      size="sm" 
                      className={`h-8 w-8 p-0 text-xs font-semibold rounded-sm border-slate-200 ${currentPage === page ? 'bg-primary text-white border-primary' : 'text-slate-500'}`}
                      onClick={() => setCurrentPage(page)}
                      disabled={loading}
                    >
                      {page}
                    </Button>
                  );
                })}
                <Button variant="outline" size="sm" className="h-8 px-3 text-[10px] uppercase font-semibold rounded-sm border-slate-200 text-slate-500" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || loading}>Last</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
