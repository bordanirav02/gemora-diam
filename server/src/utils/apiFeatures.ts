import { Query, Document } from 'mongoose';

interface QueryString {
  sort?: string;
  page?: string | number;
  limit?: string | number;
  fields?: string;
  search?: string;
  [key: string]: unknown;
}

export class ApiFeatures<T extends Document> {
  query: Query<T[], T>;
  private queryString: QueryString;

  constructor(query: Query<T[], T>, queryString: QueryString) {
    this.query = query;
    this.queryString = queryString;
  }

  filter(): this {
    const exclude = ['sort', 'page', 'limit', 'fields', 'search'];
    const filters: Record<string, unknown> = {};

    Object.entries(this.queryString).forEach(([key, value]) => {
      if (!exclude.includes(key) && value !== undefined && value !== '') {
        // Support range operators: minPrice → price.$gte, maxPrice → price.$lte
        if (key.startsWith('min')) {
          const field = key.slice(3).charAt(0).toLowerCase() + key.slice(4);
          filters[field] = { ...(filters[field] as object || {}), $gte: Number(value) };
        } else if (key.startsWith('max')) {
          const field = key.slice(3).charAt(0).toLowerCase() + key.slice(4);
          filters[field] = { ...(filters[field] as object || {}), $lte: Number(value) };
        } else {
          filters[key] = value;
        }
      }
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.query = this.query.find(filters as any);
    return this;
  }

  sort(): this {
    if (this.queryString.sort) {
      const sortMap: Record<string, string> = {
        price_asc: 'price',
        price_desc: '-price',
        newest: '-createdAt',
        best_selling: '-salesCount',
        rating: '-rating',
        featured: '-isFeatured -createdAt',
      };
      const sortStr = sortMap[String(this.queryString.sort)] ?? String(this.queryString.sort).replace(',', ' ');
      this.query = this.query.sort(sortStr);
    } else {
      this.query = this.query.sort('-createdAt');
    }
    return this;
  }

  paginate(): this {
    const page = Math.max(1, Number(this.queryString.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(this.queryString.limit) || 12));
    this.query = this.query.skip((page - 1) * limit).limit(limit);
    return this;
  }

  selectFields(): this {
    if (this.queryString.fields) {
      const fields = String(this.queryString.fields).replace(',', ' ');
      this.query = this.query.select(fields);
    }
    return this;
  }
}
