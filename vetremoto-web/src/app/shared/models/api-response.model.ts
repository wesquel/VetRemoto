/** Envelope padrão de toda resposta de sucesso da API — ver `ApiResponse<T>` no backend. */
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  timestamp: string;
}

/** Envelope de listagem paginada — ver `PageResponse<T>` no backend (Spring Data `Page`). */
export interface PageResponse<T> {
  data: T[];
  meta: PageMeta;
}

export interface PageMeta {
  page: number;
  size: number;
  total_elements: number;
  total_pages: number;
}

/** Formato de erro padrão — ver `ErrorResponse`/`GlobalExceptionHandler` no backend. Nunca traz stack trace. */
export interface ErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  validation_errors?: FieldError[];
}

export interface FieldError {
  field: string;
  message: string;
}
