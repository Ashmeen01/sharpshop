import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, MessageCircle, Play, Check, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useCart } from '@/contexts/CartContext';
import { cn } from '@/lib/utils';

interface ProductCardProps {
  id: string | number;
  slug?: string;
  name: string;
  price: number;
  image: string;
  vendorId: string | number;
  vendorName: string;
  isPremium?: boolean;
  discount?: number;
  showCart?: boolean;
  video?: string; // MP4 URL for future use
  previewImages?: string[]; // Multiple images to cycle through like a gif
  quantity?: number;
  shopSlug?: string; // If provided, routes to SubMarketplace product page
  rating?: number;
  reviewsCount?: number;
}

export function ProductCard({
  id,
  slug,
  name,
  price,
  image,
  vendorId,
  vendorName,
  isPremium = false,
  discount,
  showCart = true,
  video,
  previewImages,
  quantity,
  shopSlug,
  rating,
  reviewsCount,
}: ProductCardProps) {
  const { addItem } = useCart();
  const [isHovered, setIsHovered] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const images = previewImages && previewImages.length > 0 ? previewImages : [image];
  const discountedPrice = discount ? price * (1 - discount / 100) : price;

  // Cycle through images on hover (Temu-style gif effect)
  useEffect(() => {
    if (isHovered && !video && images.length > 1) {
      setCurrentImageIndex(0);
      intervalRef.current = setInterval(() => {
        setCurrentImageIndex(prev => (prev + 1) % images.length);
      }, 800); // Switch image every 800ms for 3-5 sec loop feel
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setCurrentImageIndex(0);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isHovered, video, images.length]);

  // Reset video playback state when hover state is false
  useEffect(() => {
    if (!isHovered) {
      setIsVideoPlaying(false);
    }
  }, [isHovered]);

  // Preload hover preview images on mount/images change to eliminate image display delay
  useEffect(() => {
    if (images && images.length > 1) {
      images.forEach(src => {
        if (src) {
          const img = new window.Image();
          img.src = src;
        }
      });
    }
  }, [images]);

  const [isAdded, setIsAdded] = useState(false);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    addItem({ id, name, price: discountedPrice, image, vendorId, vendorName });
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const handleWhatsApp = (e: React.MouseEvent) => {
    e.preventDefault();
    const message = `Hi! I'm interested in ${name} priced at ₦${discountedPrice.toLocaleString()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <Card className="group overflow-hidden card-hover border-border/50">
      <Link to={shopSlug ? `/shop/${shopSlug}/product/${slug || id}` : `/product/${slug || id}`}>
        <div
          className="relative aspect-square overflow-hidden bg-secondary"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Eagerly rendered image with no key to prevent unmount flashes */}
          <img
            src={images[currentImageIndex]}
            alt={currentImageIndex === 0 ? name : ''}
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ${
              isHovered && !video ? 'scale-110' : 'scale-100'
            }`}
          />

          {/* Video overlay (when MP4 is available and card is hovered) */}
          {video && isHovered && (
            <video
              ref={videoRef}
              src={video}
              muted
              loop
              playsInline
              autoPlay
              onPlay={() => setIsVideoPlaying(true)}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                isVideoPlaying ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}

          {/* Play indicator */}
          {(images.length > 1 || video) && (
            <div className={`absolute bottom-2 right-2 bg-black/60 text-white rounded-full p-1 transition-opacity duration-200 ${isHovered ? 'opacity-0' : 'opacity-80'}`}>
              <Play className="h-3 w-3 fill-white" />
            </div>
          )}

          {/* Image dots indicator */}
          {isHovered && images.length > 1 && !video && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
              {images.map((_, index) => (
                <div
                  key={index}
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-200 ${
                    currentImageIndex === index ? 'bg-white w-3' : 'bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}

          {discount > 0 && (
            <Badge className="absolute top-2 left-2 bg-destructive z-10 shadow-sm border-none font-medium">
              -{discount}%
            </Badge>
          )}
          {quantity !== undefined && (
            <Badge className="absolute top-2 right-2 bg-orange-500 z-10 shadow-sm border-none font-medium">
              {quantity} left
            </Badge>
          )}
        </div>
        <CardContent className="p-4">
          <p className="text-xs text-muted-foreground mb-1">{vendorName}</p>
          <h3 className="font-medium text-sm line-clamp-2 mb-1 group-hover:text-primary transition-colors">
            {name}
          </h3>
          
          {/* Star Rating Display */}
          {rating !== undefined && rating > 0 && (
            <div className="flex items-center gap-1 mb-2">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={cn(
                      "h-3.5 w-3.5",
                      i < Math.round(rating)
                        ? "fill-warning text-warning"
                        : "text-muted-foreground/30"
                    )}
                  />
                ))}
              </div>
              <span className="text-xs font-semibold text-foreground/85">{rating.toFixed(1)}</span>
              {reviewsCount !== undefined && reviewsCount > 0 && (
                <span className="text-[10px] text-muted-foreground">({reviewsCount})</span>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 mb-3">
            <span className="font-medium text-lg">₦{discountedPrice.toLocaleString()}</span>
            {discount > 0 && (
              <span className="text-sm text-muted-foreground line-through">
                ₦{price.toLocaleString()}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            {showCart && (
              <Button 
                size="sm" 
                className={`flex-1 transition-all duration-300 ${isAdded ? 'bg-success hover:bg-success text-white' : ''}`} 
                onClick={handleAddToCart}
                disabled={isAdded}
              >
                {isAdded ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <>
                    <ShoppingCart className="h-4 w-4 mr-1" />
                    Add
                  </>
                )}
              </Button>
            )}
            <Button
              size="sm"
              variant="whatsapp"
              className={showCart ? '' : 'flex-1'}
              onClick={handleWhatsApp}
            >
              <MessageCircle className="h-4 w-4" />
              {!showCart && <span className="ml-1">Buy via WhatsApp</span>}
            </Button>
          </div>
        </CardContent>
      </Link>
    </Card>
  );
}
