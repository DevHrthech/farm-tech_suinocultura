import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.css',
})
export class ResetPasswordComponent implements OnInit {
  form: FormGroup;
  loading = signal(false);
  error = signal('');
  success = signal(false);
  tokenMissing = signal(false);
  passwordError = signal('');
  confirmPasswordError = signal('');
  showPassword = signal(false);
  showConfirmPassword = signal(false);

  private token = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.form = this.fb.group(
      {
        password: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', Validators.required],
      },
      { validators: this.passwordMatchValidator }
    );

    this.form.get('password')?.valueChanges.subscribe(() => {
      this.updatePasswordError();
      this.updateConfirmPasswordError();
    });
    this.form.get('confirmPassword')?.valueChanges.subscribe(() => this.updateConfirmPasswordError());
  }

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token') ?? '';
    if (!this.token) {
      this.tokenMissing.set(true);
    }
  }

  togglePassword(): void {
    this.showPassword.set(!this.showPassword());
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.set(!this.showConfirmPassword());
  }

  onConfirmPasswordBlur(): void {
    this.form.get('confirmPassword')?.markAsTouched();
    this.updateConfirmPasswordError();
  }

  private passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');

    if (!password || !confirmPassword) {
      return null;
    }

    return password.value === confirmPassword.value ? null : { passwordMismatch: true };
  }

  private updatePasswordError(): void {
    const control = this.form.get('password');
    if (control?.hasError('required')) {
      this.passwordError.set('Senha é obrigatória');
    } else if (control?.hasError('minlength')) {
      this.passwordError.set('Senha deve ter pelo menos 8 caracteres');
    } else {
      this.passwordError.set('');
    }
  }

  private updateConfirmPasswordError(): void {
    const control = this.form.get('confirmPassword');
    if (control?.hasError('required')) {
      this.confirmPasswordError.set('Confirmação de senha é obrigatória');
    } else if (this.form.hasError('passwordMismatch') && control?.touched) {
      this.confirmPasswordError.set('As senhas não coincidem');
    } else {
      this.confirmPasswordError.set('');
    }
  }

  submit(): void {
    if (this.tokenMissing() || this.form.invalid) {
      this.form.markAllAsTouched();
      this.updatePasswordError();
      this.updateConfirmPasswordError();
      return;
    }

    this.loading.set(true);
    this.error.set('');

    this.authService
      .resetPassword({ token: this.token, password: this.form.value.password })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.success.set(true);
        },
        error: (err) => {
          this.loading.set(false);
          if (err.status === 400) {
            this.error.set(err.error?.error ?? 'Link inválido ou expirado. Solicite um novo.');
          } else {
            this.error.set('Erro ao redefinir senha. Tente novamente.');
          }
          console.error('Erro ao redefinir senha:', err);
        },
      });
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }
}
