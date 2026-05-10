import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, History, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { apiCall } from '@/lib/api';
import { toast } from 'sonner';

interface ShelfItem {
  id: number;
  product_name: string;
  product_code: string;
}

interface AdjustmentRecord {
  id: number;
  previous_quantity: string;
  new_quantity: string;
  adjusted_by_name: string;
  note: string;
  created_at: string;
}

export default function ShelfItemHistory() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [shelfItem, setShelfItem] = useState<ShelfItem | null>(null);
  const [history, setHistory] = useState<AdjustmentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch shelf item details first to get the name
        const item = await apiCall(`/inventory/shelf-items/${id}/`);
        setShelfItem(item);
        
        // Fetch history
        const data = await apiCall(`/inventory/shelf-items/${id}/history/`);
        setHistory(data);
      } catch (err) {
        toast.error('Failed to load adjustment history');
        navigate(-1);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, navigate]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => navigate(-1)} 
            className="h-10 w-10 border-slate-200 text-slate-500 hover:bg-slate-50 rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-primary tracking-tight uppercase">
              Adjustment History
            </h1>
            <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider mt-1">
              {shelfItem ? `${shelfItem.product_name} (${shelfItem.product_code})` : 'Loading item details...'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()} className="h-9 px-4 text-[11px] font-bold uppercase tracking-widest border-slate-200">
            Print History
          </Button>
        </div>
      </div>

      <Card className="border border-border/50 shadow-sm bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-border/50 py-4 px-6">
          <CardTitle className="text-sm font-bold text-primary uppercase tracking-widest flex items-center gap-2">
            <History className="h-4 w-4" /> Full Adjustment Ledger
          </CardTitle>
          <CardDescription className="text-xs text-slate-500 uppercase tracking-wider">
            Detailed record of stock movements and manual adjustments from batches.
          </CardDescription>
        </CardHeader>
        
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/20 border-b border-border/60">
                <TableHead className="font-bold text-slate-600 uppercase text-[10px] px-6 py-4 border-r border-border/30 w-16 text-center">SN</TableHead>
                <TableHead className="font-bold text-slate-600 uppercase text-[10px] px-6 py-4 border-r border-border/30">Date & Time</TableHead>
                <TableHead className="font-bold text-slate-600 uppercase text-[10px] px-6 py-4 border-r border-border/30 text-center">Previous Qty (Batch)</TableHead>
                <TableHead className="font-bold text-slate-600 uppercase text-[10px] px-6 py-4 border-r border-border/30 text-center">New Qty (Batch)</TableHead>
                <TableHead className="font-bold text-slate-600 uppercase text-[10px] px-6 py-4 border-r border-border/30">Adjusted By</TableHead>
                <TableHead className="font-bold text-slate-600 uppercase text-[10px] px-6 py-4">Reason / Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-20 text-center">
                    <div className="flex justify-center">
                      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
                    </div>
                  </TableCell>
                </TableRow>
              ) : history.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-20 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Search className="h-10 w-10 text-muted-foreground/20" />
                      <span className="text-sm text-muted-foreground italic">No adjustment records found for this item.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                history.map((record, idx) => (
                  <TableRow key={record.id} className="hover:bg-slate-50/50 transition-colors border-b border-border/30">
                    <TableCell className="px-6 py-4 text-center border-r border-border/20 text-[11px] text-slate-400 font-bold">{idx + 1}</TableCell>
                    <TableCell className="px-6 py-4 text-slate-900 font-medium text-xs border-r border-border/20">
                      {new Date(record.created_at).toLocaleString('en-GB', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                      })}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-center border-r border-border/20 font-bold text-xs text-black">
                      {parseFloat(record.previous_quantity).toFixed(2)}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-center border-r border-border/20 font-bold text-xs text-black">
                      {parseFloat(record.new_quantity).toFixed(2)}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-slate-700 font-semibold text-[11px] border-r border-border/20 uppercase tracking-tight">
                      {record.adjusted_by_name || 'System'}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-slate-600 text-[11px] italic">
                      {record.note || '-'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      <div className="flex justify-center py-10">
        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
          End of Adjustment History Ledger
        </p>
      </div>
    </div>
  );
}
