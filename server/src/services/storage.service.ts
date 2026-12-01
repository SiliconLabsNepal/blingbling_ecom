
import { supabase } from '../utils/supabase';

const BUCKET_NAME = 'products';
const PROFILE_BUCKET_NAME = 'profile-pictures';

export const uploadImage = async (file: Express.Multer.File): Promise<string> => {
    const fileExt = file.originalname.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `${fileName}`;

    const { data, error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(filePath, file.buffer, {
            contentType: file.mimetype,
        });

    if (error) {
        throw new Error(`Image upload failed: ${error.message}`);
    }

    const { data: publicUrlData } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(filePath);

    return publicUrlData.publicUrl;
};

export const uploadProfilePicture = async (file: Express.Multer.File, userId: string): Promise<string> => {
    const fileExt = file.originalname.split('.').pop();
    const fileName = `${userId}-${Date.now()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { data, error } = await supabase.storage
        .from(PROFILE_BUCKET_NAME)
        .upload(filePath, file.buffer, {
            contentType: file.mimetype,
            upsert: true, // Replace if exists
        });

    if (error) {
        throw new Error(`Profile picture upload failed: ${error.message}`);
    }

    const { data: publicUrlData } = supabase.storage
        .from(PROFILE_BUCKET_NAME)
        .getPublicUrl(filePath);

    return publicUrlData.publicUrl;
};

export const deleteProfilePicture = async (pictureUrl: string): Promise<void> => {
    try {
        // Extract file path from URL
        const urlParts = pictureUrl.split(`${PROFILE_BUCKET_NAME}/`);
        if (urlParts.length < 2) return;

        const filePath = urlParts[1];

        const { error } = await supabase.storage
            .from(PROFILE_BUCKET_NAME)
            .remove([filePath]);

        if (error) {
            console.error('Failed to delete profile picture:', error);
        }
    } catch (error) {
        console.error('Error deleting profile picture:', error);
    }
};
