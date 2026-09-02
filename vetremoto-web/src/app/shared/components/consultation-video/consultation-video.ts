import {
  Component,
  ElementRef,
  HostBinding,
  HostListener,
  inject,
  input,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import type { AudioVideoObserver, DefaultMeetingSession, VideoTileState } from 'amazon-chime-sdk-js';
import { ConsultationService } from '../../../features/veterinarian/consultations/consultation.service';
import { DsButton } from '../../ui/button/ds-button';
import { DsIconButton } from '../../ui/icon-button/ds-icon-button';
import { Alert } from '../../ui/alert/alert';

type Phase = 'idle' | 'connecting' | 'in-call' | 'unavailable' | 'error';

/**
 * Vídeo 1:1 da teleconsulta via Amazon Chime SDK. Reusado pelo veterinário
 * (`ConsultationPage`) e pelo cidadão (`AppointmentDetail`) — precisa só do
 * `appointmentId`; a autorização (vet designado / cidadão dono) é resolvida no
 * backend em `GET /consultations/{appointmentId}/video-credentials`.
 *
 * O SDK (~1MB) é carregado por `import()` dinâmico só quando o usuário entra na
 * chamada — não pesa no bundle inicial nem carrega pra quem só usa o chat.
 */
@Component({
  imports: [DsButton, DsIconButton, Alert],
  selector: 'app-consultation-video',
  styleUrl: './consultation-video.scss',
  templateUrl: './consultation-video.html',
})
export class ConsultationVideo implements OnDestroy {
  private readonly consultationService = inject(ConsultationService);
  private readonly snackBar = inject(MatSnackBar);

  readonly appointmentId = input.required<string>();

  protected readonly phase = signal<Phase>('idle');
  protected readonly errorMessage = signal('');
  protected readonly micOn = signal(true);
  protected readonly camOn = signal(true);
  protected readonly remotePresent = signal(false);
  protected readonly expanded = signal(false);

  /** Em modo expandido o vídeo vira um overlay fixo grande (ver .scss). */
  @HostBinding('class.video-host--expanded') get isExpanded(): boolean {
    return this.expanded();
  }

  @HostListener('document:keydown.escape') onEscape(): void {
    if (this.expanded()) {
      this.expanded.set(false);
    }
  }

  private readonly localVideo = viewChild<ElementRef<HTMLVideoElement>>('localVideo');
  private readonly remoteVideo = viewChild<ElementRef<HTMLVideoElement>>('remoteVideo');
  private readonly remoteAudio = viewChild<ElementRef<HTMLAudioElement>>('remoteAudio');

  private session: DefaultMeetingSession | null = null;
  private videoDeviceId: string | null = null;
  private remoteTileId: number | null = null;

  ngOnDestroy(): void {
    this.teardown();
  }

  protected join(): void {
    this.phase.set('connecting');
    this.errorMessage.set('');
    this.consultationService.videoCredentials(this.appointmentId()).subscribe({
      next: (creds) => {
        if (!creds) {
          this.phase.set('unavailable');
          return;
        }
        this.connect(creds.meeting, creds.attendee).catch((err: unknown) => {
          console.error('[video] falha ao conectar', err);
          this.errorMessage.set(
            'Não foi possível acessar câmera/microfone ou conectar à chamada. Verifique as permissões do navegador e tente novamente.',
          );
          this.phase.set('error');
          this.teardown();
        });
      },
      error: () => {
        this.errorMessage.set('Não foi possível obter as credenciais da chamada. Tente novamente.');
        this.phase.set('error');
      },
    });
  }

  protected leave(): void {
    this.teardown();
    this.phase.set('idle');
    this.remotePresent.set(false);
    this.expanded.set(false);
  }

  protected toggleExpanded(): void {
    this.expanded.update((v) => !v);
  }

  protected toggleMic(): void {
    const av = this.session?.audioVideo;
    if (!av) {
      return;
    }
    if (av.realtimeIsLocalAudioMuted()) {
      av.realtimeUnmuteLocalAudio();
      this.micOn.set(true);
    } else {
      av.realtimeMuteLocalAudio();
      this.micOn.set(false);
    }
  }

  protected async toggleCam(): Promise<void> {
    const av = this.session?.audioVideo;
    if (!av) {
      return;
    }
    if (this.camOn()) {
      av.stopLocalVideoTile();
      await av.stopVideoInput();
      this.camOn.set(false);
    } else {
      if (this.videoDeviceId) {
        await av.startVideoInput(this.videoDeviceId);
      }
      av.startLocalVideoTile();
      this.camOn.set(true);
    }
  }

  private async connect(meeting: Record<string, unknown>, attendee: Record<string, unknown>): Promise<void> {
    // amazon-chime-sdk-js (via protobufjs) referencia `global`, que existe no
    // Node mas não no navegador — o esbuild do Angular não faz esse polyfill.
    // Precisa estar definido ANTES do import() abaixo avaliar o chunk do SDK.
    const g = globalThis as Record<string, unknown>;
    g['global'] ??= globalThis;

    // amazon-chime-sdk-js é CommonJS — via import() dinâmico os exports vêm
    // embaixo de `.default` (esbuild interop), não no topo do namespace.
    const mod = (await import('amazon-chime-sdk-js')) as unknown as Record<string, unknown>;
    const chime = (
      mod['ConsoleLogger'] ? mod : (mod['default'] as Record<string, unknown>)
    ) as typeof import('amazon-chime-sdk-js');

    const logger = new chime.ConsoleLogger('vetremoto-video', chime.LogLevel.WARN);
    const deviceController = new chime.DefaultDeviceController(logger);
    const configuration = new chime.MeetingSessionConfiguration({ Meeting: meeting }, { Attendee: attendee });
    const session = new chime.DefaultMeetingSession(configuration, logger, deviceController);
    this.session = session;
    const av = session.audioVideo;

    const mics = await av.listAudioInputDevices();
    if (mics[0]) {
      await av.startAudioInput(mics[0].deviceId);
    }
    const cams = await av.listVideoInputDevices();
    if (cams[0]) {
      this.videoDeviceId = cams[0].deviceId;
      await av.startVideoInput(cams[0].deviceId);
    }

    const audioEl = this.remoteAudio()?.nativeElement;
    if (audioEl) {
      await av.bindAudioElement(audioEl);
    }

    const observer: AudioVideoObserver = {
      videoTileDidUpdate: (tile: VideoTileState) => {
        if (!tile.boundAttendeeId || tile.tileId === null || tile.isContent) {
          return;
        }
        const el = tile.localTile ? this.localVideo()?.nativeElement : this.remoteVideo()?.nativeElement;
        if (el) {
          av.bindVideoElement(tile.tileId, el);
        }
        if (!tile.localTile) {
          this.remoteTileId = tile.tileId;
          this.remotePresent.set(true);
        }
      },
      videoTileWasRemoved: (tileId: number) => {
        if (tileId === this.remoteTileId) {
          this.remoteTileId = null;
          this.remotePresent.set(false);
        }
      },
      audioVideoDidStop: () => {
        if (this.session) {
          this.teardown();
          this.phase.set('idle');
          this.remotePresent.set(false);
          this.snackBar.open('A chamada de vídeo foi encerrada.', 'Fechar', { duration: 4000 });
        }
      },
    };
    av.addObserver(observer);

    av.start();
    av.startLocalVideoTile();

    this.micOn.set(true);
    this.camOn.set(true);
    this.phase.set('in-call');
  }

  private teardown(): void {
    const session = this.session;
    this.session = null;
    this.remoteTileId = null;
    if (!session) {
      return;
    }
    const av = session.audioVideo;
    try {
      av.stopLocalVideoTile();
      av.stop();
      void av.stopVideoInput();
      void av.stopAudioInput();
      av.unbindAudioElement();
    } catch {
      /* sessão já parada */
    }
  }
}
