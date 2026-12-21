export const MAX_PHOTO_SIZE_BYTES = 2 * 1024 * 1024;

export function isValidPhotoSize(size: number) {
  return size > 0 && size <= MAX_PHOTO_SIZE_BYTES;
}
