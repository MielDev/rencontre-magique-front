import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/** Nœud qui tient une photo au fil d'or. Il devient un cœur quand le profil est en favori. */
@Component({
  selector: 'app-noeud',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.loved]': 'isLoved' },
  template: '<svg viewBox="0 0 24 22"><path d="M12 21C5 15.5 1 11.6 1 7a5.6 5.6 0 0 1 11-1.8A5.6 5.6 0 0 1 23 7c0 4.6-4 8.5-11 14Z"/></svg>',
  styleUrl: './noeud.component.css'
})
export class NoeudComponent {
  @Input() isLoved = false;
}
