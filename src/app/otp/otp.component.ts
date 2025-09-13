import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-otp',
  templateUrl: './otp.component.html',
  styleUrls: ['./otp.component.css']
})
export class OtpComponent {
  phoneForm!: FormGroup;
  otpForm!: FormGroup;

  otpSent = false;
  statusMessage = '';

  timeLeft: number = 0; // in seconds
  timer: any;

  get minutes(): number {
    return Math.floor(this.timeLeft / 60);
  }

  get seconds(): number {
    return this.timeLeft % 60;
  }

  private apiUrl = 'http://localhost:8080/api/otp';

  constructor(private fb: FormBuilder, private http: HttpClient) {}

  ngOnInit() {
    this.phoneForm = this.fb.group({
      phone: [
        '',
        [
          Validators.required,
          Validators.pattern(/\d{10}$/) // exactly 12 digits, starts with 91
        ]
      ]
    });

    this.otpForm = this.fb.group({
      otp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]]
    });
  }

  /** Step 1: Send OTP */
  sendOtp() {
    if (this.phoneForm.invalid) return;

    const phoneNumber = this.phoneForm.get('phone')?.value;

    this.http
      .post(`${this.apiUrl}/send?phoneNumber=${phoneNumber}`, null, { responseType: 'json' })
      .subscribe({
        next: (res: any) => {
          this.statusMessage = res.message || 'OTP sent successfully!';
          this.otpSent = true;
          this.startTimer(300); // 5 minutes
        },
        error: () => {
          this.statusMessage = '❌ Failed to send OTP. Try again.';
        }
      });
  }

  /** Step 2: Verify OTP */
  verifyOtp() {
    if (this.otpForm.invalid || this.timeLeft <= 0) {
      this.statusMessage = '❌ OTP expired. Please request a new one.';
      return;
    }

    const phoneNumber = this.phoneForm.get('phone')?.value;
    const otp = this.otpForm.get('otp')?.value;

    this.http
      .post(`${this.apiUrl}/verify?phoneNumber=${phoneNumber}&otp=${otp}`, null, { responseType: 'json' })
      .subscribe({
        next: (res: any) => {
          this.statusMessage = res.message || '✅ OTP Verified Successfully!';
          this.clearTimer();
        },
        error: () => {
          this.statusMessage = '❌ OTP Verification Failed!';
        }
      });
  }

  /** Resend OTP */
  resendOtp() {
    this.sendOtp();
  }

  /** Reset everything */
  reset() {
    this.otpSent = false;
    this.statusMessage = '';
    this.clearTimer();
    this.phoneForm.reset();
    this.otpForm.reset();
  }

  /** Timer logic */
  startTimer(seconds: number) {
    this.clearTimer();
    this.timeLeft = seconds;
    this.timer = setInterval(() => {
      if (this.timeLeft > 0) {
        this.timeLeft--;
      } else {
        this.clearTimer();
        this.statusMessage = '⏳ OTP expired. Please request again.';
      }
    }, 1000);
  }

  clearTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
