import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ConsultationVideo } from './consultation-video';
import { ConsultationService } from '../../../features/veterinarian/consultations/consultation.service';

describe('ConsultationVideo', () => {
  async function setup(
    videoCredentials: () => unknown,
    autoJoin = false,
  ): Promise<ComponentFixture<ConsultationVideo>> {
    await TestBed.configureTestingModule({
      imports: [ConsultationVideo],
      providers: [{ provide: ConsultationService, useValue: { videoCredentials } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(ConsultationVideo);
    fixture.componentRef.setInput('appointmentId', 'a1');
    fixture.componentRef.setInput('autoJoin', autoJoin);
    fixture.detectChanges();
    return fixture;
  }

  it('shows a join button while idle when autoJoin is off', async () => {
    const fixture = await setup(() => of(null));
    expect(fixture.nativeElement.textContent).toContain('Entrar na chamada de vídeo');
    expect(fixture.componentInstance['phase']()).toBe('idle');
  });

  it('connects on its own when autoJoin is on', async () => {
    // Credenciais null → o backend não tem provedor de vídeo; provar que join()
    // rodou sozinho é ver a fase sair de "idle".
    const fixture = await setup(() => of(null), true);
    expect(fixture.componentInstance['phase']()).toBe('unavailable');
    expect(fixture.nativeElement.textContent).toContain('Vídeo indisponível neste ambiente');
  });

  it('shows an "unavailable" notice when the backend has no video provider (null credentials)', async () => {
    const fixture = await setup(() => of(null));

    fixture.componentInstance['join']();
    await Promise.resolve();
    fixture.detectChanges();

    expect(fixture.componentInstance['phase']()).toBe('unavailable');
    expect(fixture.nativeElement.textContent).toContain('Vídeo indisponível neste ambiente');
  });

  it('surfaces an error state when the credentials request fails', async () => {
    const fixture = await setup(() => throwError(() => new Error('boom')));

    fixture.componentInstance['join']();
    await Promise.resolve();
    fixture.detectChanges();

    expect(fixture.componentInstance['phase']()).toBe('error');
    expect(fixture.nativeElement.textContent).toContain('Tentar novamente');
  });

  it('toggles the expanded overlay state and reflects it as a host class', async () => {
    const fixture = await setup(() => of(null));

    fixture.componentInstance['toggleExpanded']();
    fixture.detectChanges();
    expect(fixture.componentInstance['expanded']()).toBe(true);
    expect((fixture.nativeElement as HTMLElement).classList).toContain('video-host--expanded');

    fixture.componentInstance['onEscape']();
    fixture.detectChanges();
    expect(fixture.componentInstance['expanded']()).toBe(false);
  });
});
