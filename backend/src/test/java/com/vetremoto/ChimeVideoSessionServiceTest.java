package com.vetremoto;

import com.vetremoto.shared.integration.ChimeVideoSessionService;
import com.vetremoto.shared.integration.VideoSessionService.JoinCredentials;
import org.junit.jupiter.api.Test;
import software.amazon.awssdk.services.chimesdkmeetings.ChimeSdkMeetingsClient;
import software.amazon.awssdk.services.chimesdkmeetings.model.Attendee;
import software.amazon.awssdk.services.chimesdkmeetings.model.CreateAttendeeResponse;
import software.amazon.awssdk.services.chimesdkmeetings.model.CreateMeetingResponse;
import software.amazon.awssdk.services.chimesdkmeetings.model.DeleteMeetingResponse;
import software.amazon.awssdk.services.chimesdkmeetings.model.GetMeetingResponse;
import software.amazon.awssdk.services.chimesdkmeetings.model.MediaPlacement;
import software.amazon.awssdk.services.chimesdkmeetings.model.Meeting;
import software.amazon.awssdk.services.chimesdkmeetings.model.NotFoundException;

import java.util.Map;
import java.util.UUID;
import java.util.function.Consumer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit test do adaptador do Chime — foca na logica de risco: mapear os POJOs
 * do SDK v2 (camelCase) para o shape PascalCase que o amazon-chime-sdk-js
 * espera, o fallback quando a sala expirou, e o endSession tolerante a 404.
 * Nenhuma chamada AWS real (cliente mockado).
 */
class ChimeVideoSessionServiceTest {

    private final ChimeSdkMeetingsClient chime = mock(ChimeSdkMeetingsClient.class);
    private final ChimeVideoSessionService service = new ChimeVideoSessionService(chime, "us-east-1");

    private static final UUID CONSULTATION = UUID.fromString("11111111-1111-7111-8111-111111111111");
    private static final UUID USER = UUID.fromString("22222222-2222-7222-8222-222222222222");

    private static Meeting sampleMeeting() {
        return Meeting.builder()
                .meetingId("m-1")
                .externalMeetingId(CONSULTATION.toString())
                .mediaRegion("us-east-1")
                .mediaPlacement(MediaPlacement.builder()
                        .audioHostUrl("ah").audioFallbackUrl("af").signalingUrl("sig")
                        .turnControlUrl("turn").screenDataUrl("sd").screenViewingUrl("sv")
                        .screenSharingUrl("ss").eventIngestionUrl("ev")
                        .build())
                .build();
    }

    @SuppressWarnings("unchecked")
    @Test
    void createSession_returnsProviderMeetingId() {
        when(chime.createMeeting(any(Consumer.class)))
                .thenReturn(CreateMeetingResponse.builder().meeting(sampleMeeting()).build());

        assertThat(service.createSession(CONSULTATION)).isEqualTo("m-1");
    }

    @SuppressWarnings("unchecked")
    @Test
    void joinCredentials_mapsMeetingAndAttendeeToPascalCase() {
        when(chime.getMeeting(any(Consumer.class)))
                .thenReturn(GetMeetingResponse.builder().meeting(sampleMeeting()).build());
        when(chime.createAttendee(any(Consumer.class)))
                .thenReturn(CreateAttendeeResponse.builder().attendee(Attendee.builder()
                        .attendeeId("a-1").externalUserId(USER.toString()).joinToken("jt-1").build()).build());

        JoinCredentials creds = service.joinCredentials(CONSULTATION, "m-1", USER);

        assertThat(creds.meeting())
                .containsEntry("MeetingId", "m-1")
                .containsEntry("MediaRegion", "us-east-1");
        assertThat((Map<String, Object>) creds.meeting().get("MediaPlacement"))
                .containsEntry("AudioHostUrl", "ah")
                .containsEntry("SignalingUrl", "sig")
                .containsEntry("EventIngestionUrl", "ev");
        assertThat(creds.attendee())
                .containsEntry("AttendeeId", "a-1")
                .containsEntry("ExternalUserId", USER.toString())
                .containsEntry("JoinToken", "jt-1");
    }

    @SuppressWarnings("unchecked")
    @Test
    void joinCredentials_whenMeetingExpired_recreatesIt() {
        when(chime.getMeeting(any(Consumer.class)))
                .thenThrow(NotFoundException.builder().message("gone").build());
        when(chime.createMeeting(any(Consumer.class)))
                .thenReturn(CreateMeetingResponse.builder().meeting(sampleMeeting()).build());
        when(chime.createAttendee(any(Consumer.class)))
                .thenReturn(CreateAttendeeResponse.builder().attendee(Attendee.builder()
                        .attendeeId("a-2").externalUserId(USER.toString()).joinToken("jt-2").build()).build());

        JoinCredentials creds = service.joinCredentials(CONSULTATION, "m-stale", USER);

        assertThat(creds.meeting()).containsEntry("MeetingId", "m-1");
        verify(chime).createMeeting(any(Consumer.class));
    }

    @SuppressWarnings("unchecked")
    @Test
    void endSession_swallowsNotFound() {
        when(chime.deleteMeeting(any(Consumer.class)))
                .thenThrow(NotFoundException.builder().message("gone").build());

        service.endSession(CONSULTATION, "m-1"); // nao lanca
    }

    @SuppressWarnings("unchecked")
    @Test
    void endSession_withNullMeetingId_doesNothing() {
        service.endSession(CONSULTATION, null);
        verify(chime, never()).deleteMeeting(any(Consumer.class));
    }

    @SuppressWarnings("unchecked")
    @Test
    void endSession_happyPath_callsDelete() {
        when(chime.deleteMeeting(any(Consumer.class)))
                .thenReturn(DeleteMeetingResponse.builder().build());

        service.endSession(CONSULTATION, "m-1");

        verify(chime).deleteMeeting(any(Consumer.class));
    }
}
