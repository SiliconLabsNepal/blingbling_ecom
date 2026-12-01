import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, ChevronLeft, ChevronRight, Heart } from "lucide-react";
import { Button } from "../ui/Button";
import { Card, CardContent, CardFooter } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { Product, useCart } from "../../context/CartContext";
import { useWishlist } from "../../context/WishlistContext";
import { useAuth } from "../../context/AuthContext";
import logoImg from "../../assets/logo.jpg";

interface ProductCardProps {
    product: Product;
    priority?: boolean; // For LCP optimization
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
    const { addToCart } = useCart();
    const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
    const { isAuthenticated } = useAuth();
    const navigate = useNavigate();
    const [isAddingToCart, setIsAddingToCart] = useState(false);
    const [isWishlisting, setIsWishlisting] = useState(false);

    const handleAddToCart = async () => {
        try {
            setIsAddingToCart(true);
            await addToCart(product);
        } finally {
            setIsAddingToCart(false);
        }
    };

    const handleWishlistToggle = async () => {
        if (!isAuthenticated) {
            navigate("/login?redirect=/shop");
            return;
        }
        try {
            setIsWishlisting(true);
            if (isInWishlist(product.id)) {
                await removeFromWishlist(product.id);
            } else {
                await addToWishlist(product);
            }
        } finally {
            setIsWishlisting(false);
        }
    };
    // Filter out empty/null images and ensure we have valid image URLs
    // Handle both string arrays and ProductImage objects from backend
    const rawImages = product.images && product.images.length > 0
        ? product.images
        : (product.image ? [product.image] : []);

    const validImages = rawImages
        .map((img: any) => typeof img === 'string' ? img : img?.url)
        .filter((img): img is string => Boolean(img && typeof img === 'string' && img.trim() !== ''));

    const images = validImages.length > 0 ? validImages : [];
    const hasValidImages = images.length > 0;
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    // Stock status logic
    const stock = product.stock ?? Infinity; // Default to unlimited if not set
    const lowStockThreshold = product.lowStockThreshold ?? 5;
    const isOutOfStock = stock === 0;
    const isLowStock = stock > 0 && stock <= lowStockThreshold;

    const goToNext = (e: React.MouseEvent) => {
        e.preventDefault();
        setCurrentImageIndex((prev) => (prev + 1) % images.length);
    };

    const goToPrevious = (e: React.MouseEvent) => {
        e.preventDefault();
        setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
    };

    const selectImage = (index: number, e: React.MouseEvent) => {
        e.preventDefault();
        setCurrentImageIndex(index);
    };

    const showGalleryControls = images.length > 1;

    return (
        <Card className="overflow-hidden flex flex-col h-full group">
            <div className="relative">
                <Link to={`/product/${product.id}`} className="block">
                    {/* Main Image Display */}
                    <div className="relative aspect-square overflow-hidden bg-gray-100">
                        {hasValidImages && images[currentImageIndex] && images[currentImageIndex].trim() !== '' ? (
                            <img
                                src={`${images[currentImageIndex]}?w=400&q=80&fm=webp&fit=crop&auto=format`}
                                srcSet={`${images[currentImageIndex]}?w=400&q=80&fm=webp&fit=crop&auto=format 400w, ${images[currentImageIndex]}?w=800&q=80&fm=webp&fit=crop&auto=format 800w, ${images[currentImageIndex]}?w=1200&q=80&fm=webp&fit=crop&auto=format 1200w`}
                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                alt={`${product.name} - Image ${currentImageIndex + 1}`}
                                loading={priority && currentImageIndex === 0 ? "eager" : "lazy"}
                                fetchPriority={priority && currentImageIndex === 0 ? "high" : "auto"}
                                decoding="async"
                                width="400"
                                height="400"
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                        ) : (
                            <div className="h-full w-full flex items-center justify-center bg-gray-50">
                                <img
                                    src={logoImg}
                                    alt="Bling Bling Logo"
                                    width="200"
                                    height="200"
                                    loading="eager"
                                    className="h-1/2 w-1/2 object-contain opacity-30 grayscale"
                                />
                            </div>
                        )}
                        <div className="absolute top-2 right-2 flex flex-col gap-2 pointer-events-none">
                            <Badge variant="secondary" className="bg-white/90 backdrop-blur-sm">
                                {typeof product.category === 'object' ? product.category.name : product.category}
                            </Badge>
                            {isOutOfStock && (
                                <Badge variant="destructive" className="bg-red-500/90 backdrop-blur-sm text-white">
                                    Out of Stock
                                </Badge>
                            )}
                            {isLowStock && (
                                <Badge variant="default" className="bg-orange-500/90 backdrop-blur-sm text-white">
                                    Low Stock
                                </Badge>
                            )}
                            {product.discount && (
                                <Badge variant="default" className="bg-red-600 text-white animate-pulse">
                                    Sale
                                </Badge>
                            )}
                        </div>
                    </div>
                </Link>

                {/* Navigation Arrows - Only show if multiple images. Positioned absolutely over the link but clicking them should stop propagation if they were inside, but they are siblings here if we structure carefully or we use e.preventDefault inside them which we do.
                    However, wrapping the whole image div in a Link might make arrows trigger navigation if not handled.
                    Let's keep the Link INSIDE the relative container but wrapping the img.
                    Wait, if I wrap the img in Link, the arrows are siblings in the original code? 
                    Original:
                    <div className="relative">
                        <div className="relative aspect-square ...">
                            <img ... />
                            <div className="absolute top-2 right-2 ...">...</div>
                            {showGalleryControls && arrows}
                        </div>
                        {thumbnails}
                    </div>
                    
                    If I wrap <div className="relative aspect-square"> with Link, the arrows will be inside the Link. 
                    Clicking arrows calls goToNext/Previous which does e.preventDefault(), so navigation shouldn't happen.
                    Let's proceed with wrapping the image container.
                 */}

                {/* Re-adding arrows and thumbnails logic but ensuring they don't trigger link navigation if clicked */}

                {/* Navigation Arrows */}
                {showGalleryControls && (
                    <>
                        <button
                            onClick={goToPrevious}
                            className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white backdrop-blur-sm rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-md z-10"
                            aria-label="Previous image"
                        >
                            <ChevronLeft className="h-4 w-4 text-gray-800" />
                        </button>
                        <button
                            onClick={goToNext}
                            className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white backdrop-blur-sm rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 shadow-md z-10"
                            aria-label="Next image"
                        >
                            <ChevronRight className="h-4 w-4 text-gray-800" />
                        </button>
                    </>
                )}

                {/* Thumbnail Gallery */}
                {showGalleryControls && (
                    <div className="flex gap-2 p-2 bg-white overflow-x-auto relative z-10">
                        {images.map((img, index) => (
                            <button
                                key={index}
                                onClick={(e) => selectImage(index, e)}
                                className={`flex-shrink-0 w-12 h-12 rounded-md overflow-hidden border-2 transition-all ${currentImageIndex === index
                                    ? 'border-primary shadow-md scale-105'
                                    : 'border-gray-200 hover:border-gray-300 opacity-60 hover:opacity-100'
                                    }`}
                                aria-label={`View image ${index + 1}`}
                            >
                                {img && img.trim() !== '' ? (
                                    <img
                                        src={`${img}?w=96&q=80&fm=webp&fit=crop&auto=format`}
                                        alt={`${product.name} thumbnail ${index + 1}`}
                                        loading="lazy"
                                        decoding="async"
                                        width="48"
                                        height="48"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                        <img
                                            src={logoImg}
                                            alt="Bling Bling Logo"
                                            width="32"
                                            height="32"
                                            loading="lazy"
                                            className="w-8 h-8 object-contain opacity-30 grayscale"
                                        />
                                    </div>
                                )}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <CardContent className="flex-1 p-4">
                <Link to={`/product/${product.id}`} className="block group-hover:text-primary transition-colors">
                    <h3 className="font-semibold text-lg line-clamp-1">{product.name}</h3>
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                        {product.description}
                    </p>
                    <div className="mt-2 text-lg text-black">
                        {product.discount ? (
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-red-600">
                                    Rs. {(product.price - (product.discount.type === 'PERCENTAGE' ? (product.price * product.discount.value / 100) : product.discount.value)).toFixed(2)}
                                </span>
                                <span className="text-sm text-gray-500 line-through">
                                    Rs. {product.price.toFixed(2)}
                                </span>
                            </div>
                        ) : (
                            <span className="font-bold">Rs. {product.price.toFixed(2)}</span>
                        )}
                    </div>
                </Link>
            </CardContent>
            <CardFooter className="p-4 pt-0 gap-2">
                <Button
                    className="flex-1"
                    onClick={handleAddToCart}
                    isLoading={isAddingToCart}
                    disabled={isOutOfStock}
                >
                    <ShoppingCart className="mr-2 h-4 w-4" />
                    {isOutOfStock ? "Out of Stock" : "Add to Cart"}
                </Button>
                <Button
                    variant="outline"
                    className={`px-3 ${isInWishlist(product.id) ? "text-red-500 hover:text-red-600" : ""}`}
                    onClick={handleWishlistToggle}
                    isLoading={isWishlisting}
                >
                    <Heart className={`h-4 w-4 ${isInWishlist(product.id) ? "fill-current" : ""}`} />
                </Button>
            </CardFooter>
        </Card >
    );
}
