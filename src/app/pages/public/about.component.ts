import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FilPageComponent } from '../../components/fil-page/fil-page.component';
import { NoeudComponent } from '../../components/noeud/noeud.component';
import { RevealDirective } from '../../directives/reveal.directive';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [RouterLink, FilPageComponent, NoeudComponent, RevealDirective],
  templateUrl: './about.component.html',
  styleUrls: ['./public-pages.css', './about.component.css'],
})
export class AboutComponent {}
