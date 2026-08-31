-- "Orientações ao tutor" — texto livre opcional da prescrição, exibido em
-- destaque no PDF (ver PrescriptionPdfData). Nível da prescrição inteira,
-- não de cada item — por isso vive em `prescriptions`, não em `prescription_items`.
ALTER TABLE prescriptions ADD COLUMN notes TEXT;
