import { Component, computed, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import Swal from 'sweetalert2';

import { PhotoFallbackDirective } from '../../directives/photo-fallback.directive';
import { Client } from '../../interfaces/client';
import { ClientService, PhotoField } from '../../services/client.service';
import { GuirlandeComponent } from '../guirlande/guirlande.component';
import { NoeudComponent } from '../noeud/noeud.component';
import { preparePhoto } from './prepare-photo';

const FIELDS: PhotoField[] = ['photo_profil', 'photo1', 'photo2', 'photo3', 'photo4'];

@Component({
  selector: 'app-photo-manager',
  standalone: true,
  imports: [GuirlandeComponent, NoeudComponent, PhotoFallbackDirective],
  templateUrl: './photo-manager.component.html',
  styleUrl: './photo-manager.component.css',
})
export class PhotoManagerComponent {
  readonly client = input.required<Client>();
  readonly clientChange = output<Client>();

  readonly dragging = signal(false);
  readonly error = signal('');
  readonly status = signal('');
  /** Cases en cours d'envoi, avec l'aperçu de la nouvelle photo. */
  readonly pending = signal<Partial<Record<PhotoField, string>>>({});
  readonly busy = signal(false);

  readonly slots = computed(() => FIELDS.map((field, index) => ({
    field,
    index,
    saved: !!this.client()[field],
    url: this.pending()[field] || this.client()[field] || '',
    sending: !!this.pending()[field],
  })));
  readonly count = computed(() => FIELDS.filter(field => !!this.client()[field]).length);
  readonly total = FIELDS.length;

  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');
  private readonly clientService = inject(ClientService);
  private target: PhotoField | null = null;

  pick(field: PhotoField): void {
    this.target = field;
    const input = this.fileInput().nativeElement;
    input.multiple = !this.client()[field];
    input.click();
  }

  onFilesPicked(): void {
    const input = this.fileInput().nativeElement;
    const files = Array.from(input.files || []);
    // Permet de choisir deux fois le même fichier de suite.
    input.value = '';
    void this.addPhotos(files, this.target);
  }

  onDragOver(event: DragEvent): void {
    if (event.dataTransfer?.types.includes('Files')) {
      event.preventDefault();
      this.dragging.set(true);
    }
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    void this.addPhotos(Array.from(event.dataTransfer?.files || []), null);
  }

  makeMain(field: PhotoField): Promise<void> {
    return this.save(this.clientService.setMainPhoto(field), 'Photo principale modifiée.');
  }

  async remove(field: PhotoField): Promise<void> {
    const { isConfirmed } = await Swal.fire({
      icon: 'question',
      title: 'Supprimer cette photo ?',
      text: 'Elle sera effacée définitivement.',
      showCancelButton: true,
      confirmButtonText: 'Supprimer',
      cancelButtonText: 'Annuler',
      confirmButtonColor: 'var(--el-erreur)',
      cancelButtonColor: 'var(--el-gris)',
      reverseButtons: true,
    });

    if (isConfirmed) {
      await this.save(this.clientService.deletePhoto(field), 'Photo supprimée.');
    }
  }

  private async addPhotos(files: File[], target: PhotoField | null): Promise<void> {
    if (!files.length || this.busy()) {
      return;
    }

    this.error.set('');
    this.status.set('');

    const replaced = target && this.client()[target] ? target : null;
    const free = FIELDS.filter(field => !this.client()[field]);
    // La case touchée reçoit la première photo, les suivantes vont dans les cases libres.
    const fields = replaced ? [replaced] : [...free].sort((a, b) => Number(b === target) - Number(a === target));

    if (!fields.length) {
      this.error.set('Vous avez déjà 5 photos. Remplacez ou supprimez-en une.');
      return;
    }

    this.busy.set(true);
    this.status.set('Envoi en cours…');
    const previews: string[] = [];

    try {
      const formData = new FormData();
      const pending: Partial<Record<PhotoField, string>> = {};

      for (const [index, file] of files.slice(0, fields.length).entries()) {
        const photo = await preparePhoto(file);
        const preview = URL.createObjectURL(photo);
        previews.push(preview);
        pending[fields[index]] = preview;
        formData.append(fields[index], photo, 'photo.jpg');
        this.pending.set({ ...pending });
      }

      this.clientChange.emit(await firstValueFrom(this.clientService.updateClient(String(this.client().id), formData)));
      this.status.set(previews.length > 1 ? `${previews.length} photos enregistrées.` : 'Photo enregistrée.');

      if (files.length > fields.length) {
        this.error.set(`Seules ${fields.length} photo(s) ont été ajoutées : le maximum est de 5.`);
      }
    } catch (error: any) {
      this.status.set('');
      this.error.set(error?.photoMessage || "L'envoi a échoué. Vérifiez votre connexion et réessayez.");
    } finally {
      this.pending.set({});
      this.busy.set(false);
      previews.forEach(preview => URL.revokeObjectURL(preview));
    }
  }

  private async save(request: Observable<Client>, message: string): Promise<void> {
    this.error.set('');
    this.status.set('');
    this.busy.set(true);

    try {
      this.clientChange.emit(await firstValueFrom(request));
      this.status.set(message);
    } catch {
      this.error.set("La modification n'a pas pu être enregistrée. Réessayez.");
    } finally {
      this.busy.set(false);
    }
  }
}
