// import { Component } from '@angular/core';

// @Component({
//   selector: 'app-profile',
//   imports: [],
//   templateUrl: './profile.html',
//   styleUrl: './profile.css',
// })
// export class Profile {

// }

import { Component, OnInit } from '@angular/core';
import { AuthService } from '../services/auth';
import { Router } from '@angular/router';

@Component({
  selector: 'app-profile',
  standalone: true,
  templateUrl: './profile.html',
  styleUrl: './profile.css'
})
export class ProfileComponent implements OnInit {

  user: any;

  constructor(private auth: AuthService, private router: Router) {}

  ngOnInit() {
    this.user = this.auth.getUser();
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
