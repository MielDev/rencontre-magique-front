import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-heart-loader',
  template: `
    <div class="heart-loader-container" *ngIf="isLoading" [ngClass]="{'dark-mode': darkMode}">
      <div class="heart-wrapper">
        <div class="heart-loader">
          <div class="pulse"></div>
        </div>
        <div class="loading-text">{{ loadingText }}</div>
      </div>
    </div>
  `,
  standalone: true,
  imports: [CommonModule],
  styles: [`
    .heart-loader-container {
      display: flex;
      justify-content: center;
      align-items: center;
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(255, 255, 255, 0.5);  /* Modifié pour plus de transparence */
      backdrop-filter: blur(5px);  /* Ajout d'un effet de flou */
      z-index: 9999;
      transition: background-color 0.3s ease;
    }

    .dark-mode {
      background-color: rgba(0, 0, 0, 0.5);  /* Mode sombre plus transparent */
    }

    .dark-mode .loading-text {
      color: #ffffff;
      text-shadow: 0 0 10px rgba(0, 0, 0, 0.5);  /* Ombre pour meilleure lisibilité */
    }

    .heart-wrapper {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
      padding: 30px;
      border-radius: 15px;
      background-color: rgba(255, 255, 255, 0.1);  /* Fond légèrement visible */
      backdrop-filter: blur(10px);  /* Flou plus prononcé pour le wrapper */
    }

    .heart-loader {
      position: relative;
      width: 100px;
      height: 90px;
      animation: heartbeat 1.2s infinite cubic-bezier(0.215, 0.61, 0.355, 1);
    }

    .heart-loader:before,
    .heart-loader:after {
      position: absolute;
      content: "";
      left: 50px;
      top: 0;
      width: 50px;
      height: 80px;
      background: linear-gradient(135deg, #ff3366 0%, #ff0044 100%);
      border-radius: 50px 50px 0 0;
      transform: rotate(-45deg);
      transform-origin: 0 100%;
      box-shadow: 0 0 20px rgba(255, 51, 102, 0.3);
    }

    .heart-loader:after {
      left: 0;
      transform: rotate(45deg);
      transform-origin: 100% 100%;
    }

    .pulse {
      position: absolute;
      width: 100%;
      height: 100%;
      background: inherit;
      animation: pulse 2s infinite;
      z-index: -1;
    }

    .loading-text {
      font-family: 'Arial', sans-serif;
      font-size: 18px;
      color: #333;
      letter-spacing: 2px;
      animation: fadeInOut 2s infinite;
      text-shadow: 0 0 10px rgba(255, 255, 255, 0.5);  /* Ombre pour meilleure lisibilité */
    }

    @keyframes heartbeat {
      0% { transform: scale(0.8); }
      5% { transform: scale(0.9); }
      10% { transform: scale(0.8); }
      15% { transform: scale(1); }
      25% { transform: scale(0.8); }
      35% { transform: scale(1); }
      50% { transform: scale(0.8); }
      100% { transform: scale(0.8); }
    }

    @keyframes pulse {
      0% {
        transform: scale(1);
        opacity: 0.3;
      }
      50% {
        transform: scale(1.4);
        opacity: 0;
      }
      100% {
        transform: scale(1);
        opacity: 0.3;
      }
    }

    @keyframes fadeInOut {
      0% { opacity: 0.4; }
      50% { opacity: 1; }
      100% { opacity: 0.4; }
    }
  `]
})
export class HeartLoaderComponent {
  @Input() isLoading: boolean = false;
  @Input() darkMode: boolean = false;
  @Input() loadingText: string = 'Chargement...';
}