import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PetAvatar } from './pet-avatar';

describe('PetAvatar', () => {
  let component: PetAvatar;
  let fixture: ComponentFixture<PetAvatar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PetAvatar],
    }).compileComponents();

    fixture = TestBed.createComponent(PetAvatar);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and show the fallback icon when there is no photo', () => {
    expect(fixture.nativeElement.querySelector('.pet-avatar__icon')).toBeTruthy();
  });
});
