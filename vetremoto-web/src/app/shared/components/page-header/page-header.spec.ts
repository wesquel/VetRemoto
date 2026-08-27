import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { PageHeader } from './page-header';

@Component({
  imports: [PageHeader],
  template: `<app-page-header title="Título de teste" />`,
})
class HostComponent {}

describe('PageHeader', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('should create and render the title', () => {
    const titleEl: HTMLElement = fixture.nativeElement.querySelector('.page-header__title');
    expect(titleEl.textContent).toContain('Título de teste');
  });
});
