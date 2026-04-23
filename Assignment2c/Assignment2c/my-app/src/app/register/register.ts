// import { Component } from '@angular/core';

// @Component({
//   selector: 'app-register',
//   imports: [],
//   templateUrl: './register.html',
//   styleUrl: './register.css',
// })
// export class Register {

// }

import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth';
import { Router } from '@angular/router';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterModule, CommonModule],
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class RegisterComponent {

  user = { name: '', email: '', password: '', dob: '', class: '', rollNo: '' };
  errors: any = {};

  constructor(private auth: AuthService, private router: Router) {}

  validateForm(): boolean {
    this.errors = {};

    // Validate Name
    if (!this.user.name.trim()) {
      this.errors.name = 'Name is required';
    } else if (this.user.name.trim().length < 3) {
      this.errors.name = 'Name must be at least 3 characters';
    }

    // Validate Email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!this.user.email.trim()) {
      this.errors.email = 'Email is required';
    } else if (!emailRegex.test(this.user.email)) {
      this.errors.email = 'Invalid email format';
    }

    // Validate Password
    if (!this.user.password) {
      this.errors.password = 'Password is required';
    } else if (this.user.password.length < 6) {
      this.errors.password = 'Password must be at least 6 characters';
    }

    // Validate DOB
    if (!this.user.dob) {
      this.errors.dob = 'Date of Birth is required';
    }

    // Validate Class
    if (!this.user.class.trim()) {
      this.errors.class = 'Class is required';
    }

    // Validate Roll No
    if (!this.user.rollNo.trim()) {
      this.errors.rollNo = 'Roll No is required';
    } else if (!/^\d+$/.test(this.user.rollNo)) {
      this.errors.rollNo = 'Roll No must contain only numbers';
    }

    return Object.keys(this.errors).length === 0;
  }

  register() {
    if (this.validateForm()) {
      this.auth.register(this.user);
      alert('Registration Successful');
      this.router.navigate(['/']);
    }
  }
}
