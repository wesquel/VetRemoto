export type UserAccountStatus = 'active' | 'inactive' | 'invited' | 'suspended';
export type AvailabilityStatus = 'available' | 'away';

/** POST /api/v1/veterinarians — só `municipal_admin`/`municipal_manager`, requer Idempotency-Key. */
export interface CreateVeterinarianRequest {
  full_name: string;
  email: string;
  phone?: string;
  password: string;
  crmv: string;
  specialties?: string[];
}

/** PATCH /api/v1/veterinarians/{id} — todos os campos opcionais. */
export interface UpdateVeterinarianByAdminRequest {
  full_name?: string;
  email?: string;
  phone?: string;
  crmv?: string;
  specialties?: string[];
  status?: UserAccountStatus;
  /** Redefine a senha (ex.: esqueceu) — omitido mantém a atual. */
  password?: string;
}

/** PATCH /api/v1/veterinarians/me — só os campos que o próprio vet pode editar. */
export interface UpdateVeterinarianSelfRequest {
  phone?: string;
  availability_status?: AvailabilityStatus;
}

/** GET /api/v1/veterinarians e /{id} — visão completa pra tela de gestão da prefeitura. */
export interface VeterinarianAdminResponse {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone?: string;
  status: UserAccountStatus;
  crmv: string;
  specialties?: string[];
  availability_status: AvailabilityStatus;
  created_at: string;
}

/** GET /api/v1/veterinarians/me — visão enxuta que o próprio vet vê no Perfil. */
export interface VeterinarianSelfResponse {
  crmv: string;
  specialties?: string[];
  availability_status: AvailabilityStatus;
  phone?: string;
}
