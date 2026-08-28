-- Limite opcional de pets (vidas) por tutor, configuravel por plano.
-- NULL = sem limite (comportamento atual, retrocompativel).
ALTER TABLE plans ADD COLUMN max_lives_per_tutor INTEGER;
