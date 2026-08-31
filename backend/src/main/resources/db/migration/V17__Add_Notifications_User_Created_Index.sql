-- ============================================================================
-- V17__Add_Notifications_User_Created_Index.sql
-- VetRemoto — indice de suporte para a ordenacao padrao de GET /notifications
--
-- NotificationController.list() agora usa @PageableDefault(sort = "createdAt",
-- direction = DESC) — antes disso a listagem nao pedia nenhum ORDER BY,
-- entao a ordem devolvida nao era garantida (nem necessariamente "mais
-- recentes primeiro", o que o frontend sempre assumiu visualmente). O indice
-- existente idx_notifications_user_status cobre o filtro por usuario/status,
-- mas nao a ordenacao por created_at — sem isso a consulta ordena em memoria
-- conforme a tabela cresce.
-- ============================================================================

CREATE INDEX idx_notifications_user_created ON notifications (user_id, created_at DESC);
