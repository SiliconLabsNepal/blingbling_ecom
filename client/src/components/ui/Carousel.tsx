import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";

interface CarouselProps {
    images: string[];
    autoSlide?: boolean;
    autoSlideInterval?: number;
    priority?: boolean;
}

export function Carousel({ images, autoSlide = true, autoSlideInterval = 5000, priority = false }: CarouselProps) {
    const [curr, setCurr] = useState(0);

    const prev = () => setCurr((curr) => (curr === 0 ? images.length - 1 : curr - 1));
    const next = () => setCurr((curr) => (curr === images.length - 1 ? 0 : curr + 1));

    useEffect(() => {
        if (!autoSlide) return;
        const slideInterval = setInterval(next, autoSlideInterval);
        return () => clearInterval(slideInterval);
    }, [autoSlide, autoSlideInterval, images.length]);

    return (
        <div className="overflow-hidden relative rounded-2xl group h-full">
            <div
                className="flex transition-transform duration-500 ease-out h-full w-full"
                style={{ transform: `translateX(-${curr * 100}%)` }}
            >
                {images.map((img, i) => (
                    <img
                        key={i}
                        src={img}
                        alt={`Slide ${i}`}
                        className="min-w-full h-full object-cover"
                        width="1920"
                        height="1080"
                        loading={priority && i === 0 ? "eager" : "lazy"}
                        fetchPriority={priority && i === 0 ? "high" : undefined}
                    />
                ))}
            </div>

            <div className="absolute inset-0 flex items-center justify-between p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="outline" size="sm" onClick={prev} className="rounded-full bg-white/80 hover:bg-white p-2">
                    <ChevronLeft className="w-5 h-5 text-gray-800" />
                </Button>
                <Button variant="outline" size="sm" onClick={next} className="rounded-full bg-white/80 hover:bg-white p-2">
                    <ChevronRight className="w-5 h-5 text-gray-800" />
                </Button>
            </div>

            <div className="absolute bottom-4 right-0 left-0">
                <div className="flex items-center justify-center gap-2">
                    {images.map((_, i) => (
                        <div
                            key={i}
                            className={`transition-all w-2 h-2 bg-white rounded-full ${curr === i ? "p-1.5" : "bg-opacity-50"
                                }`}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}
