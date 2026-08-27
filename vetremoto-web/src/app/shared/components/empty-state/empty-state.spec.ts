import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { EmptyState } from './empty-state';

@Component({
  imports: [EmptyState],
  template: `<app-empty-state title="Nada por aqui" message="Descrição de teste" />`,
})
class HostComponent {}

describe('EmptyState', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('should create and render the title and message', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.empty-state__title')?.textContent).toContain('Nada por aqui');
    expect(el.querySelector('.empty-state__message')?.textContent).toContain('Descrição de teste');
  });
});
