import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, OnInit, inject } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import Swal from 'sweetalert2';

import { PhotoManagerComponent } from '../../components/photo-manager/photo-manager.component';
import { Client } from '../../interfaces/client';
import { getInterestLabels, INTERESTS, toggleInterest } from '../../interests';
import { AuthService } from '../../services/auth.service';
import { ClientService } from '../../services/client.service';
import { traceStrand } from '../acces/coeur';
import { COMPLETION, findOption, Option, ProfileField, ProfileSection, SectionId, SECTIONS } from './profile-sections';

const HEART = { left: 0, top: 0, size: 100 };
/** Contour fermé du cœur, sans les bouts noués, pour découper la photo. */
const HEART_SHAPE = 'M50 95C80 70 100 53 100 29C100 11 87 0 73 0C62 0 53 7 50 19C47 7 38 0 27 0C13 0 0 11 0 29C0 53 20 70 50 95Z';

@Component({
  selector: 'app-profile-client',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, PhotoManagerComponent],
  templateUrl: './profile-client.component.html',
  styleUrl: './profile-client.component.css'
})
export class ProfileClientComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly clientService = inject(ClientService);
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;

  readonly sections = SECTIONS;
  readonly interests = INTERESTS;
  readonly getInterestLabels = getInterestLabels;
  readonly heartShape = HEART_SHAPE;
  readonly strands = [traceStrand(HEART), traceStrand(HEART, true)];

  client: Client | null = null;
  hasError = false;
  /** Un formulaire par partie ouverte : modifier l'une ne ferme pas l'autre. */
  forms: Partial<Record<SectionId, FormGroup>> = {};
  failures: Partial<Record<SectionId, string>> = {};
  savingSection: SectionId | null = null;
  savedSection: SectionId | null = null;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.hasError = false;
    this.clientService.getCurrentClient().subscribe({
      next: client => (this.client = client),
      error: (error) => {
        if (!this.authService.handleInvalidSession(error)) {
          this.hasError = true;
        }
      }
    });
  }

  // ── Affichage ────────────────────────────────────────────
  get photo(): string {
    // « Homme », « homme » ou « Masculin », selon le formulaire d'origine.
    return this.client?.photo_profil || (/^[hm]/i.test(this.client?.sexe ?? '') ? '/img/homme.com.png' : '/img/femme.png');
  }

  get summary(): string {
    const { age, ville, pays } = this.client!;
    return [age ? `${age} ans` : '', ville, pays].filter(Boolean).join(', ');
  }

  get missing(): typeof COMPLETION {
    return COMPLETION.filter(({ key }) => !this.client?.[key]);
  }

  get completion(): number {
    return Math.round((1 - this.missing.length / COMPLETION.length) * 100);
  }

  display(field: ProfileField): string {
    const value = this.client?.[field.key];
    if (value === null || value === undefined || value === '') {
      return '';
    }
    if (field.type === 'date') {
      const date = new Date(String(value));
      return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    }
    return `${findOption(field, value)?.[1] ?? value}${field.suffix ?? ''}`;
  }

  /** Une valeur ancienne, absente de la liste, reste proposée pour ne pas être effacée. */
  getOptions(field: ProfileField): Option[] {
    const value = this.client?.[field.key];
    const isKnown = !value || findOption(field, value);
    return isKnown ? field.options! : [[String(value), String(value)], ...field.options!];
  }

  // ── Modification ─────────────────────────────────────────
  complete({ key, section }: { key: keyof Client; section: SectionId | 'photos' }): void {
    if (section !== 'photos' && !this.forms[section]) {
      this.edit(this.sections.find(({ id }) => id === section)!);
    }
    const target = this.host.querySelector<HTMLElement>(section === 'photos' ? '#photos .add-photo' : key === 'centres_interet' ? '.choices input' : `#field-${key}`)
      ?? this.host.querySelector<HTMLElement>(`#${section}`);
    target?.scrollIntoView({ block: 'center' });
    target?.focus({ preventScroll: true });
  }

  edit(section: ProfileSection): void {
    const controls = section.fields.map(({ key, type, validators, ...field }) => {
      const saved = this.client?.[key] ?? '';
      const value = type === 'interests' ? String(saved).split(',').filter(Boolean)
        : type === 'date' ? String(saved).slice(0, 10)
          : findOption({ key, type, ...field }, saved)?.[0] ?? String(saved);
      return [key, new FormControl(value, validators)];
    });
    this.forms[section.id] = this.fb.group(Object.fromEntries(controls));
    this.failures[section.id] = '';
    this.savedSection = null;
    this.cdr.detectChanges();
    this.host.querySelector<HTMLElement>(`#${section.id} :is(input, select, textarea)`)?.focus({ preventScroll: true });
  }

  cancel(section: ProfileSection): void {
    delete this.forms[section.id];
    this.focusSection(section.id);
  }

  toggleInterest(form: FormGroup, code: string): void {
    const control = form.get('centres_interet')!;
    control.setValue(toggleInterest(control.value, code));
  }

  getError(form: FormGroup, { key }: ProfileField): string {
    const control = form.get(key);
    if (!control?.touched || !control.errors) {
      return '';
    }
    if (control.hasError('required')) {
      return 'Ce champ est obligatoire.';
    }
    return control.hasError('email') ? 'Cette adresse email est invalide.' : 'Le pseudo doit contenir au moins 3 caractères.';
  }

  async save(section: ProfileSection): Promise<void> {
    const form = this.forms[section.id]!;
    if (this.savingSection) {
      return;
    }
    if (form.invalid) {
      form.markAllAsTouched();
      this.cdr.detectChanges();
      this.host.querySelector<HTMLElement>(`#${section.id} .invalid input`)?.focus();
      return;
    }

    const data = new FormData();
    Object.entries(form.value).forEach(([key, value]) => data.append(key, String(value ?? '')));
    this.savingSection = section.id;
    this.failures[section.id] = '';
    try {
      this.client = await firstValueFrom(this.clientService.updateClient(String(this.client!.id), data));
      delete this.forms[section.id];
      this.savedSection = section.id;
      this.focusSection(section.id);
    } catch (error: any) {
      console.error('Erreur lors de la mise a jour:', error);
      // Un refus expliqué par le serveur (adresse déjà prise, âge invalide…), ou une panne.
      const reason = error?.status < 500 && (error.backendError?.message || error.backendError?.error);
      this.failures[section.id] = reason || 'Vos changements n\'ont pas pu être enregistrés. Réessayez.';
    } finally {
      this.savingSection = null;
    }
  }

  private focusSection(id: SectionId): void {
    this.cdr.detectChanges();
    this.host.querySelector<HTMLElement>(`#${id}`)?.focus({ preventScroll: true });
  }

  async deleteAccount(): Promise<void> {
    const coins = Number(this.client?.jeton || 0);
    const coinsText = coins > 0 ? ` Vos ${coins} jeton${coins > 1 ? 's' : ''} seront perdus.` : '';

    const { isConfirmed } = await Swal.fire({
      icon: 'warning',
      title: 'Supprimer votre compte ?',
      text: `Votre profil, vos photos et vos messages seront effacés définitivement.${coinsText} Saisissez votre mot de passe pour confirmer.`,
      input: 'password',
      inputPlaceholder: 'Votre mot de passe',
      inputAttributes: { autocomplete: 'current-password', 'aria-label': 'Votre mot de passe' },
      showCancelButton: true,
      confirmButtonText: 'Supprimer définitivement',
      cancelButtonText: 'Annuler',
      confirmButtonColor: 'var(--el-erreur)',
      cancelButtonColor: 'var(--el-gris)',
      reverseButtons: true,
      showLoaderOnConfirm: true,
      allowOutsideClick: () => !Swal.isLoading(),
      preConfirm: async (password: string) => {
        if (!password) {
          Swal.showValidationMessage('Saisissez votre mot de passe.');
          return false;
        }
        try {
          await firstValueFrom(this.clientService.deleteCurrentClient(password));
          return true;
        } catch (error: any) {
          Swal.showValidationMessage(error?.backendError?.message || 'La suppression a échoué. Réessayez plus tard.');
          return false;
        }
      },
    });

    if (isConfirmed) {
      this.authService.logout();
      Swal.fire({
        icon: 'success',
        title: 'Compte supprimé',
        text: 'Vos informations ont été effacées.',
        confirmButtonColor: 'var(--el-bordeaux)',
      });
    }
  }
}
