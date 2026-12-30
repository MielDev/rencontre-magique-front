const MAX_SIDE = 1600;
const MAX_BYTES = 30 * 1024 * 1024;

const refuse = (photoMessage: string) => Object.assign(new Error(photoMessage), { photoMessage });

/**
 * Réduit la photo avant l'envoi : une photo de téléphone passe sans dépasser la limite,
 * et la position GPS qu'elle contient n'est jamais envoyée.
 */
export async function preparePhoto(file: File): Promise<Blob> {
  if (file.size > MAX_BYTES) {
    throw refuse('Cette photo est trop lourde (30 Mo maximum).');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw refuse("Ce fichier n'est pas une photo lisible. Utilisez une image JPG, PNG ou WEBP.");
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));

  const context = canvas.getContext('2d')!;
  // Le JPEG n'a pas de transparence : sans fond, elle deviendrait noire.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const photo = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  if (!photo) {
    throw refuse("Cette photo n'a pas pu être préparée. Essayez-en une autre.");
  }

  return photo;
}
