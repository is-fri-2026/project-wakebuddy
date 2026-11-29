import { ValidateIf } from 'class-validator';

/**
 * The field may be left out, but null is still validated (and rejected).
 * class-validator's own IsOptional also skips null, which would then reach a NOT NULL database column.
 */
export const OptionalNotNull = () => ValidateIf((_object: object, value: unknown) => value !== undefined);
