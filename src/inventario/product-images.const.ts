// Images live inside the product document (16 MB limit in MongoDB): keep the
// total well below it.
export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 1024 * 1024;
export const MAX_IMAGES_PER_PRODUCT = 8;
/** Base64 length of the largest accepted thumbnail (small JPEG). */
export const MAX_THUMBNAIL_BASE64_LENGTH = 30_000;
/** Base64 length of the largest accepted image. */
export const MAX_IMAGE_BASE64_LENGTH = Math.ceil(MAX_IMAGE_BYTES / 3) * 4;
