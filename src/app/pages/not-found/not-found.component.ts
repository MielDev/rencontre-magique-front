import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="not-found-page">
      <div class="not-found-shell">
        <span class="not-found-code">404</span>
        <h1>Page introuvable</h1>
        <p>Cette adresse n'existe pas ou a été déplacée.</p>
        <a routerLink="/" class="back-home">Retour à l'accueil</a>
      </div>
    </main>
  `,
  styles: [`
    .not-found-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--el-ivoire);
      color: var(--el-encre);
      text-align: center;
      padding: 40px 20px;
    }
    .not-found-shell { max-width: 480px; }
    .not-found-code {
      display: block;
      font-size: clamp(5rem, 20vw, 10rem);
      font-weight: 900;
      color: var(--el-or);
      line-height: 1;
      margin-bottom: 16px;
    }
    h1 { font-size: 1.8rem; font-weight: 800; margin-bottom: 12px; }
    p  { color: var(--el-gris); margin-bottom: 28px; }
    .back-home {
      display: inline-block;
      background: var(--el-champagne);
      color: var(--el-bordeaux);
      padding: 12px 28px;
      border-radius: 8px;
      font-weight: 700;
      text-decoration: none;
      transition: background 0.2s;
    }
    .back-home:hover { background: var(--el-champagne-vif); }
  `]
})
export class NotFoundComponent {}
