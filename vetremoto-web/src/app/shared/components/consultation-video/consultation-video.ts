import {
  AfterViewInit,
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

interface MediaChoice {
  deviceId: string;
  label: string;
}

/** Preferência de câmera/mic escolhida pelo usuário, lembrada entre chamadas. */
const CAMERA_PREF_KEY = 'vetremoto:video:cameraId';
const MIC_PREF_KEY = 'vetremoto:video:micId';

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
export class ConsultationVideo implements AfterViewInit, OnDestroy {
  private readonly consultationService = inject(ConsultationService);
  private readonly snackBar = inject(MatSnackBar);

  readonly appointmentId = input.required<string>();

  /**
   * Entra na chamada (câmera + microfone) automaticamente assim que o componente
   * monta — os dois lados já estão "na consulta" quando o vídeo aparece. O
   * navegador ainda pede a permissão de câmera/mic na 1ª vez. Passe `false` pra
   * exigir o clique manual em "Entrar na chamada de vídeo".
   */
  readonly autoJoin = input(true);

  protected readonly phase = signal<Phase>('idle');
  protected readonly errorMessage = signal('');
  protected readonly micOn = signal(true);
  protected readonly camOn = signal(true);
  protected readonly remotePresent = signal(false);
  protected readonly expanded = signal(false);

  /** Seletor de dispositivos (engrenagem) aberto sobre a barra de controles. */
  protected readonly settingsOpen = signal(false);
  protected readonly cameras = signal<MediaChoice[]>([]);
  protected readonly mics = signal<MediaChoice[]>([]);
  protected readonly selectedCameraId = signal('');
  protected readonly selectedMicId = signal('');

  /** Em modo expandido o vídeo vira um overlay fixo grande (ver .scss). */
  @HostBinding('class.video-host--expanded') get isExpanded(): boolean {
    return this.expanded();
  }

  @HostListener('document:keydown.escape') onEscape(): void {
    if (this.settingsOpen()) {
      this.settingsOpen.set(false);
      return;
    }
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

  ngAfterViewInit(): void {
    if (this.autoJoin() && this.phase() === 'idle') {
      this.join();
    }
  }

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
    this.settingsOpen.set(false);
  }

  protected toggleExpanded(): void {
    this.expanded.update((v) => !v);
  }

  protected toggleSettings(): void {
    this.settingsOpen.update((v) => !v);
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

  /** Troca a câmera ao vivo e lembra a escolha pra próxima chamada. */
  protected async selectCamera(deviceId: string): Promise<void> {
    const av = this.session?.audioVideo;
    if (!av || !deviceId || deviceId === this.selectedCameraId()) {
      return;
    }
    this.selectedCameraId.set(deviceId);
    this.videoDeviceId = deviceId;
    this.writePref(CAMERA_PREF_KEY, deviceId);
    try {
      await av.startVideoInput(deviceId);
      if (this.camOn()) {
        av.startLocalVideoTile();
      }
    } catch (err) {
      console.error('[video] falha ao trocar de câmera', err);
      this.snackBar.open('Não foi possível ativar essa câmera.', 'Fechar', { duration: 4000 });
    }
  }

  /** Troca o microfone ao vivo e lembra a escolha pra próxima chamada. */
  protected async selectMic(deviceId: string): Promise<void> {
    const av = this.session?.audioVideo;
    if (!av || !deviceId || deviceId === this.selectedMicId()) {
      return;
    }
    this.selectedMicId.set(deviceId);
    this.writePref(MIC_PREF_KEY, deviceId);
    try {
      await av.startAudioInput(deviceId);
    } catch (err) {
      console.error('[video] falha ao trocar de microfone', err);
      this.snackBar.open('Não foi possível ativar esse microfone.', 'Fechar', { duration: 4000 });
    }
  }

  protected onCameraChange(event: Event): void {
    void this.selectCamera((event.target as HTMLSelectElement).value);
  }

  protected onMicChange(event: Event): void {
    void this.selectMic((event.target as HTMLSelectElement).value);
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

    const micList = await av.listAudioInputDevices();
    const chosenMic = this.pickDevice(micList, this.readPref(MIC_PREF_KEY));
    if (chosenMic) {
      this.selectedMicId.set(chosenMic.deviceId);
      await av.startAudioInput(chosenMic.deviceId);
    }

    const camList = await av.listVideoInputDevices();
    const chosenCam = this.pickDevice(camList, this.readPref(CAMERA_PREF_KEY));
    if (chosenCam) {
      this.selectedCameraId.set(chosenCam.deviceId);
      this.videoDeviceId = chosenCam.deviceId;
      await av.startVideoInput(chosenCam.deviceId);
    }

    this.refreshDeviceLists(micList, camList);
    av.addDeviceChangeObserver({
      audioInputsChanged: (devices) => this.mics.set(this.toChoices(devices ?? [], 'Microfone')),
      videoInputsChanged: (devices) => this.cameras.set(this.toChoices(devices ?? [], 'Câmera')),
    });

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

  /**
   * Escolhe o dispositivo a usar: o que o usuário fixou antes (por `deviceId`,
   * ou por rótulo se o id mudou entre sessões), senão o primeiro da lista.
   */
  private pickDevice(devices: MediaDeviceInfo[], preferredId: string | null): MediaDeviceInfo | undefined {
    if (preferredId) {
      const byId = devices.find((d) => d.deviceId === preferredId);
      if (byId) {
        return byId;
      }
    }
    return devices[0];
  }

  private refreshDeviceLists(micList: MediaDeviceInfo[], camList: MediaDeviceInfo[]): void {
    this.mics.set(this.toChoices(micList, 'Microfone'));
    this.cameras.set(this.toChoices(camList, 'Câmera'));
  }

  private toChoices(devices: MediaDeviceInfo[], fallbackLabel: string): MediaChoice[] {
    return devices.map((d, i) => ({
      deviceId: d.deviceId,
      label: d.label || `${fallbackLabel} ${i + 1}`,
    }));
  }

  private readPref(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private writePref(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage indisponível (modo privado etc.) — segue sem lembrar */
    }
  }

  private teardown(): void {
    const session = this.session;
    this.session = null;
    this.remoteTileId = null;
    this.settingsOpen.set(false);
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
