import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
  });

  afterEach(() => localStorage.clear());

  it('keeps submit disabled until credentials are valid', () => {
    const button = fixture.debugElement.query(By.css('button')).nativeElement as HTMLButtonElement;
    expect(button.disabled).toBeTrue();

    fixture.componentInstance.form.setValue({ email: 'analista@example.com', senha: '123456' });
    fixture.detectChanges();

    expect(button.disabled).toBeFalse();
  });

  it('creates a mock session on submit', () => {
    spyOn(TestBed.inject(Router), 'navigateByUrl');
    fixture.componentInstance.form.setValue({ email: 'analista@example.com', senha: '123456' });

    fixture.debugElement.query(By.css('form')).triggerEventHandler('ngSubmit');

    expect(localStorage.getItem('agro-rating-session')).toContain('analista@example.com');
  });
});
