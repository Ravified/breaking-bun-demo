import { existsSync } from 'node:fs';
import { join } from 'node:path';

const WIDTHS = [160, 480, 780] as const;

function publicExists(path: string) {
  return existsSync(join(process.cwd(), 'public', path));
}

export function productVariant(image: string, width: (typeof WIDTHS)[number]) {
  const candidate = image.replace(/\.webp$/i, `-${width}.webp`);
  return publicExists(candidate) ? candidate : image;
}

export function productSrcset(image: string | null | undefined) {
  if (!image || !/\.webp$/i.test(image)) return undefined;
  const parts = WIDTHS.filter((width) => publicExists(productVariant(image, width)) && productVariant(image, width) !== image).map(
    (width) => `${productVariant(image, width)} ${width}w`,
  );
  parts.push(`${image} 1000w`);
  return parts.join(', ');
}
