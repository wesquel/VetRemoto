import { UserAccountStatus } from './veterinarian.model';
import { UserRole } from './auth.model';

/** POST /api/v1/users — só municipal_admin/municipal_manager/platform_admin, requer Idempotency-Key. */
export interface CreateUserRequest {
  full_name: string;
  email: string;
  phone?: string;
  password: string;
  role_code: UserRole;
}

/** PATCH /api/v1/users/{id}/status */
export interface UpdateUserStatusRequest {
  status: UserAccountStatus;
}

/** POST /api/v1/users/{id}/roles */
export interface GrantRoleRequest {
  role_code: UserRole;
}

/** GET /api/v1/users e /{id} — visão administrativa de uma conta de usuário. */
export interface UserAdminResponse {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  status: UserAccountStatus;
  roles: string[];
  mfa_enabled: boolean;
  last_login_at?: string;
  created_at: string;
}

/** GET /api/v1/roles */
export interface RoleResponse {
  id: string;
  code: string;
  description: string;
}

/** GET /api/v1/roles/{id}/permissions */
export interface PermissionMatrixEntry {
  code: string;
  description: string;
  can_read: boolean;
  can_write: boolean;
  can_delete: boolean;
  can_export: boolean;
}

export interface RolePermissionsResponse {
  role_code: string;
  permissions: PermissionMatrixEntry[];
}
