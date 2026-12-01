/**
 * Cloudinary Image Optimization Configuration
 * 
 * This module provides helper functions to generate optimized image URLs using Cloudinary.
 * Features:
 * - Automatic WebP conversion (f_auto)
 * - Quality optimization (q_auto)
 * - Responsive image sizing
 * - Blur placeholders (LQIP - Low Quality Image Placeholders)
 */

// Cloudinary cloud name - using demo cloud for development
// Replace with your own cloud name in production
const CLOUDINARY_CLOUD_NAME = 'demo';

/**
 * Generate a Cloudinary URL with transformations
 * @param imageUrl - Original image URL (can be Unsplash or any public URL)
 * @param transformations - Cloudinary transformation parameters
 * @returns Optimized Cloudinary URL
 */
export function getCloudinaryUrl(
    imageUrl: string,
    transformations: {
        width?: number;
        height?: number;
        quality?: 'auto' | number;
        format?: 'auto' | 'webp' | 'jpg' | 'png';
        crop?: 'fill' | 'fit' | 'scale' | 'limit';
        blur?: number;
    } = {}
): string {
    // If the image is already from Cloudinary, return as-is
    if (imageUrl.includes('cloudinary.com')) {
        return imageUrl;
    }

    // Default transformations
    const {
        width,
        height,
        quality = 'auto',
        format = 'auto',
        crop = 'fill',
        blur,
    } = transformations;

    // Build transformation string
    const transforms: string[] = [];

    if (width) transforms.push(`w_${width}`);
    if (height) transforms.push(`h_${height}`);
    if (crop) transforms.push(`c_${crop}`);
    if (quality) transforms.push(`q_${quality}`);
    if (format) transforms.push(`f_${format}`);
    if (blur) transforms.push(`e_blur:${blur}`);

    const transformString = transforms.join(',');

    // For Unsplash images, we can use Cloudinary's fetch feature
    // This allows us to optimize external images without uploading them
    const encodedUrl = encodeURIComponent(imageUrl);

    return `https://res.cloudinary.com/${CLOUDINARY_CLOUD_NAME}/image/fetch/${transformString}/${encodedUrl}`;
}

/**
 * Generate a blur placeholder (LQIP) URL
 * @param imageUrl - Original image URL
 * @returns Tiny, blurred version of the image for placeholder
 */
export function getBlurPlaceholder(imageUrl: string): string {
    return getCloudinaryUrl(imageUrl, {
        width: 10,
        quality: 1,
        blur: 1000,
        format: 'auto',
    });
}

/**
 * Generate responsive srcset for an image
 * @param imageUrl - Original image URL
 * @param sizes - Array of widths for responsive images
 * @returns srcset string for responsive images
 */
export function getResponsiveSrcSet(
    imageUrl: string,
    sizes: number[] = [400, 800, 1200]
): string {
    return sizes
        .map((size) => {
            const url = getCloudinaryUrl(imageUrl, {
                width: size,
                quality: 'auto',
                format: 'auto',
            });
            return `${url} ${size}w`;
        })
        .join(', ');
}

/**
 * Get optimized image props for use in <img> tags
 * @param imageUrl - Original image URL
 * @param alt - Alt text for the image
 * @param options - Additional options
 * @returns Object with src, srcset, sizes, and other img attributes
 */
export function getOptimizedImageProps(
    imageUrl: string,
    alt: string,
    options: {
        width?: number;
        height?: number;
        priority?: boolean;
        sizes?: string;
    } = {}
) {
    const { width = 400, height = 400, priority = false, sizes = '100vw' } = options;

    return {
        src: getCloudinaryUrl(imageUrl, { width, height }),
        srcSet: getResponsiveSrcSet(imageUrl, [400, 800, 1200]),
        sizes,
        alt,
        loading: priority ? ('eager' as const) : ('lazy' as const),
        decoding: 'async' as const,
        width,
        height,
    };
}
