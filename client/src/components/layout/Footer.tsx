import { Link } from "react-router-dom";
import { Facebook, Instagram } from "lucide-react";

export function Footer() {
    return (
        <footer className="border-t border-gray-200 bg-white py-8">
            <div className="container mx-auto px-4">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
                    <div>
                        <h3 className="text-lg font-bold text-primary mb-4">BlingBling</h3>
                        <p className="text-sm text-gray-600">
                            Your one-stop shop for home decor, fashion, and more.
                        </p>
                    </div>
                    <div>
                        <h4 className="font-medium text-primary mb-4">Shop</h4>
                        <ul className="space-y-2 text-sm text-gray-600">
                            <li><Link to="/shop?category=Decor" className="hover:text-primary">Decor</Link></li>
                            <li><Link to="/shop?category=Apparel" className="hover:text-primary">Apparel</Link></li>
                            <li><Link to="/shop?sort=newest" className="hover:text-primary">New Arrivals</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="font-medium text-primary mb-4">Support</h4>
                        <ul className="space-y-2 text-sm text-gray-600">
                            <li><Link to="/contact" className="hover:text-primary">Contact Us</Link></li>
                            <li><Link to="/about" className="hover:text-primary">About Us</Link></li>
                            <li><Link to="/privacy-policy" className="hover:text-primary">Privacy Policy</Link></li>
                            <li><Link to="/terms" className="hover:text-primary">Terms & Conditions</Link></li>
                            <li><Link to="/return-policy" className="hover:text-primary">Return Policy</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="font-medium text-primary mb-4">Follow Us</h4>
                        <div className="flex gap-4">
                            <a
                                href="https://facebook.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-gray-600 hover:text-primary transition-colors"
                                aria-label="Facebook"
                            >
                                <Facebook className="h-6 w-6" />
                            </a>
                            <a
                                href="https://instagram.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-gray-600 hover:text-primary transition-colors"
                                aria-label="Instagram"
                            >
                                <Instagram className="h-6 w-6" />
                            </a>
                        </div>
                    </div>
                    <div>
                        <h4 className="font-medium text-primary mb-4">Newsletter</h4>
                        <p className="text-sm text-gray-600 mb-2">
                            Get products and promotions updates.
                        </p>
                        <div className="flex">
                            <input
                                type="email"
                                placeholder="Enter your email"
                                className="flex-1 rounded-l-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                            <button className="rounded-r-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover">
                                Join
                            </button>
                        </div>
                    </div>
                </div>
                <div className="mt-8 border-t border-gray-100 pt-8 text-center text-sm text-gray-500">
                    &copy; {new Date().getFullYear()} BlingBling. All rights reserved.
                </div>
            </div>
        </footer>
    );
}
