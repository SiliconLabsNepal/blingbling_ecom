import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';
import path from 'path';

// Load env from one level up if not already loaded, just in case
dotenv.config({ path: path.join(__dirname, '../../.env') });
dotenv.config();

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const cloudinaryService = {
  /**
   * Upload an image from a URL to Cloudinary
   * @param imageUrl The URL of the image to upload
   * @param folder The folder in Cloudinary to store the image (optional)
   * @returns The secure URL of the uploaded image
   */
  async uploadImageFromUrl(imageUrl: string, folder: string = 'blingblingstore/products'): Promise<string> {
    try {
      // Check if already a cloudinary url to avoid re-uploading if run multiple times
      if (imageUrl.includes('cloudinary.com')) {
        return imageUrl;
      }

      const result = await cloudinary.uploader.upload(imageUrl, {
        folder,
        resource_type: 'image',
      });
      return result.secure_url;
    } catch (error) {
      console.error(`Error uploading image to Cloudinary (${imageUrl}):`, error);
      // Fallback to original URL if upload fails for some reason
      return imageUrl;
    }
  },

  /**
   * Get optimized image URL (can be used server-side if needed, but mostly frontend handles this)
   * @param publicId The public ID of the image
   */
  getOptimizedUrl(publicId: string): string {
    return cloudinary.url(publicId, {
      fetch_format: 'auto',
      quality: 'auto',
    });
  }
};
