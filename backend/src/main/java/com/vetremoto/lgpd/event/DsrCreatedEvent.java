package com.vetremoto.lgpd.event;

import com.vetremoto.lgpd.domain.DsrRequestType;

import java.util.UUID;

/** Publicado quando um titular abre uma solicitacao de direitos LGPD. Consumido por Notificacoes. */
public record DsrCreatedEvent(UUID tenantId, UUID dsrId, DsrRequestType requestType) {
}
