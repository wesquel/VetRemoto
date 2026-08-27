import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LandingPage2 } from './landing-page-2';

describe('LandingPage2', () => {
  let component: LandingPage2;
  let fixture: ComponentFixture<LandingPage2>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LandingPage2],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(LandingPage2);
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
