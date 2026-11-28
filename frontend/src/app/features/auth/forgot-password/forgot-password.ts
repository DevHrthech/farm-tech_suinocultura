import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css',
})
export class ForgotPasswordComponent {
  form: FormGroup;
  loading = signal(false);
  submitted = signal(false);
  emailError = signal('');
  resendCooldown = signal(0);

  private cooldownTimer: ReturnType<typeof setInterval> | undefined;

  constructor(private fb: FormBuilder, private authService: AuthService) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });

    this.form.get('email')?.valueChanges.subscribe(() => this.updateEmailError());
  }

  private updateEmailError(): void {
    const control = this.form.get('email');
    if (control?.hasError('required')) {
      this.emailError.set('Email é obrigatório');
    } else if (control?.hasError('email')) {
      this.emailError.set('Email inválido');
    } else {
      this.emailError.set('');
    }
  }

  private startCooldown(): void {
    this.resendCooldown.set(60);
    clearInterval(this.cooldownTimer);
    this.cooldownTimer = setInterval(() => {
      const next = this.resendCooldown() - 1;
      if (next <= 0) {
        this.resendCooldown.set(0);
        clearInterval(this.cooldownTimer);
      } else {
        this.resendCooldown.set(next);
      }
    }, 1000);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.updateEmailError();
      return;
    }

    if (this.resendCooldown() > 0) {
      return;
    }

    this.loading.set(true);

    this.authService.forgotPassword({ email: this.form.value.email }).subscribe({
      next: () => {
        this.loading.set(false);
        this.submitted.set(true);
        this.startCooldown();
      },
      error: (err) => {
        this.loading.set(false);
        this.submitted.set(true);
        this.startCooldown();
        console.error('Erro ao solicitar recuperação de senha:', err);
      },
    });
  }
}
