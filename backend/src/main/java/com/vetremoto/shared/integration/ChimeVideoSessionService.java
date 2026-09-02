package com.vetremoto.shared.integration;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.services.chimesdkmeetings.ChimeSdkMeetingsClient;
import software.amazon.awssdk.services.chimesdkmeetings.model.Attendee;
import software.amazon.awssdk.services.chimesdkmeetings.model.MediaPlacement;
import software.amazon.awssdk.services.chimesdkmeetings.model.Meeting;
import software.amazon.awssdk.services.chimesdkmeetings.model.NotFoundException;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Amazon Chime SDK Meetings. So no perfil {@code prod} (ver
 * {@link LocalVideoSessionService} para os demais).
 *
 * <p><b>Infra/autz:</b> a task role do ECS tem {@code chime-sdk-meetings:*}
 * ({@code infra/iam.tf}); regiao e credenciais vem da cadeia padrao do SDK
 * (no Fargate: env {@code AWS_REGION} + credenciais da task role).</p>
 *
 * <p><b>Idempotencia:</b> {@code CreateMeeting} usa
 * {@code ClientRequestToken = consultationId}, entao o Chime dedupe chamadas
 * repetidas por 24h — reiniciar a consulta no mesmo dia devolve a mesma sala.</p>
 */
@Slf4j
@Service
@Profile("prod")
public class ChimeVideoSessionService implements VideoSessionService {

    private final ChimeSdkMeetingsClient chime;
    private final String mediaRegion;

    public ChimeVideoSessionService(
            ChimeSdkMeetingsClient chime,
            @Value("${vetremoto.video.media-region:us-east-1}") String mediaRegion) {
        this.chime = chime;
        this.mediaRegion = mediaRegion;
    }

    @Override
    public String createSession(UUID consultationId) {
        Meeting meeting = createMeeting(consultationId);
        log.info("[chime] sala criada consultationId={} meetingId={}", consultationId, meeting.meetingId());
        return meeting.meetingId();
    }

    @Override
    public JoinCredentials joinCredentials(UUID consultationId, String providerMeetingId, UUID userId) {
        Meeting meeting = resolveMeeting(consultationId, providerMeetingId);

        Attendee attendee = chime.createAttendee(b -> b
                .meetingId(meeting.meetingId())
                .externalUserId(userId.toString())).attendee();

        log.info("[chime] attendee criado consultationId={} meetingId={} attendeeId={}",
                consultationId, meeting.meetingId(), attendee.attendeeId());
        return new JoinCredentials(toMap(meeting), toMap(attendee));
    }

    @Override
    public void endSession(UUID consultationId, String providerMeetingId) {
        if (providerMeetingId == null) {
            return;
        }
        try {
            chime.deleteMeeting(b -> b.meetingId(providerMeetingId));
            log.info("[chime] sala encerrada consultationId={} meetingId={}", consultationId, providerMeetingId);
        } catch (NotFoundException e) {
            log.debug("[chime] sala ja nao existia meetingId={}", providerMeetingId);
        }
    }

    /** Usa a sala persistida; se o Chime ja a expirou (>24h sem uso), recria. */
    private Meeting resolveMeeting(UUID consultationId, String providerMeetingId) {
        if (providerMeetingId != null) {
            try {
                return chime.getMeeting(b -> b.meetingId(providerMeetingId)).meeting();
            } catch (NotFoundException e) {
                log.info("[chime] sala {} expirou; recriando para consultationId={}",
                        providerMeetingId, consultationId);
            }
        }
        return createMeeting(consultationId);
    }

    private Meeting createMeeting(UUID consultationId) {
        return chime.createMeeting(b -> b
                .clientRequestToken(consultationId.toString())
                .externalMeetingId(consultationId.toString())
                .mediaRegion(mediaRegion)).meeting();
    }

    // ── Mapeia os POJOs do SDK v2 (camelCase) para o shape PascalCase que o
    //    amazon-chime-sdk-js espera (identico ao JSON da API/CLI do Chime). ──

    private static Map<String, Object> toMap(Meeting m) {
        MediaPlacement mp = m.mediaPlacement();
        Map<String, Object> placement = new LinkedHashMap<>();
        placement.put("AudioHostUrl", mp.audioHostUrl());
        placement.put("AudioFallbackUrl", mp.audioFallbackUrl());
        placement.put("SignalingUrl", mp.signalingUrl());
        placement.put("TurnControlUrl", mp.turnControlUrl());
        placement.put("ScreenDataUrl", mp.screenDataUrl());
        placement.put("ScreenViewingUrl", mp.screenViewingUrl());
        placement.put("ScreenSharingUrl", mp.screenSharingUrl());
        placement.put("EventIngestionUrl", mp.eventIngestionUrl());

        Map<String, Object> meeting = new LinkedHashMap<>();
        meeting.put("MeetingId", m.meetingId());
        meeting.put("ExternalMeetingId", m.externalMeetingId());
        meeting.put("MediaRegion", m.mediaRegion());
        meeting.put("MediaPlacement", placement);
        return meeting;
    }

    private static Map<String, Object> toMap(Attendee a) {
        Map<String, Object> attendee = new LinkedHashMap<>();
        attendee.put("AttendeeId", a.attendeeId());
        attendee.put("ExternalUserId", a.externalUserId());
        attendee.put("JoinToken", a.joinToken());
        return attendee;
    }
}
