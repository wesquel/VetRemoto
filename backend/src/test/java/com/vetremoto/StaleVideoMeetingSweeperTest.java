package com.vetremoto;

import com.vetremoto.shared.integration.VideoSessionService;
import com.vetremoto.teleconsultation.domain.Consultation;
import com.vetremoto.teleconsultation.job.StaleVideoMeetingSweeper;
import com.vetremoto.teleconsultation.repository.ConsultationRepository;
import org.junit.jupiter.api.Test;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

// Entidades novas (não persistidas) têm id null num unit test — por isso os
// matchers batem no videoMeetingId ("m-a"/"m-b"), que é distinto, não no id.

class StaleVideoMeetingSweeperTest {

    private final ConsultationRepository repo = mock(ConsultationRepository.class);
    private final VideoSessionService video = mock(VideoSessionService.class);
    private final StaleVideoMeetingSweeper sweeper = new StaleVideoMeetingSweeper(repo, video, 3);

    private static Consultation withMeeting(String meetingId) {
        Consultation c = new Consultation();
        c.setAppointmentId(UUID.randomUUID());
        c.setVideoMeetingId(meetingId);
        return c;
    }

    @Test
    void releasesEachStaleMeetingAndClearsTheColumn() {
        Consultation a = withMeeting("m-a");
        Consultation b = withMeeting("m-b");
        when(repo.findReleasableVideoMeetings(any(OffsetDateTime.class))).thenReturn(List.of(a, b));

        sweeper.sweep();

        verify(video).endSession(any(), eq("m-a"));
        verify(video).endSession(any(), eq("m-b"));
        assertThat(a.getVideoMeetingId()).isNull();
        assertThat(b.getVideoMeetingId()).isNull();
        verify(repo).save(a);
        verify(repo).save(b);
    }

    @Test
    void oneFailureDoesNotBlockTheRest() {
        Consultation a = withMeeting("m-a");
        Consultation b = withMeeting("m-b");
        when(repo.findReleasableVideoMeetings(any(OffsetDateTime.class))).thenReturn(List.of(a, b));
        doThrow(new RuntimeException("chime down")).when(video).endSession(any(), eq("m-a"));

        sweeper.sweep();

        assertThat(a.getVideoMeetingId()).isEqualTo("m-a"); // não limpo — retenta no próximo sweep
        assertThat(b.getVideoMeetingId()).isNull();
        verify(repo).save(b);
        verify(repo, never()).save(a);
    }

    @Test
    void nothingToDo_noWrites() {
        when(repo.findReleasableVideoMeetings(any(OffsetDateTime.class))).thenReturn(List.of());

        sweeper.sweep();

        verifyNoInteractions(video);
        verify(repo, never()).save(any());
    }
}
