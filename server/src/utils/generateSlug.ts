import { Product } from '../models/Product';

function toSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/--+/g, '-');
}

export async function generateUniqueSlug(name: string, excludeId?: string): Promise<string> {
  const base = toSlug(name);
  let slug = base;
  let counter = 1;

  while (true) {
    const query: Record<string, unknown> = { slug };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await Product.findOne(query).select('_id');
    if (!exists) break;
    slug = `${base}-${counter}`;
    counter++;
  }

  return slug;
}
