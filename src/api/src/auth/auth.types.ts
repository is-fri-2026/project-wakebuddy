import { Role } from '@prisma/client';

/** The authenticated user attached to the request by JwtAuthGuard. */
export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: Role;
}

export interface JwtPayload {
  sub: string;
  role: Role;
}
