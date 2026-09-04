package com.vetremoto.appointment.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.vetremoto.appointment.domain.AppointmentStatus;

import java.time.OffsetDateTime;

/**
 * Situacao do cidadao na fila de atendimento, calculada sob demanda em
 * {@code GET /appointments/{id}/queue-status}. A tela de espera do cidadao
 * ({@code AppointmentDetail}) faz polling deste recurso enquanto o status for
 * {@code queued} ou {@code awaiting_citizen}.
 *
 * @param status               estado atual do atendimento (fonte de verdade durante a espera)
 * @param position             posicao na fila (pessoas a frente + 1); 0 quando nao esta em fila
 * @param peopleAhead          quantos estao a frente na fila de demanda
 * @param estimatedWaitMinutes previsao aproximada de espera; {@code null} sem amostras suficientes
 * @param availableVets        veterinarios com disponibilidade "available" no tenant
 * @param calledAt             quando o vet chamou (apenas em {@code awaiting_citizen})
 * @param acceptDeadline       ate quando o cidadao pode entrar (apenas em {@code awaiting_citizen})
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record QueueStatusResponse(
        AppointmentStatus status,
        int position,
        int peopleAhead,
        Integer estimatedWaitMinutes,
        int availableVets,
        OffsetDateTime calledAt,
        OffsetDateTime acceptDeadline
) {
}
