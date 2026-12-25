import { supabase } from "./supabase";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export function validateImageFile(file) {
    if (!ALLOWED_TYPES.includes(file.type)) {
        throw new Error("Only JPG, PNG, and WebP images are allowed.");
    }
    if (file.size > MAX_SIZE_BYTES) {
        throw new Error("Image must be smaller than 2 MB.");
    }
}

export async function uploadImage(
    file,
    bucket = "product-images",
    folder = "products"
) {
    validateImageFile(file);

    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const filePath = `${folder}/${uniqueId}.${ext}`;

    const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
            cacheControl: "3600",
            upsert: false,
        });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);

    return {
        publicUrl: data.publicUrl,
        filePath,
    };
}

export async function removeImage(filePath, bucket = "product-images") {
    if (!filePath) return;

    const { error } = await supabase.storage.from(bucket).remove([filePath]);
    if (error) {
        console.warn("Failed to clean up image:", error.message);
    }
}