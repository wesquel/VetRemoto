-- ============================================================================
-- V20__Add_Consultation_Video_Meeting_Id.sql
-- Guarda o ID da sala de video do provedor (Amazon Chime SDK Meetings em prod)
-- na consultation, para os dois participantes entrarem na MESMA sala e a
-- sessao sobreviver a um refresh. NULL ate o veterinario iniciar a consulta;
-- sempre NULL quando o canal nao e video.
-- ============================================================================

ALTER TABLE consultations ADD COLUMN video_meeting_id TEXT;

COMMENT ON COLUMN consultations.video_meeting_id IS
    'ID da reuniao no provedor de video (Chime SDK Meetings em prod; nome deliberadamente provider-agnostico). NULL ate o start da consulta / se canal != video.';
