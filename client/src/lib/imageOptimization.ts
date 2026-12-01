/**
 * Image Optimization Utilities
 * 
 * Provides helper functions for responsive images and optimization.
 * Works with Unsplash images by leveraging their built-in transformation API.
 */

/**
 * Generate responsive srcset for Unsplash images
 * Unsplash supports dynamic resizing via URL parameters
 * @param imageUrl - Original Unsplash image URL
 * @param sizes - Array of widths for responsive images
 * @returns srcset string for responsive images
 */
// Cloudinary URL regex to identify and parse
const CLOUDINARY_REGEX = /https:\/\/res\.cloudinary\.com\/(?<cloudName>[^/]+)\/image\/upload\/(?:(?<transformations>[^/]+)\/)?(?:v(?<version>\d+)\/)?(?<publicId>.+)$/;

export function getResponsiveSrcSet(
    imageUrl: string,
    sizes: number[] = [400, 800, 1200]
): string {
    // Check if it's a Cloudinary URL
    const match = imageUrl.match(CLOUDINARY_REGEX);
    if (!match) {
        // Fallback or potentially handle Unsplash still
        if (imageUrl.includes('unsplash.com')) {
            return sizes
                .map((size) => {
                    const url = `${imageUrl}?w=${size}&q=80&fm=webp&fit=crop&auto=format`;
                    return `${url} ${size}w`;
                })
                .join(', ');
        }
        return '';
    }

    // It's a Cloudinary URL
    return sizes
        .map((size) => {
            const optimizedUrl = getOptimizedImageUrl(imageUrl, size);
            return `${optimizedUrl} ${size}w`;
        })
        .join(', ');
}

/**
 * Get optimized Unsplash image URL
 * @param imageUrl - Original Unsplash image URL
 * @param width - Desired width
 * @param height - Desired height
 * @returns Optimized image URL
 */
export function getOptimizedImageUrl(
    imageUrl: string,
    width: number = 400,
    height?: number
): string {
    const match = imageUrl.match(CLOUDINARY_REGEX);

    // Handle Cloudinary
    if (match && match.groups) {
        const { cloudName, version, publicId } = match.groups;

        // Construct transformations
        const transformations = ['f_auto', 'q_auto', `w_${width}`];
        if (height) {
            transformations.push(`h_${height}`);
            transformations.push('c_fill'); // Crop to fill if both dims provided
        }

        const transString = transformations.join(',');
        const versionStr = version ? `v${version}/` : '';

        return `https://res.cloudinary.com/${cloudName}/image/upload/${transString}/${versionStr}${publicId}`;
    }

    // Handle Unsplash (Legacy)
    if (imageUrl.includes('unsplash.com')) {
        const params = new URLSearchParams({
            w: width.toString(),
            q: '80',
            fm: 'webp',
            fit: 'crop',
            auto: 'format',
        });

        if (height) {
            params.set('h', height.toString());
        }

        return `${imageUrl}?${params.toString()}`;
    }

    return imageUrl;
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
        responsiveSizes?: number[];
    } = {}
) {
    const {
        width = 400,
        height = 400,
        priority = false,
        sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
        responsiveSizes = [400, 800, 1200],
    } = options;

    const srcSet = getResponsiveSrcSet(imageUrl, responsiveSizes);

    return {
        src: getOptimizedImageUrl(imageUrl, width, height),
        ...(srcSet && { srcSet }),
        ...(srcSet && { sizes }),
        alt,
        loading: priority ? ('eager' as const) : ('lazy' as const),
        fetchPriority: priority ? ('high' as const) : ('auto' as const),
        decoding: 'async' as const,
        width,
        height,
    };
}
