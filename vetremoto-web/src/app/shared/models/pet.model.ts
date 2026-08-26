export type PetSpecies = 'dog' | 'cat';
export type PetSex = 'male' | 'female' | 'unknown';
export type PetSize = 'pequeno' | 'medio' | 'grande';
export type PetStatus = 'active' | 'inactive';

/** POST /api/v1/pets — requer header Idempotency-Key. */
export interface CreatePetRequest {
  name: string;
  /** Só `dog`/`cat` existem no backend — não invente outras espécies na UI. */
  species: PetSpecies;
  breed?: string;
  sex?: PetSex;
  /** Formato date (YYYY-MM-DD). NÃO é `birth_date`. */
  birth_date_approx?: string;
  weight_kg?: number;
  size?: PetSize;
  /** Único globalmente entre todos os municípios, não só no tenant atual. */
  microchip?: string;
}

/** PATCH /api/v1/pets/{id} — todos os campos opcionais (menos `species`, que não muda). */
export type UpdatePetRequest = Partial<Omit<CreatePetRequest, 'species'>>;

export interface PetResponse {
  id: string;
  tutor_id: string;
  name: string;
  species: PetSpecies;
  breed?: string;
  sex?: string;
  birth_date_approx?: string;
  weight_kg?: number;
  size?: string;
  microchip?: string;
  status: PetStatus;
  /** URL assinada — só presente se já houve upload via POST /pets/{id}/photo. */
  photo_url?: string;
  created_at: string;
  updated_at: string;
}

/**
 * Corpo do 409 em POST /pets. NÃO existe forma de forçar a criação depois disso —
 * o usuário precisa mudar algo (nome, data de nascimento) para gerar uma
 * deduplication_key diferente no backend.
 */
export interface PetDuplicateSuspectedResponse {
  message: string;
  candidates: PetResponse[];
}
