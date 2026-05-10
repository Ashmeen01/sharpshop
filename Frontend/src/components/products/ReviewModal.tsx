import { useState } from 'react';
import { Star, MessageSquare, Image as ImageIcon, Video, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { apiCall } from '@/lib/api';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';

interface ReviewModalProps {
  product: { id: number; name: string };
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function ReviewModal({ product, isOpen, onClose, onSuccess }: ReviewModalProps) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!comment.trim()) {
      toast.error('Please write a comment');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiCall('/products/reviews/create/', 'POST', {
        product: product.id,
        rating,
        comment
      });
      toast.success('Thank you for your review!');
      onSuccess?.();
      onClose();
    } catch (error: any) {
      toast.error(error.message || 'Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] rounded-[2rem]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-medium text-primary tracking-tight">Review Product</DialogTitle>
          <DialogDescription className="font-medium text-slate-500">
            Share your experience with <span className="text-primary font-medium">{product.name}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="flex flex-col items-center gap-3">
            <Label className="text-xs font-medium uppercase tracking-widest text-slate-400">Your Rating</Label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`h-8 w-8 cursor-pointer transition-all ${
                    s <= rating ? 'fill-amber-400 text-amber-400 scale-110' : 'text-slate-200'
                  }`}
                  onClick={() => setRating(s)}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="comment" className="text-xs font-medium uppercase tracking-widest text-slate-400">Your Feedback</Label>
            <Textarea
              id="comment"
              placeholder="What did you like or dislike about this product?"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="min-h-[120px] rounded-2xl border-slate-100 focus-visible:ring-primary/20"
            />
          </div>

          {/* Placeholders for Image/Video upload if needed later */}
          <div className="flex gap-4">
             <div className="flex-1 p-3 border border-dashed border-slate-200 rounded-2xl flex flex-col items-center gap-1 cursor-pointer hover:bg-slate-50 transition-colors">
                <ImageIcon className="h-5 w-5 text-slate-400" />
                <span className="text-[10px] font-medium text-slate-400 uppercase">Add Photo</span>
             </div>
             <div className="flex-1 p-3 border border-dashed border-slate-200 rounded-2xl flex flex-col items-center gap-1 cursor-pointer hover:bg-slate-50 transition-colors">
                <Video className="h-5 w-5 text-slate-400" />
                <span className="text-[10px] font-medium text-slate-400 uppercase">Add Video</span>
             </div>
          </div>
        </div>

        <DialogFooter>
          <Button 
            className="w-full h-12 rounded-2xl font-medium uppercase tracking-widest text-xs shadow-lg shadow-primary/20"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Submitting...' : 'Post Review'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
