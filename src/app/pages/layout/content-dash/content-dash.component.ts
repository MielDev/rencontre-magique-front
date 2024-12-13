import { Component } from '@angular/core';
import { HeaderDashComponent } from "../header-dash/header-dash.component";
import { RouterModule } from '@angular/router';
import { FooterDashComponent } from "../footer-dash/footer-dash.component";

@Component({
  selector: 'app-content-dash',
  standalone: true,
  imports: [
    RouterModule,
    HeaderDashComponent,
    FooterDashComponent
],
  templateUrl: './content-dash.component.html',
  styleUrl: './content-dash.component.css'
})
export class ContentDashComponent {

}
