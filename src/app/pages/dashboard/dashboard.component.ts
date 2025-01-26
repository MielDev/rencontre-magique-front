import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { CompteFictifService } from '../../services/compte-fictif.service';
import { RouterModule, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HeartLoaderComponent } from '../heart-loader/heart-loader.component';
import { Client } from '../../interfaces/client';
import { ClientService } from '../../services/client.service';
import { ConversationService } from '../../services/conversations.service';
import { ChatStateService } from '../../services/chat-state.service';

interface CompteFictif {
  id: number;
  username: string;
  nom: string;
  prenom: string;
  email: string;
  password: string;
  role: string;
  sexe: string;
  age: number;
  ville: string;
  pays: string;
  interresser_par: string;
  situation_matrimoniale: string;
  taille: number;
  forme_du_corps: string;
  langue: string;
  fumeur: boolean;
  scolarite: string;
  profession: string;
  photo_profil: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterModule, CommonModule, HeartLoaderComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',

})
export class DashboardComponent implements OnInit {
  // compte_fictifs: any[] = [];
  // unreadCount = null;
  // shuffledComptes: CompteFictif[] = [];


  compte_fictifs: CompteFictif[] = [];
  filteredComptes: CompteFictif[] = [];

  // Paramètres de pagination

  currentPage = 1;
  itemsPerPage = 12;
  visiblePages: number[] = [];
  isDarkMode: boolean = false;
  isLoading = false;
  // Filtres
  searchTerm = '';
  selectedGender = '';
  ageRange = { min: 18, max: 110 };
  clientInfo: any = {};  // Contient les infos de l'clientistrateur connecté
  clientLog: Client | null = null;  // Les informations détaillées de l'client
  clients: Client[] = [];  // Liste de tous les clientistrateurs

  selectedChat: {
    name: string;
    status: string;
    avatarUrl: string
  } | null = null;

  isModalOpen: boolean = false;
  isMinimized: boolean = false;

  messages = [
    {
      sender: 'Marie',
      content: 'Bonjour, comment ça va ?',
      timestamp: '10:45',
      sentByUser: false
    },
    {
      sender: 'Vous',
      content: 'Ça va très bien, merci !',
      timestamp: '10:46',
      sentByUser: true
    }
  ];
  conversation: any;

  isFilterVisible: boolean = false;
  isMobileFilterVisible: boolean = false; // Pour gérer l'affichage du nouvel aside
  private shuffledComptes: any[] = [];



  constructor(
    private authService: AuthService,
    private compteFictifService: CompteFictifService,
    private clientService: ClientService,
    private conversationService: ConversationService,
    private chatStateService: ChatStateService,
    private router: Router
  ) {
  }



  openChat(name: string, status: string, avatarUrl: string) {
    this.selectedChat = { name, status, avatarUrl };
    this.isModalOpen = true;
    this.isMinimized = false;
  }

  closeChat(event?: Event) {
    if (event) event.stopPropagation();
    this.selectedChat = null;
    this.isModalOpen = false;
    this.isMinimized = false;
  }

  toggleMinimize(event?: Event) {
    if (event) event.stopPropagation();
    this.isMinimized = !this.isMinimized;
  }

  sendMessage(content: string) {
    if (content.trim()) {
      this.isLoading = true;
      this.messages.push({
        sender: 'Vous',
        content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sentByUser: true
      });
      this.isLoading = false;
    }
  }

  ngOnInit(): void {
    this.isLoading = true; // Début du chargement
    this.clientInfo = this.authService.getUserInfo();

    this.clientService.getAllClients().subscribe({
      next: (clients: Client[]) => {
        this.clients = clients;
        this.clientLog = this.clients.find(client => client.id === this.clientInfo?.userId) || null;
        this.isLoading = false; // Fin du chargement
        this.getGeolocation(); // Récupérer la géolocalisation après le chargement des clients
      },
      error: (error) => {
        console.error('Erreur lors de la récupération des clientistrateurs:', error);
        this.isLoading = false; // Fin du chargement en cas d'erreur
      }
    });
    this.fetchCompte_fictifs();
    this.setupAgeSlider();
    this.setupGenderButtons();
    this.setupSearchButton();
    this.updatePagination();
    this.shuffleComptes();


  }

  private getGeolocation(): void {
    navigator.geolocation.getCurrentPosition((position) => {
      const { latitude, longitude } = position.coords;
      // Remplacer l'ancienne API par la nouvelle
      // fetch(`http://ip-api.com/json/${latitude},${longitude}`)
      const apiUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=fr`;
      fetch(apiUrl)
        .then(response => response.json())
        .then(data => {
          const { country, city } = data; // Supposons que l'API retourne ces champs
          this.updateClientLocation(country, city);
        })
        .catch(error => console.error('Erreur lors de la récupération de la géolocalisation:', error));
    });
  }

  private updateClientLocation(country: any, city: any): void {
    console.log('Mise à jour de la localisation:', { country, city });
    if (this.clientLog) {
      if (country && city) {
        this.clientLog.geolocalisation = `${city}, ${country}`;
        console.log('Client log avant mise à jour:', this.clientLog);
        this.clientService.updateClient(this.clientLog.id.toString(), this.clientLog).subscribe({
          next: () => console.log('Géolocalisation mise à jour avec succès'),
          error: (error) => console.error('Une erreur mais vous pouvez continuez:', error)
        });
      } else {
        console.log('Les données de localisation sont manquantes.');
      }
    } else {
      console.log('Aucun client log trouvé pour la mise à jour.');
    }
  }

  private fetchCompte_fictifs(): void {
    this.isLoading = true;
    this.compteFictifService.getCompte_fictifs().subscribe({
      next: (data) => {
        this.compte_fictifs = data;
        console.log("les profil fictif", this.compte_fictifs);
        this.applyFilters();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la récupération des comptes fictifs', error);
        this.isLoading = false;
      }
    });
  }

  private setupAgeSlider(): void {
    const ageSlider = document.getElementById('age-slider') as HTMLInputElement;
    const ageValue = document.getElementById('age-value');

    ageSlider.addEventListener('input', () => {
      const value = ageSlider.value;
      if (ageValue) {
        ageValue.textContent = `18 - ${value}`;
        this.ageRange.max = parseInt(value);
        this.applyFilters();
      }
    });
  }

  private setupGenderButtons(): void {
    const genderButtons = document.querySelectorAll('.gender-btn');

    genderButtons.forEach(button => {
      button.addEventListener('click', () => {
        // Retirer la classe 'active' de tous les boutons
        genderButtons.forEach(btn => {
          btn.classList.remove('active');
          btn.setAttribute('style', 'color: black;');
        });

        // Ajouter la classe 'active' au bouton cliqué
        button.classList.add('active');
        button.setAttribute('style', 'color: white;');

        // Déterminer le genre sélectionné
        const iconElement = button.querySelector('i');
        if (iconElement) {
          if (iconElement.classList.contains('fa-female')) {
            this.selectedGender = 'Femme';
          } else if (iconElement.classList.contains('fa-male')) {
            this.selectedGender = 'Homme';
          } else if (iconElement.classList.contains('fa-transgender')) {
            this.selectedGender = 'Trans';
          }
        }
        this.applyFilters();
      });
    });
  }

  private setupSearchButton(): void {
    const searchInput = document.querySelector('.search-input') as HTMLInputElement;
    const searchButton = document.querySelector('.search-button');

    if (searchButton) {
      searchButton.addEventListener('click', () => {
        this.searchTerm = searchInput.value.toLowerCase();
        this.applyFilters();
      });
    }
  }


  private applyFilters(): void {
    // Filtrer les comptes selon les critères
    this.filteredComptes = this.compte_fictifs.filter(compte => {
      const matchesSearch = !this.searchTerm ||
        compte.prenom.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        compte.ville.toLowerCase().includes(this.searchTerm.toLowerCase());

      const matchesGender = !this.selectedGender ||
        compte.sexe === this.selectedGender;

      const matchesAge = compte.age >= this.ageRange.min &&
        compte.age <= this.ageRange.max;

      return matchesSearch && matchesGender && matchesAge;
    });

    // Mettre à jour shuffledComptes après le filtrage
    this.shuffleComptes();

    // Réinitialiser la pagination à la première page
    this.currentPage = 1;
    this.updatePagination();
  }

  getTotalPages(): number {
    return Math.ceil(this.filteredComptes.length / this.itemsPerPage);
  }

  updatePagination(): void {
    const totalPages = this.getTotalPages();

    // Mettre à jour les pages visibles
    let start = Math.max(1, this.currentPage - 2);
    let end = Math.min(totalPages, start + 4);

    // Ajuster le début si on est proche de la fin
    if (end === totalPages) {
      start = Math.max(1, end - 4);
    }

    this.visiblePages = Array.from(
      { length: end - start + 1 },
      (_, i) => start + i
    );
  }

  changePage(direction: number): void {
    const totalPages = this.getTotalPages();
    const newPage = this.currentPage + direction;

    if (newPage >= 1 && newPage <= totalPages) {
      this.currentPage = newPage;
      this.updatePagination();
    }
  }

  goToPage(page: number): void {
    if (page !== this.currentPage && page >= 1 && page <= this.getTotalPages()) {
      this.currentPage = page;
      this.updatePagination();
    }
  }
  // Ajouter cette méthode


  private shuffleComptes(): void {
    // Utiliser filteredComptes au lieu de compte_fictifs
    this.shuffledComptes = [...this.filteredComptes].sort(() => Math.random() - 0.5);
  }

  // Modifier getPaginatedComptes
  getPaginatedComptes() {
    // Si le tableau mélangé est vide, on le remélange
    if (this.shuffledComptes.length === 0) {
      this.shuffleComptes();
    }

    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;

    return this.shuffledComptes.slice(startIndex, endIndex);
  }


  navigateToChat(profilFictifId: number): void {
    this.isLoading = true;

    this.conversationService.createConversation(this.clientLog!.id, profilFictifId).subscribe({
      next: (conversation) => {
        this.conversation = conversation;

        // Stockez les IDs dans le service
        this.chatStateService.setIds(profilFictifId, this.conversation.id);

        // Navigation simple sans queryParams
        this.router.navigate(['/dashboard/chat']);

        this.isLoading = false;
      },
      error: (error) => {
        console.error('Erreur lors de la récupération de la conversation:', error);
        this.isLoading = false;
      },
    });
  }



  onLogout(): void {
    // Retire le token du local storage et du session storage
    localStorage.removeItem('token');  // Retire le token du local storage
    sessionStorage.removeItem('token'); // {{ edit_1 }} Retire le token du session storage
    // Redirige vers la racine
    this.router.navigate(['/']);  // Assurez-vous d'importer Router dans le constructeur
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.selectedGender = '';
    this.ageRange = { min: 18, max: 110 };
    this.applyFilters(); // Appliquer les filtres après réinitialisation
  }

  toggleFilter() {
    // Logic to toggle the filter display
    this.isFilterVisible = !this.isFilterVisible; // Example toggle logic
  }
  // Toggle pour afficher/masquer l'aside mobile
  toggleMobileFilter(): void {
    this.isMobileFilterVisible = !this.isMobileFilterVisible;
  }
}
