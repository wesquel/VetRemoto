import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { QueueWaitingPanel } from './queue-waiting-panel';
import { AppointmentStatus } from '../../models/appointment.model';

@Component({
  imports: [QueueWaitingPanel],
  template: `
    <app-queue-waiting-panel
      [status]="status()"
      [position]="position()"
      [peopleAhead]="peopleAhead()"
      [estimatedWaitMinutes]="eta()"
      [availableVets]="2"
      [acceptDeadline]="deadline()"
      (join)="joined = true"
    />
  `,
})
class HostComponent {
  readonly status = signal<AppointmentStatus>('queued');
  readonly position = signal(5);
  readonly peopleAhead = signal(4);
  readonly eta = signal<number | null>(null);
  readonly deadline = signal<string | null>(null);
  joined = false;
}

describe('QueueWaitingPanel', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('shows queue position and people ahead while waiting', () => {
    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('Aguardando atendimento');
    expect(text).toContain('5º');
    expect(text).toContain('Há 4 pessoas à sua frente.');
  });

  it('hides the ETA row when there is no estimate', () => {
    expect(fixture.nativeElement.textContent).not.toContain('Tempo estimado');
    fixture.componentInstance.eta.set(15);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('~15 min');
  });

  it('switches to the "your turn" call with a join button and countdown', () => {
    fixture.componentInstance.status.set('awaiting_citizen');
    fixture.componentInstance.deadline.set(new Date(Date.now() + 42_000).toISOString());
    fixture.detectChanges();

    const text: string = fixture.nativeElement.textContent;
    expect(text).toContain('É a sua vez!');
    expect(text).toContain('Entrar no atendimento');
    expect(text).toMatch(/Entre em 0:4\d/);
  });

  it('emits join when the button is clicked', () => {
    fixture.componentInstance.status.set('awaiting_citizen');
    fixture.detectChanges();

    fixture.nativeElement.querySelector('button').click();

    expect(fixture.componentInstance.joined).toBe(true);
  });
});
