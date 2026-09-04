package com.vetremoto.appointment.domain;

import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/**
 * Maquina de estados de {@link Appointment#getStatus()}.
 *
 * <pre>queued -&gt; (awaiting_citizen | scheduled) -&gt; in_progress -&gt; (completed | cancelled | no_show)</pre>
 *
 * <p>{@code queued} tambem pode ir direto para {@code in_progress} (fluxo on-demand,
 * sem etapa "scheduled") ou para {@code cancelled}/{@code no_show}.</p>
 *
 * <p>{@code awaiting_citizen} (vet chamou o proximo da fila): entra em
 * {@code in_progress} quando o cidadao clica "Entrar", volta para {@code no_show}
 * se estourar o limite de espera, ou {@code cancelled} se o cidadao desistir.</p>
 */
public final class AppointmentStatusTransition {

    private static final Map<AppointmentStatus, Set<AppointmentStatus>> ALLOWED = new EnumMap<>(AppointmentStatus.class);

    static {
        ALLOWED.put(AppointmentStatus.queued, EnumSet.of(
                AppointmentStatus.awaiting_citizen, AppointmentStatus.scheduled, AppointmentStatus.in_progress,
                AppointmentStatus.cancelled, AppointmentStatus.no_show));
        ALLOWED.put(AppointmentStatus.awaiting_citizen, EnumSet.of(
                AppointmentStatus.in_progress, AppointmentStatus.no_show, AppointmentStatus.cancelled));
        ALLOWED.put(AppointmentStatus.scheduled, EnumSet.of(
                AppointmentStatus.in_progress, AppointmentStatus.cancelled, AppointmentStatus.no_show));
        ALLOWED.put(AppointmentStatus.in_progress, EnumSet.of(
                AppointmentStatus.completed, AppointmentStatus.cancelled));
        ALLOWED.put(AppointmentStatus.completed, EnumSet.noneOf(AppointmentStatus.class));
        ALLOWED.put(AppointmentStatus.cancelled, EnumSet.noneOf(AppointmentStatus.class));
        ALLOWED.put(AppointmentStatus.no_show, EnumSet.noneOf(AppointmentStatus.class));
    }

    private AppointmentStatusTransition() {
    }

    public static boolean isAllowed(AppointmentStatus from, AppointmentStatus to) {
        return ALLOWED.getOrDefault(from, Set.of()).contains(to);
    }
}
