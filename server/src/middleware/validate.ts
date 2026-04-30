import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

type ValidateTarget = 'body' | 'query' | 'params';

export function validate(schema: ZodSchema, target: ValidateTarget = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const errors: Record<string, string> = {};
      result.error.errors.forEach((e) => {
        const key = e.path.join('.');
        errors[key] = e.message;
      });
      res.status(422).json({ success: false, message: 'Validation failed', errors });
      return;
    }
    req[target] = result.data;
    next();
  };
}
