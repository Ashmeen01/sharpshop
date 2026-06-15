import { useState, useRef, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShoppingCart, MessageCircle, Star, Truck, Shield, ArrowLeft, Minus, Plus, Play, Pause, ThumbsUp, User, CheckCircle, PackagePlus, CheckCircle2 } from 'lucide-react';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useCart } from '@/contexts/CartContext';
import { ProductCard } from '@/components/products/ProductCard';
import { SEO } from '@/components/seo/SEO';
import { Skeleton } from '@/components/ui/skeleton';
import { apiCall } from '@/lib/api';
import { normaliseColorName, colorNameToHex } from '@/lib/colorNames';
import { showToast } from '@/lib/toast';



interface Review {
  id: number;
  user: string;
  rating: number;
  comment: string;
  date: string;
  image?: string;
  video?: string;
}

interface ProductVariant {
  color?: string;
  size?: string;
}

interface ProductVideo {
  video: string;
}

interface ProductType {
  id: number;
  slug?: string;
  name: string;
  description: string;
  brand?: string;
  gtin?: string;
  mpn?: string;
  condition?: string;
  price: number;
  vendor_id: string;
  vendor_name: string;
  category_slug?: string;
  images: (string | { image: string })[];
  videos?: ProductVideo[];
  variants?: ProductVariant[];
  reviews?: Review[];
  discount?: number;
  quantity: number;
  can_review?: boolean;
  features?: string[];
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <div className="flex gap-3 py-4 border-b border-border last:border-0">
      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
        <User className="h-5 w-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm">{review.user}</span>
            <Badge variant="outline" className="text-[10px] h-4 px-1 text-success border-success">
              <CheckCircle className="h-2.5 w-2.5 mr-0.5" />
              Verified Buyer
            </Badge>
          </div>
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map(star => (
              <Star key={star} className={`h-3 w-3 ${star <= review.rating ? 'fill-warning text-warning' : 'text-border'}`} />
            ))}
          </div>
        </div>
        <p className="text-xs text-muted-foreground mb-2">
          {new Date(review.date).toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' })}
        </p>
        <p className="text-sm text-foreground mb-3">{review.comment}</p>
        
        {/* Media Attachments */}
        <div className="flex flex-wrap gap-2 mb-3">
          {review.image && (
            <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-border">
              <img 
                src={review.image} 
                alt="Review attachment" 
                className="w-full h-full object-cover cursor-pointer hover:scale-110 transition-transform"
                onClick={() => window.open(review.image, '_blank')}
              />
            </div>
          )}
          {review.video && (
            <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-border bg-black/5">
              <video 
                src={review.video} 
                className="w-full h-full object-cover"
                controls
              />
            </div>
          )}
        </div>

        <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
          <ThumbsUp className="h-3 w-3" />
          Helpful (0)
        </button>
      </div>
    </div>
  );
}

export default function Product({ hideNavs = false, backLink = '/' }: { hideNavs?: boolean, backLink?: string } = {}) {
  const { slug } = useParams();
  const [product, setProduct] = useState<ProductType | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<ProductType[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [showAllReviews, setShowAllReviews] = useState(false);
  
  // Review Submission State
  const [isReviewing, setIsReviewing] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewImage, setReviewImage] = useState<File | null>(null);
  const [reviewVideo, setReviewVideo] = useState<File | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const { addItem } = useCart();
  const videoRef = useRef<HTMLVideoElement>(null);
  const autoPlayRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const fetchProductData = async () => {
      try {
        const data = await apiCall(`/marketplace/products/public/${slug}/`, 'GET');
        setProduct(data);
        
        if (data.variants && data.variants.length > 0) {
          setSelectedColor(data.variants[0].color || '');
          setSelectedSize(data.variants[0].size || '');
        }

        // Fetch related products by category
        if (data.category_slug) {
          const related = await apiCall(`/marketplace/products/public/?category=${data.category_slug}`, 'GET');
          setRelatedProducts(related.filter((p: ProductType) => p.slug !== data.slug).slice(0, 4));
        }
      } catch (error: unknown) {
        showToast.error('Failed to load product details');
      } finally {
        setLoading(false);
      }
    };
    fetchProductData();
  }, [slug]);

  useEffect(() => {
    if (isAutoPlaying && product?.images?.length > 1) {
      autoPlayRef.current = setInterval(() => {
        setSelectedImage(prev => (prev + 1) % product.images.length);
      }, 3000);
    }
    return () => {
      if (autoPlayRef.current) clearInterval(autoPlayRef.current);
    };
  }, [isAutoPlaying, product]);

  const toggleAutoPlay = () => setIsAutoPlaying(prev => !prev);

  const handleImageClick = (index: number) => {
    setSelectedImage(index);
    setIsAutoPlaying(false);
  };

  const [isAdded, setIsAdded] = useState(false);

  const handleAddToCart = () => {
    if (!product) return;
    
    const hasColors = product.variants?.some((v: ProductVariant) => v.color);
    const hasSizes = product.variants?.some((v: ProductVariant) => v.size);
    if (hasColors && !selectedColor) {
      showToast.warning('Select a Color', 'Please choose a color before adding to cart.');
      return;
    }
    if (hasSizes && !selectedSize) {
      showToast.warning('Select a Size', 'Please choose a size before adding to cart.');
      return;
    }

    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      image: typeof product.images[0] === 'string' ? product.images[0] : product.images[0]?.image || '',
      vendorId: product.vendor_id,
      vendorName: product.vendor_name,
      size: selectedSize || undefined,
      color: selectedColor ? normaliseColorName(selectedColor) : undefined,
    });
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
    showToast.success('Added to Cart! 🛒', `${product.name} has been added to your cart.`);
  };

  const handleWhatsApp = () => {
    if (!product) return;
    
    const hasColors = product.variants?.some((v: ProductVariant) => v.color);
    const hasSizes = product.variants?.some((v: ProductVariant) => v.size);
    if (hasColors && !selectedColor) {
      showToast.warning('Select a Color', 'Please choose a color before contacting the vendor.');
      return;
    }
    if (hasSizes && !selectedSize) {
      showToast.warning('Select a Size', 'Please choose a size before contacting the vendor.');
      return;
    }

    const variantInfo = [];
    if (selectedSize) variantInfo.push(`Size: ${selectedSize}`);
    if (selectedColor) variantInfo.push(`Color: ${selectedColor}`);
    const variantStr = variantInfo.length > 0 ? ` (${variantInfo.join(', ')})` : '';

    const message = `Hi! I'm interested in ${product.name}${variantStr} priced at ₦${product.price.toLocaleString()}. Quantity: ${quantity}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        {!hideNavs && <MasterNavbar />}
        <main className="flex-1 bg-secondary/20 flex items-center justify-center">
          <Skeleton className="h-[600px] w-full max-w-5xl rounded-2xl" />
        </main>
        {!hideNavs && <Footer />}
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col">
        {!hideNavs && <MasterNavbar />}
        <main className="flex-1 flex flex-col items-center justify-center p-8">
          <h2 className="text-2xl font-bold mb-4">Product not found</h2>
          <Link to="/">
            <Button>Back to Marketplace</Button>
          </Link>
        </main>
        {!hideNavs && <Footer />}
      </div>
    );
  }

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const formData = new FormData();
      formData.append('rating', rating.toString());
      formData.append('comment', comment);
      if (reviewImage) formData.append('image', reviewImage);
      if (reviewVideo) formData.append('video', reviewVideo);

      await apiCall(`/marketplace/products/public/${slug}/review/`, 'POST', formData);
      // Refresh product data
      const data = await apiCall(`/marketplace/products/public/${slug}/`, 'GET');
      setProduct(data);
      setIsReviewing(false);
      setComment('');
      setReviewImage(null);
      setReviewVideo(null);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'You must have purchased this item to leave a review.';
      showToast.error('Review Failed', message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const discountedPrice = product.price;
  const averageRating = product.reviews && product.reviews.length > 0 
    ? product.reviews.reduce((sum: number, r: Review) => sum + r.rating, 0) / product.reviews.length
    : 5.0;

  const ratingDistribution = [5, 4, 3, 2, 1].map(star => ({
    star,
    count: product.reviews?.filter((r: Review) => r.rating === star).length || 0,
    percent: product.reviews && product.reviews.length > 0 
      ? (product.reviews.filter((r: Review) => r.rating === star).length / product.reviews.length) * 100 
      : 0,
  }));

  const previewReviews = (product.reviews || []).slice(0, 3);

  const getCorrectVideoUrl = (url: string) => {
    if (!url) return '';
    let fixedUrl = url;
    if (url.includes('cloudinary.com')) {
      fixedUrl = url.replace('/image/upload/', '/video/upload/');
      // Add .mp4 extension if it's missing a dot in the filename part
      const lastPart = fixedUrl.split('/').pop() || '';
      if (!lastPart.includes('.')) {
        fixedUrl += '.mp4';
      }
    }
    return fixedUrl;
  };

  return (
    <div className="min-h-screen flex flex-col">
      {product && (
        <SEO 
          title={`${product.name} | Starnoor`}
          description={product.description?.substring(0, 160)}
          canonicalUrl={`/product/${product.slug}`}
          ogImage={typeof product.images[0] === 'string' ? product.images[0] : product.images[0]?.image}
          ogType="product"
          structuredData={{
            "@context": "https://schema.org/",
            "@type": "Product",
            "name": product.name,
            "image": typeof product.images[0] === 'string' ? product.images[0] : product.images[0]?.image,
            "description": product.description,
            "sku": product.mpn,
            "mpn": product.mpn,
            "brand": {
              "@type": "Brand",
              "name": product.brand || product.vendor_name
            },
            "offers": {
              "@type": "Offer",
              "url": `https://starnoor.com/product/${product.slug}`,
              "priceCurrency": "NGN",
              "price": product.price,
              "itemCondition": product.condition === 'new' ? "https://schema.org/NewCondition" : "https://schema.org/UsedCondition",
              "availability": product.quantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
              "seller": {
                "@type": "Organization",
                "name": product.vendor_name
              }
            }
          }}
        />
      )}
      {!hideNavs && <MasterNavbar />}
      <main className="flex-1 bg-secondary/20">
        <div className="container-main py-8">
          <Link to={backLink} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
            <ArrowLeft className="h-4 w-4" />
            Back to products
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10">
            {/* Image/Video Showcase */}
            <div className="space-y-3 w-full min-w-0">
              <div className="relative w-full aspect-square sm:aspect-[4/3] lg:aspect-square max-h-[480px] rounded-2xl overflow-hidden bg-card border border-border group">
                {product.discount && product.discount > 0 && (
                  <Badge className="absolute top-4 left-4 bg-destructive z-10 font-bold px-3 py-1 shadow-lg border-none">
                    -{product.discount}% OFF
                  </Badge>
                )}
                {product.quantity !== undefined && (
                  <Badge className="absolute top-4 right-4 bg-orange-500 z-10 font-bold px-3 py-1 border-none shadow-lg text-white">
                    {product.quantity} left
                  </Badge>
                )}
                {product.images.map((img, index) => (
                  <img
                    key={index}
                    src={typeof img === 'string' ? img : img.image}
                    alt={index === 0 ? product.name : ''}
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-in-out ${
                      selectedImage === index ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
                    }`}
                  />
                ))}

                {!product.images || product.images.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-100">
                    <PackagePlus className="h-10 w-10 text-muted-foreground/30" />
                  </div>
                )}

                {isAutoPlaying && (
                  <div className="absolute bottom-0 left-0 right-0 flex gap-1 p-2">
                    {product.images.map((_, index) => (
                      <div key={index} className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            index < selectedImage ? 'bg-white w-full'
                              : index === selectedImage ? 'bg-white animate-[progress_2s_linear_forwards]'
                              : 'bg-transparent w-0'
                          }`}
                          style={index === selectedImage ? { animation: 'progress 2s linear forwards' } : {}}
                        />
                      </div>
                    ))}
                  </div>
                )}

                <button
                  onClick={toggleAutoPlay}
                  className="absolute top-3 right-3 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  {isAutoPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-white" />}
                </button>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                {product.images.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => handleImageClick(index)}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                      selectedImage === index
                        ? 'border-primary ring-2 ring-primary/20'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <img src={typeof img === 'string' ? img : img.image} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
                {/* Removed video thumbnail as requested */}
              </div>
            </div>

            {/* Details */}
            <div className="min-w-0">
              <div className="mb-4">
                <Link to={`/shop/${product.vendor_id}`} className="text-sm text-primary hover:underline">
                  {product.vendor_name}
                </Link>
                {product.discount && (
                  <Badge className="ml-2 bg-destructive">-{product.discount}%</Badge>
                )}
              </div>

              <h1 className="text-3xl font-bold mb-4">{product.name}</h1>

              <div className="flex items-center gap-4 mb-6">
                <div className="flex items-center gap-1">
                  <Star className="h-5 w-5 fill-warning text-warning" />
                  <span className="font-medium">{averageRating}</span>
                  <span className="text-muted-foreground">({product.reviews?.length || 0} reviews)</span>
                </div>
                {product.quantity > 0 && (
                  <Badge variant="outline" className="text-success border-success">In Stock</Badge>
                )}
              </div>

              <div className="flex items-baseline gap-3 mb-2">
                <span className="text-4xl font-bold">₦{discountedPrice.toLocaleString()}</span>
                {product.discount && (
                  <span className="text-xl text-muted-foreground line-through">
                    ₦{product.price.toLocaleString()}
                  </span>
                )}
              </div>

              {/* Video Link - Always Visible */}
              <button 
                onClick={() => setIsVideoModalOpen(true)}
                className="mb-6 flex items-center gap-2 text-primary font-bold hover:text-primary/80 transition-colors group"
              >
                <div className="bg-primary/10 p-2 rounded-full group-hover:bg-primary/20 transition-colors">
                  <Play className="h-4 w-4 fill-primary" />
                </div>
                <span className="text-sm uppercase tracking-wider underline-offset-4 group-hover:underline">
                  {product.videos && product.videos.length > 0 ? 'Watch Product Video' : 'View Image Presentation'}
                </span>
              </button>

              <p className="text-muted-foreground mb-6">{product.description}</p>

              {/* Color Selection (if variants exist) */}
              {product.variants?.some((v: ProductVariant) => v.color) && (
                <div className="mb-6">
                  <span className="font-medium text-sm mb-2 block">
                    Color: <span className="text-muted-foreground">{normaliseColorName(selectedColor)}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    {Array.from(new Set(product.variants?.map((v: ProductVariant) => normaliseColorName(v.color || '')) || [])).filter(Boolean).map((colorName: string) => (
                      <button
                        key={colorName}
                        onClick={() => setSelectedColor(colorName)}
                        className={`w-9 h-9 rounded-full border-2 transition-all flex items-center justify-center ${
                          normaliseColorName(selectedColor) === colorName
                            ? 'border-primary ring-2 ring-primary/20 scale-110'
                            : 'border-border hover:border-primary/50'
                        }`}
                        style={{ backgroundColor: colorNameToHex(colorName) }}
                        title={colorName}
                      >
                        {normaliseColorName(selectedColor) === colorName && (
                          <CheckCircle className={`h-4 w-4 ${colorName === 'White' || colorName === 'Floral White' || colorName === 'Beige' ? 'text-foreground' : 'text-white'}`} />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size Selection (if variants exist) */}
              {product.variants?.some((v: ProductVariant) => v.size) && (
                <div className="mb-6">
                  <span className="font-medium text-sm mb-2 block">Size: <span className="text-muted-foreground">{selectedSize || 'Select size'}</span></span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {Array.from(new Set(product.variants?.map((v: ProductVariant) => v.size) || [])).filter(Boolean).map((size: string) => (
                      <button
                        key={size}
                        onClick={() => setSelectedSize(size)}
                        className={`h-8 sm:h-10 min-w-[2rem] sm:min-w-[2.5rem] px-2 sm:px-3 rounded-md sm:rounded-lg border text-xs sm:text-sm font-medium transition-all ${
                          selectedSize === size
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-card hover:border-primary/50'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div className="flex items-center gap-4 mb-6">
                <span className="font-medium">Quantity:</span>
                <div className="flex items-center border border-border rounded-lg">
                  <Button variant="ghost" size="icon" onClick={() => setQuantity(Math.max(1, quantity - 1))}>
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="w-12 text-center font-medium">{quantity}</span>
                  <Button variant="ghost" size="icon" onClick={() => setQuantity(quantity + 1)}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap sm:flex-nowrap gap-3 mb-8">
                <Button 
                  size="lg" 
                  className={`flex-1 transition-all duration-300 ${isAdded ? 'bg-success hover:bg-success text-white' : ''}`} 
                  onClick={handleAddToCart}
                  disabled={isAdded}
                >
                  {isAdded ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 mr-2" />
                      Added to Cart
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="h-5 w-5 mr-2" />
                      Add to Cart
                    </>
                  )}
                </Button>
                <Button size="lg" variant="whatsapp" className="flex-1" onClick={handleWhatsApp}>
                  <MessageCircle className="h-5 w-5 mr-2" />
                  Buy via WhatsApp
                </Button>
              </div>

              {/* Trust badges */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-card rounded-xl border border-border">
                <div className="flex items-center gap-3">
                  <Truck className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm font-medium">Fast Delivery</p>
                    <p className="text-xs text-muted-foreground">2-5 business days</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Shield className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm font-medium">Secure Payment</p>
                    <p className="text-xs text-muted-foreground">100% protected</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-12 overflow-hidden w-full">
            <Tabs defaultValue="reviews">
              <div className="w-full overflow-x-auto pb-2 -mb-2">
                <TabsList className="min-w-max w-full justify-start sm:w-auto">
                  <TabsTrigger value="features">Features</TabsTrigger>
                  <TabsTrigger value="reviews">Reviews ({product.reviews?.length || 0})</TabsTrigger>
                  <TabsTrigger value="shipping">Shipping</TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="features" className="mt-6">
                <div className="bg-card rounded-xl border border-border p-6">
                  <h3 className="font-semibold mb-4">Product Information</h3>
                  <div className="text-muted-foreground whitespace-pre-wrap mb-6">
                    {product.description}
                  </div>
                  {product.features && product.features.length > 0 && (
                    <>
                      <h3 className="font-semibold mb-4">Key Features</h3>
                      <ul className="grid sm:grid-cols-2 gap-3">
                        {product.features.map((feature: string, index: number) => (
                          <li key={index} className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-primary"></div>
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              </TabsContent>
              <TabsContent value="reviews" className="mt-6">
                <div className="space-y-4">
                  {/* Rating Summary - compact */}
                  <div className="bg-card rounded-xl border border-border p-4">
                    <div className="flex flex-col sm:flex-row items-center gap-6">
                      <div className="text-center">
                        <div className="text-4xl font-bold">{averageRating.toFixed(1)}</div>
                        <div className="flex items-center justify-center gap-0.5 mb-0.5">
                          {[1, 2, 3, 4, 5].map(star => (
                            <Star key={star} className={`h-4 w-4 ${star <= Math.round(averageRating) ? 'fill-warning text-warning' : 'text-border'}`} />
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">{product.reviews?.length || 0} reviews</p>
                      </div>
                      <div className="flex-1 w-full space-y-1">
                        {ratingDistribution.map(({ star, count, percent }) => (
                          <div key={star} className="flex items-center gap-2 text-xs">
                            <span className="w-3">{star}</span>
                            <Star className="h-3 w-3 fill-warning text-warning" />
                            <div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden">
                              <div className="h-full rounded-full bg-warning transition-all" style={{ width: `${percent}%` }} />
                            </div>
                            <span className="w-8 text-right text-muted-foreground">{count}</span>
                          </div>
                        ))}
                      </div>
                      {product.can_review && (
                        <Button onClick={() => setIsReviewing(true)}>Rate Product</Button>
                      )}
                    </div>
                  </div>

                  {/* Review Form */}
                  {isReviewing && (
                    <form onSubmit={handleSubmitReview} className="bg-card rounded-xl border-2 border-primary/20 p-6 space-y-4 animate-in fade-in slide-in-from-top-4">
                      <h3 className="font-bold">Write a Review</h3>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">Rating:</span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map(s => (
                            <Star
                              key={s}
                              className={`h-6 w-6 cursor-pointer transition-colors ${s <= rating ? 'fill-warning text-warning' : 'text-border hover:text-warning/50'}`}
                              onClick={() => setRating(s)}
                            />
                          ))}
                        </div>
                      </div>
                      <textarea
                        className="w-full min-h-[100px] p-3 rounded-lg bg-secondary/50 border border-border text-sm focus:ring-2 focus:ring-primary focus:outline-none"
                        placeholder="Share your experience with this product..."
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        required
                      />
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-muted-foreground">Add Photo (optional)</label>
                          <input 
                            type="file" 
                            accept="image/*" 
                            onChange={(e) => setReviewImage(e.target.files?.[0] || null)}
                            className="text-xs block w-full text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-muted-foreground">Add Video (optional)</label>
                          <input 
                            type="file" 
                            accept="video/*" 
                            onChange={(e) => setReviewVideo(e.target.files?.[0] || null)}
                            className="text-xs block w-full text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-3 pt-2">
                        <Button type="button" variant="ghost" onClick={() => setIsReviewing(false)}>Cancel</Button>
                        <Button type="submit" disabled={submittingReview}>
                          {submittingReview ? 'Submitting...' : 'Post Review'}
                        </Button>
                      </div>
                    </form>
                  )}

                  {/* Review notice */}
                  {!product.can_review && (
                    <div className="bg-accent/50 rounded-lg p-3 text-xs text-muted-foreground flex items-center gap-2">
                      <CheckCircle className="h-3.5 w-3.5 text-primary shrink-0" />
                      Only verified buyers who have completed their order can leave a review.
                    </div>
                  )}

                  {/* Show 2-3 reviews */}
                  <div className="bg-card rounded-xl border border-border px-4">
                    {previewReviews.map((review) => (
                      <ReviewCard key={review.id} review={review} />
                    ))}
                    {previewReviews.length === 0 && (
                      <div className="py-10 text-center text-muted-foreground italic text-sm">
                        No reviews yet. Be the first to review!
                      </div>
                    )}
                  </div>

                  {product.reviews?.length > 3 && (
                    <Button variant="outline" className="w-full" onClick={() => setShowAllReviews(true)}>
                      View All {product.reviews.length} Reviews
                    </Button>
                  )}
                </div>
              </TabsContent>
              <TabsContent value="shipping" className="mt-6">
                <div className="bg-card rounded-xl border border-border p-6">
                  <h3 className="font-semibold mb-4">Shipping Information</h3>
                  <ul className="space-y-2 text-muted-foreground">
                    <li>• Standard delivery: 3-5 business days</li>
                    <li>• Express delivery: 1-2 business days</li>
                    <li>• Free shipping on orders above ₦50,000</li>
                    <li>• Track your order via your order dashboard</li>
                  </ul>
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* Related Products */}
          <div className="mt-12 mb-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold">Related Products</h2>
                <p className="text-sm text-muted-foreground">You might also like these</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {relatedProducts.map(p => (
                <ProductCard 
                  key={p.id} 
                  {...p} 
                  image={typeof p.images[0] === 'string' ? p.images[0] : p.images[0]?.image}
                  vendorId={p.vendor_id}
                  vendorName={p.vendor_name}
                  showCart={true} 
                />
              ))}
            </div>
          </div>
        </div>
      </main>
      {!hideNavs && <Footer />}

      {/* Video / Presentation Modal */}
      <Dialog open={isVideoModalOpen} onOpenChange={setIsVideoModalOpen}>
        <DialogContent className="max-w-3xl p-0 overflow-hidden bg-black border-none">
          {product.videos && product.videos.length > 0 ? (
            <div className="relative aspect-video flex items-center justify-center bg-black">
              <video 
                key={product.videos[0].video}
                className="w-full max-h-full"
                controls 
                autoPlay
                playsInline
              >
                <source src={getCorrectVideoUrl(product.videos[0].video)} type="video/mp4" />
                <source src={getCorrectVideoUrl(product.videos[0].video)} type="video/webm" />
                <source src={getCorrectVideoUrl(product.videos[0].video)} type="video/quicktime" />
                Your browser does not support the video tag.
              </video>
            </div>
          ) : (
            <div className="relative aspect-video bg-black flex items-center justify-center">
               <div className="absolute inset-0">
                  {product.images.map((img: string | { image: string }, index: number) => (
                    <img
                      key={index}
                      src={typeof img === 'string' ? img : img.image}
                      className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-1000 ${
                        selectedImage === index ? 'opacity-100' : 'opacity-0'
                      }`}
                      alt=""
                    />
                  ))}
               </div>
               <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
                  <span className="text-[10px] font-black uppercase tracking-widest text-white/80">Image Presentation</span>
                  <div className="flex gap-1.5">
                    {product.images.map((_: unknown, index: number) => (
                      <div 
                        key={index} 
                        className={`h-1 rounded-full transition-all duration-300 ${
                          selectedImage === index ? 'w-6 bg-primary' : 'w-1 bg-white/30'
                        }`} 
                      />
                    ))}
                  </div>
               </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* All Reviews Modal */}
      <Dialog open={showAllReviews} onOpenChange={setShowAllReviews}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>All Reviews ({product.reviews?.length || 0})</DialogTitle>
          </DialogHeader>
          <div className="divide-y divide-border">
            {product.reviews?.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
