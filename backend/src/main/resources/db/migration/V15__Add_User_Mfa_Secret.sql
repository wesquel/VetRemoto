-- Segredo TOTP (RFC 6238) do usuario. Preenchido em POST /auth/mfa/setup,
-- mantido mesmo apos confirmacao (necessario para validar codigos a cada login).
-- Texto plano por ora — mesmo nivel de protecao que outros segredos locais do
-- MVP; cifrar em repouso depende de uma estrategia de KMS que so faz sentido
-- na fase AWS.
ALTER TABLE users ADD COLUMN mfa_secret VARCHAR(64);
