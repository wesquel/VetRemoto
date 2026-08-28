-- Permite anexar documentos/imagens a um appointment no momento da
-- solicitacao (antes de existir consultation ou medical_record).
ALTER TYPE file_owner_type ADD VALUE 'appointment';
