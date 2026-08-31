import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StatusBadge } from './status-badge';
import { StatusDomain } from '../../utils/status';

@Component({
  imports: [StatusBadge],
  template: `<app-status-badge [domain]="domain" [value]="value" />`,
})
class HostComponent {
  domain: StatusDomain = 'appointment';
  value: string | null | undefined = 'queued';
}

describe('StatusBadge', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
  });

  it('renders the pt-BR label and tone class for a known status', () => {
    fixture.componentInstance.domain = 'appointment';
    fixture.componentInstance.value = 'in_progress';
    fixture.detectChanges();

    const span: HTMLElement = fixture.nativeElement.querySelector('.status-badge');
    expect(span.textContent?.trim()).toBe('Em atendimento');
    expect(span.classList).toContain('status-badge--live');
  });

  it('resolves different tones for different domains sharing the same raw value', () => {
    fixture.componentInstance.domain = 'invoice';
    fixture.componentInstance.value = 'pending';
    fixture.detectChanges();
    let span: HTMLElement = fixture.nativeElement.querySelector('.status-badge');
    expect(span.textContent?.trim()).toBe('Pendente');
    expect(span.classList).toContain('status-badge--pending');

    fixture.componentInstance.domain = 'dsr';
    fixture.componentInstance.value = 'pending';
    fixture.detectChanges();
    span = fixture.nativeElement.querySelector('.status-badge');
    expect(span.textContent?.trim()).toBe('Pendente');
    expect(span.classList).toContain('status-badge--pending');
  });

  it('falls back to the raw value and neutral tone for an unmapped status', () => {
    fixture.componentInstance.domain = 'plan';
    fixture.componentInstance.value = 'archived';
    fixture.detectChanges();

    const span: HTMLElement = fixture.nativeElement.querySelector('.status-badge');
    expect(span.textContent?.trim()).toBe('archived');
    expect(span.classList).toContain('status-badge--neutral');
  });

  it('shows an em dash and neutral tone when the value is null or undefined', () => {
    fixture.componentInstance.domain = 'user';
    fixture.componentInstance.value = null;
    fixture.detectChanges();

    const span: HTMLElement = fixture.nativeElement.querySelector('.status-badge');
    expect(span.textContent?.trim()).toBe('—');
    expect(span.classList).toContain('status-badge--neutral');
  });
});
