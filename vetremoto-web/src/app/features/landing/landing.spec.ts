import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Landing } from './landing';

describe('Landing', () => {
  let component: Landing;
  let fixture: ComponentFixture<Landing>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Landing],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Landing);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('points the primary CTA at the existing login route', () => {
    const loginLinks: HTMLAnchorElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('a[href="/auth/login"]'),
    );
    expect(loginLinks.length).toBeGreaterThan(0);
  });
});
