-- ============================================================================
-- V18__Add_Default_Sort_Indexes.sql
-- VetRemoto — indices de suporte para os `@PageableDefault` adicionados a
-- AppointmentController, VeterinarianAdminController, TenantBillingController
-- (invoices), UserAdminController, DataSubjectRequestController e
-- PetController — nenhum desses endpoints pedia ORDER BY antes, entao a ordem
-- devolvida nao era garantida. `medical_records(pet_id, created_at DESC)` ja
-- existia desde a V6 e cobre o timeline; os demais nao tinham indice pra
-- ordenacao nenhuma.
-- ============================================================================

CREATE INDEX idx_invoices_tenant_due_date ON invoices (tenant_id, due_date);
CREATE INDEX idx_users_tenant_full_name ON users (tenant_id, full_name);
CREATE INDEX idx_appointments_tenant_created_at ON appointments (tenant_id, created_at DESC);
CREATE INDEX idx_pets_tenant_name ON pets (tenant_id, name);
CREATE INDEX idx_dsr_tenant_created_at ON data_subject_requests (tenant_id, created_at);
