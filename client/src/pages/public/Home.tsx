import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { ProductCard } from "../../components/ui/ProductCard";
import { useProducts } from "../../context/ProductsContext";
import { ErrorAlert } from "../../components/ui/ErrorAlert";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { Carousel } from "../../components/ui/Carousel";

import sculptureImg from "../../assets/products/sculpture.jpg";
import scarfImg from "../../assets/products/scarf.jpg";
import banglesImg from "../../assets/products/bangles.jpg";
import lipstickImg from "../../assets/products/lipstick.jpg";
import paintingImg from "../../assets/products/painting.jpg";
import vaseImg from "../../assets/products/vase.jpg";
import bagImg from "../../assets/products/bag.jpg";
import earringsImg from "../../assets/products/earrings.jpg";
import heroImg from "../../assets/hero.jpg";

const categories = [
    { name: "Decor", image: sculptureImg },
    { name: "Apparel", image: scarfImg },
    { name: "Jewelry", image: banglesImg },
    { name: "Cosmetics", image: lipstickImg },
    { name: "Paintings", image: paintingImg },
    { name: "Vases", image: vaseImg },
    { name: "Bags", image: bagImg },
    { name: "Earrings", image: earringsImg },
];

export function Home() {
    const { products, loading, error, refreshProducts } = useProducts();
    const featuredProducts = products.slice(0, 8);
    const [isExpanded, setIsExpanded] = useState(false);

    const displayedCategories = isExpanded ? categories : categories.slice(0, 4);

    return (
        <div className="space-y-20">
            {/* Hero Section - Always Rendered for LCP */}
            <section className="relative rounded-2xl overflow-hidden text-white">
                <div className="absolute inset-0">
                    <Carousel
                        images={[heroImg, bagImg, vaseImg]}
                        autoSlide={true}
                        autoSlideInterval={5000}
                        priority={true}
                    />
                </div>
                {/* Overlay gradient to ensure text readability regardless of image */}
                <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-transparent pointer-events-none" />

                <div className="relative z-10 px-6 py-24 sm:px-12 sm:py-32 lg:px-16 pointer-events-none">
                    <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl mb-6 drop-shadow-lg">
                        From your look to your living <br /> <span className="text-primary-light">always Bling Bling.</span>
                    </h1>
                    <p className="mt-4 max-w-xl text-xl text-white mb-8 drop-shadow-md">
                        Discover our curated collection of home decor, fashion, and accessories.
                        Elevate your lifestyle with our premium selection.
                    </p>
                    <div className="pointer-events-auto">
                        <Link to="/shop">
                            <Button size="lg" className="text-lg px-8">
                                Shop Now
                            </Button>
                        </Link>
                    </div>
                </div>
            </section>

            {/* Promotion Banners */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="relative rounded-2xl overflow-hidden aspect-[16/9] group cursor-pointer">
                    <img
                        src={sculptureImg}
                        alt="New Collection"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        width="800"
                        height="450"
                        loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 p-8 text-white">
                        <span className="inline-block px-3 py-1 bg-primary text-white text-xs font-bold rounded-full mb-3">
                            NEW ARRIVAL
                        </span>
                        <h3 className="text-3xl font-bold mb-2">Modern Sculptures</h3>
                        <p className="text-gray-200 mb-4">Elevate your living space.</p>
                        <Link to="/shop?category=Decor" className="inline-flex items-center text-white font-semibold hover:underline">
                            Shop Collection &rarr;
                        </Link>
                    </div>
                </div>
                <div className="relative rounded-2xl overflow-hidden aspect-[16/9] group cursor-pointer">
                    <img
                        src={banglesImg}
                        alt="Jewelry Sale"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        width="800"
                        height="450"
                        loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 p-8 text-white">
                        <span className="inline-block px-3 py-1 bg-white text-black text-xs font-bold rounded-full mb-3">
                            LIMITED OFFER
                        </span>
                        <h3 className="text-3xl font-bold mb-2">Premium Jewelry</h3>
                        <p className="text-gray-200 mb-4">Up to 40% off on selected items.</p>
                        <Link to="/shop?category=Jewelry" className="inline-flex items-center text-white font-semibold hover:underline">
                            Shop Jewelry &rarr;
                        </Link>
                    </div>
                </div>
            </section>

            {/* Featured Categories */}
            <section>
                <div className="flex items-center justify-between mb-8">
                    <h2 className="text-3xl font-bold tracking-tight text-gray-900">
                        Shop by Category
                    </h2>
                    <button
                        onClick={() => setIsExpanded(!isExpanded)}
                        className="text-primary hover:text-primary-hover font-medium bg-transparent border-none cursor-pointer text-base"
                    >
                        {isExpanded ? "Collapse" : "Expand All"}
                    </button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {displayedCategories.map((cat) => (
                        <Link
                            key={cat.name}
                            to={`/shop?category=${cat.name}`}
                            className="group relative rounded-lg overflow-hidden aspect-[21/9]"
                        >
                            <img
                                src={cat.image}
                                alt={cat.name}
                                className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 bg-gray-900 opacity-50"
                                width="400"
                                height="170"
                                loading="lazy"
                            />
                            <div className="absolute inset-0 bg-black/50 group-hover:bg-black/60 transition-colors" />
                            <div className="absolute inset-0 flex items-center justify-center hover:scale-75 transition-transform duration-300">
                                <span className="text-white text-3xl font-bold">{cat.name}</span>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            {/* Featured Products */}
            <section>
                <div className="flex items-center justify-between mb-8">
                    <h2 className="text-3xl font-bold tracking-tight text-gray-900">
                        Featured Products
                    </h2>
                    <Link to="/shop" className="text-primary hover:text-primary-hover font-medium">
                        View All
                    </Link>
                </div>
                {loading ? (
                    <LoadingSpinner message="Loading featured products..." className="min-h-[200px]" />
                ) : error ? (
                     <ErrorAlert error={error} onRetry={refreshProducts} />
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {featuredProducts.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                )}
            </section>

            {/* Trending Now */}
            <section>
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-3xl font-bold tracking-tight text-gray-900">
                            Trending Now
                        </h2>
                        <p className="text-gray-600 mt-1">Customers are loving these styles</p>
                    </div>
                    <Link to="/shop?sort=popular" className="text-primary hover:text-primary-hover font-medium">
                        View All
                    </Link>
                </div>
                {loading ? (
                    <LoadingSpinner message="Loading trending products..." className="min-h-[200px]" />
                ) : error ? (
                     <div className="text-gray-500">Could not load trending products</div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {/* Just taking first 4 for demo purposes as "Trending" */}
                        {products.slice(0, 4).map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                )}
            </section>

            {/* New Arrivals */}
            <section>
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-3xl font-bold tracking-tight text-gray-900">
                            New Arrivals
                        </h2>
                        <p className="text-gray-600 mt-1">The latest additions to our collection</p>
                    </div>
                    <Link to="/shop?sort=newest" className="text-primary hover:text-primary-hover font-medium">
                        View All
                    </Link>
                </div>
                {loading ? (
                    <LoadingSpinner message="Loading new arrivals..." className="min-h-[200px]" />
                ) : error ? (
                     <div className="text-gray-500">Could not load new arrivals</div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {/* Taking 4-8 for demo as "New" - ideally this would be sorted by createdAt */}
                        {products.slice(4, 8).map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
