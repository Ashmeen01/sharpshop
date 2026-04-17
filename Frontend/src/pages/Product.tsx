import { useState, useRef, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShoppingCart, MessageCircle, Star, Truck, Shield, ArrowLeft, Minus, Plus, Play, Pause, ThumbsUp, User, CheckCircle } from 'lucide-react';
import { MasterNavbar } from '@/components/layout/MasterNavbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useCart } from '@/contexts/CartContext';
import { ProductCard } from '@/components/products/ProductCard';

const product = {
  id: '1',
  name: 'Wireless Bluetooth Headphones Pro',
  price: 45000,
  discount: 15,
  category: 'electronics',
  images: [
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=600&fit=crop',
    'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=600&h=600&fit=crop',
    'https://images.unsplash.com/photo-1524678606370-a47ad25cb82a?w=600&h=600&fit=crop',
    'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=600&h=600&fit=crop',
    'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=600&h=600&fit=crop',
  ],
  video: '',
  vendorId: 'sharpshop',
  vendorName: 'SharpShop',
  rating: 4.8,
  reviews: 156,
  description: 'Experience premium audio quality with our Wireless Bluetooth Headphones Pro. Featuring active noise cancellation, 40-hour battery life, and ultra-comfortable memory foam ear cushions.',
  features: [
    'Active Noise Cancellation',
    '40-hour battery life',
    'Quick charge: 10 min = 3 hours',
    'Foldable design',
    'Premium memory foam cushions',
    'Bluetooth 5.2',
  ],
  inStock: true,
  availableColors: [
    { name: 'Black', hex: '#1a1a1a' },
    { name: 'White', hex: '#f5f5f5' },
    { name: 'Navy Blue', hex: '#1e3a5f' },
    { name: 'Rose Gold', hex: '#b76e79' },
  ],
  availableSizes: ['S', 'M', 'L', 'XL'],
};

const mockReviews = [
  { id: '1', user: 'Amina O.', rating: 5, date: '2026-03-15', comment: 'Amazing sound quality! The noise cancellation is top notch. Highly recommend for anyone who loves music.', verified: true, helpful: 23 },
  { id: '2', user: 'Chidi E.', rating: 4, date: '2026-03-10', comment: 'Great headphones for the price. Battery life is impressive. Only wish the ear cushions were a bit softer.', verified: true, helpful: 15 },
  { id: '3', user: 'Fatima B.', rating: 5, date: '2026-02-28', comment: 'Best purchase I have made this year! Perfect for my daily commute. The Bluetooth connection is very stable.', verified: true, helpful: 31 },
  { id: '4', user: 'Emeka N.', rating: 4, date: '2026-02-20', comment: 'Solid build quality and comfortable to wear for long hours. The foldable design makes it easy to carry around.', verified: false, helpful: 8 },
  { id: '5', user: 'Hauwa M.', rating: 5, date: '2026-02-15', comment: 'Exceeded my expectations! The quick charge feature is a lifesaver. 10 minutes gives you 3 hours of play.', verified: true, helpful: 19 },
  { id: '6', user: 'Tunde A.', rating: 5, date: '2026-02-10', comment: 'Perfect for work calls and music. The microphone quality is excellent too.', verified: true, helpful: 12 },
  { id: '7', user: 'Ngozi I.', rating: 3, date: '2026-02-05', comment: 'Good product overall but the case could be better quality. Sound is great though.', verified: true, helpful: 6 },
];

const relatedProducts = [
  { id: '10', name: 'Noise Cancelling Earbuds', price: 32000, image: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=400&h=400&fit=crop', vendorId: 'sharpshop', vendorName: 'SharpShop', isPremium: false, discount: 10 },
  { id: '11', name: 'Premium Speaker System', price: 55000, image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400&h=400&fit=crop', vendorId: 'sharpshop', vendorName: 'SharpShop', isPremium: false },
  { id: '12', name: 'Wireless Charging Pad', price: 8500, image: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=400&h=400&fit=crop', vendorId: 'sharpshop', vendorName: 'SharpShop', isPremium: false },
  { id: '13', name: 'USB-C Audio Adapter', price: 5000, image: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop', vendorId: 'sharpshop', vendorName: 'SharpShop', isPremium: false, discount: 20 },
];

function ReviewCard({ review }: { review: typeof mockReviews[0] }) {
  return (
    <div className="flex gap-3 py-3 border-b border-border last:border-0">
      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
        <User className="h-4 w-4 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm">{review.user}</span>
            {review.verified && (
              <Badge variant="outline" className="text-[10px] h-4 px-1 text-success border-success">
                <CheckCircle className="h-2.5 w-2.5 mr-0.5" />
                Verified
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map(star => (
              <Star key={star} className={`h-3 w-3 ${star <= review.rating ? 'fill-warning text-warning' : 'text-border'}`} />
            ))}
          </div>
        </div>
        <p className="text-xs text-muted-foreground mb-1">{new Date(review.date).toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' })}</p>
        <p className="text-sm text-muted-foreground">{review.comment}</p>
        <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors mt-1">
          <ThumbsUp className="h-3 w-3" />
          Helpful ({review.helpful})
        </button>
      </div>
    </div>
  );
}

export default function Product() {
  const { id } = useParams();
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isVideoMode, setIsVideoMode] = useState(false);
  const [selectedColor, setSelectedColor] = useState(product.availableColors[0]?.name || '');
  const [selectedSize, setSelectedSize] = useState('');
  const [showAllReviews, setShowAllReviews] = useState(false);
  const { addItem } = useCart();
  const videoRef = useRef<HTMLVideoElement>(null);
  const autoPlayRef = useRef<NodeJS.Timeout | null>(null);

  const discountedPrice = product.discount
    ? product.price * (1 - product.discount / 100)
    : product.price;

  useEffect(() => {
    if (isAutoPlaying && !isVideoMode && product.images.length > 1) {
      autoPlayRef.current = setInterval(() => {
        setSelectedImage(prev => (prev + 1) % product.images.length);
      }, 2000);
    }
    return () => {
      if (autoPlayRef.current) clearInterval(autoPlayRef.current);
    };
  }, [isAutoPlaying, isVideoMode]);

  const toggleAutoPlay = () => setIsAutoPlaying(prev => !prev);

  const handleImageClick = (index: number) => {
    setSelectedImage(index);
    setIsAutoPlaying(false);
    setIsVideoMode(false);
  };

  const handleVideoPlay = () => {
    setIsVideoMode(true);
    setIsAutoPlaying(false);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play();
    }
  };

  const handleAddToCart = () => {
    for (let i = 0; i < quantity; i++) {
      addItem({
        id: product.id,
        name: product.name,
        price: discountedPrice,
        image: product.images[0],
        vendorId: product.vendorId,
        vendorName: product.vendorName,
      });
    }
  };

  const handleWhatsApp = () => {
    const message = `Hi! I'm interested in ${product.name} priced at ₦${discountedPrice.toLocaleString()}. Quantity: ${quantity}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  };

  const averageRating = mockReviews.reduce((sum, r) => sum + r.rating, 0) / mockReviews.length;
  const ratingDistribution = [5, 4, 3, 2, 1].map(star => ({
    star,
    count: mockReviews.filter(r => r.rating === star).length,
    percent: (mockReviews.filter(r => r.rating === star).length / mockReviews.length) * 100,
  }));

  const previewReviews = mockReviews.slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col">
      <MasterNavbar />
      <main className="flex-1 bg-secondary/20">
        <div className="container-main py-8">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
            <ArrowLeft className="h-4 w-4" />
            Back to products
          </Link>

          <div className="grid lg:grid-cols-2 gap-10">
            {/* Image/Video Showcase */}
            <div className="space-y-4">
              <div className="relative aspect-square rounded-2xl overflow-hidden bg-card border border-border group">
                {!isVideoMode && product.images.map((img, index) => (
                  <img
                    key={index}
                    src={img}
                    alt={index === 0 ? product.name : ''}
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-in-out ${
                      selectedImage === index ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
                    }`}
                  />
                ))}

                {isVideoMode && product.video && (
                  <video
                    ref={videoRef}
                    src={product.video}
                    className="w-full h-full object-cover"
                    controls
                    autoPlay
                    onEnded={() => { setIsVideoMode(false); setIsAutoPlaying(true); }}
                  />
                )}

                {isAutoPlaying && !isVideoMode && (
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

                {isAutoPlaying && !isVideoMode && (
                  <div className="absolute top-3 left-3 bg-destructive text-white text-xs font-bold px-2 py-1 rounded-md flex items-center gap-1">
                    <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    LIVE PREVIEW
                  </div>
                )}
              </div>

              <div className="grid grid-cols-5 gap-2">
                {product.images.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => handleImageClick(index)}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                      selectedImage === index && !isVideoMode
                        ? 'border-primary ring-2 ring-primary/20'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
                {product.video && (
                  <button
                    onClick={handleVideoPlay}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-all relative ${
                      isVideoMode ? 'border-primary ring-2 ring-primary/20' : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <img src={product.images[0]} alt="" className="w-full h-full object-cover opacity-60" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Play className="h-6 w-6 text-white fill-white drop-shadow-lg" />
                    </div>
                  </button>
                )}
              </div>
            </div>

            {/* Details */}
            <div>
              <div className="mb-4">
                <Link to={`/shop/${product.vendorId}`} className="text-sm text-primary hover:underline">
                  {product.vendorName}
                </Link>
                {product.discount && (
                  <Badge className="ml-2 bg-destructive">-{product.discount}%</Badge>
                )}
              </div>

              <h1 className="text-3xl font-bold mb-4">{product.name}</h1>

              <div className="flex items-center gap-4 mb-6">
                <div className="flex items-center gap-1">
                  <Star className="h-5 w-5 fill-warning text-warning" />
                  <span className="font-medium">{product.rating}</span>
                  <span className="text-muted-foreground">({product.reviews} reviews)</span>
                </div>
                {product.inStock && (
                  <Badge variant="outline" className="text-success border-success">In Stock</Badge>
                )}
              </div>

              <div className="flex items-baseline gap-3 mb-6">
                <span className="text-4xl font-bold">₦{discountedPrice.toLocaleString()}</span>
                {product.discount && (
                  <span className="text-xl text-muted-foreground line-through">
                    ₦{product.price.toLocaleString()}
                  </span>
                )}
              </div>

              <p className="text-muted-foreground mb-6">{product.description}</p>

              {/* Color Selection */}
              {product.availableColors.length > 0 && (
                <div className="mb-6">
                  <span className="font-medium text-sm mb-2 block">Color: <span className="text-muted-foreground">{selectedColor}</span></span>
                  <div className="flex items-center gap-2">
                    {product.availableColors.map(color => (
                      <button
                        key={color.name}
                        onClick={() => setSelectedColor(color.name)}
                        className={`w-9 h-9 rounded-full border-2 transition-all flex items-center justify-center ${
                          selectedColor === color.name
                            ? 'border-primary ring-2 ring-primary/20 scale-110'
                            : 'border-border hover:border-primary/50'
                        }`}
                        style={{ backgroundColor: color.hex }}
                        title={color.name}
                      >
                        {selectedColor === color.name && (
                          <CheckCircle className={`h-4 w-4 ${color.hex === '#f5f5f5' ? 'text-foreground' : 'text-white'}`} />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size Selection */}
              {product.availableSizes.length > 0 && (
                <div className="mb-6">
                  <span className="font-medium text-sm mb-2 block">Size: <span className="text-muted-foreground">{selectedSize || 'Select size'}</span></span>
                  <div className="flex items-center gap-2">
                    {product.availableSizes.map(size => (
                      <button
                        key={size}
                        onClick={() => setSelectedSize(size)}
                        className={`h-10 min-w-[2.5rem] px-3 rounded-lg border text-sm font-medium transition-all ${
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
              <div className="flex gap-3 mb-8">
                <Button size="lg" className="flex-1" onClick={handleAddToCart}>
                  <ShoppingCart className="h-5 w-5 mr-2" />
                  Add to Cart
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
          <div className="mt-12">
            <Tabs defaultValue="reviews">
              <TabsList>
                <TabsTrigger value="features">Features</TabsTrigger>
                <TabsTrigger value="reviews">Reviews ({mockReviews.length})</TabsTrigger>
                <TabsTrigger value="shipping">Shipping</TabsTrigger>
              </TabsList>
              <TabsContent value="features" className="mt-6">
                <div className="bg-card rounded-xl border border-border p-6">
                  <h3 className="font-semibold mb-4">Product Features</h3>
                  <ul className="grid sm:grid-cols-2 gap-3">
                    {product.features.map((feature, index) => (
                      <li key={index} className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-primary"></div>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </TabsContent>
              <TabsContent value="reviews" className="mt-6">
                <div className="space-y-4">
                  {/* Rating Summary - compact */}
                  <div className="bg-card rounded-xl border border-border p-4">
                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <div className="text-3xl font-bold">{averageRating.toFixed(1)}</div>
                        <div className="flex items-center gap-0.5 mb-0.5">
                          {[1, 2, 3, 4, 5].map(star => (
                            <Star key={star} className={`h-3.5 w-3.5 ${star <= Math.round(averageRating) ? 'fill-warning text-warning' : 'text-border'}`} />
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">{mockReviews.length} reviews</p>
                      </div>
                      <div className="flex-1 space-y-1">
                        {ratingDistribution.map(({ star, count, percent }) => (
                          <div key={star} className="flex items-center gap-2 text-xs">
                            <span className="w-3">{star}</span>
                            <Star className="h-3 w-3 fill-warning text-warning" />
                            <div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden">
                              <div className="h-full rounded-full bg-warning transition-all" style={{ width: `${percent}%` }} />
                            </div>
                            <span className="w-4 text-right text-muted-foreground">{count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Review notice */}
                  <div className="bg-accent/50 rounded-lg p-3 text-xs text-muted-foreground flex items-center gap-2">
                    <CheckCircle className="h-3.5 w-3.5 text-primary shrink-0" />
                    Only verified buyers who have completed their order can leave a review.
                  </div>

                  {/* Show 2-3 reviews */}
                  <div className="bg-card rounded-xl border border-border px-4">
                    {previewReviews.map(review => (
                      <ReviewCard key={review.id} review={review} />
                    ))}
                  </div>

                  {mockReviews.length > 3 && (
                    <Button variant="outline" className="w-full" onClick={() => setShowAllReviews(true)}>
                      View All {mockReviews.length} Reviews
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
                <ProductCard key={p.id} {...p} showCart={true} />
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />

      {/* All Reviews Modal */}
      <Dialog open={showAllReviews} onOpenChange={setShowAllReviews}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>All Reviews ({mockReviews.length})</DialogTitle>
          </DialogHeader>
          <div className="divide-y divide-border">
            {mockReviews.map(review => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
