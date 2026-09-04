import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { UploadPanel, UploadPanelFile } from './upload-panel';

@Component({
  imports: [UploadPanel],
  template: `
    <app-upload-panel
      hint="JPEG, PNG ou PDF"
      emptyText="Nenhum arquivo"
      [files]="files()"
      [removable]="true"
      (remove)="removed = $event"
    >
      <button type="button">Anexar</button>
    </app-upload-panel>
  `,
})
class HostComponent {
  readonly files = signal<UploadPanelFile[]>([]);
  removed: number | null = null;
}

describe('UploadPanel', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('shows the empty text and the projected trigger while there are no files', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.upload-panel__empty')?.textContent).toContain('Nenhum arquivo');
    expect(el.querySelector('.upload-panel__hint')?.textContent).toContain('JPEG, PNG ou PDF');
    expect(el.querySelector('.upload-panel__actions button')?.textContent).toContain('Anexar');
  });

  it('renders a row per file, linking the ones with an href', () => {
    fixture.componentInstance.files.set([
      { name: 'exame.pdf' },
      { name: 'Documento PDF', href: 'https://files.example/x.pdf' },
    ]);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const rows = el.querySelectorAll('.upload-panel__item');
    expect(rows.length).toBe(2);
    expect(el.querySelector('.upload-panel__empty')).toBeNull();
    expect(rows[0].querySelector('a')).toBeNull();
    expect(rows[1].querySelector('a')?.getAttribute('href')).toBe('https://files.example/x.pdf');
  });

  it('emits remove with the row index when the remove button is clicked', () => {
    fixture.componentInstance.files.set([{ name: 'a.pdf' }, { name: 'b.pdf' }]);
    fixture.detectChanges();

    const secondRemove = fixture.nativeElement.querySelectorAll('.upload-panel__item button')[1] as HTMLButtonElement;
    secondRemove.click();

    expect(fixture.componentInstance.removed).toBe(1);
  });
});
