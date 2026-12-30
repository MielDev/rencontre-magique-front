import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';

/**
 * Titre et description propres à chaque page publique.
 * Les pages sans `title` ni `data.description` gardent les valeurs de index.html.
 */
@Injectable()
export class SeoTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);

  private readonly defaultTitle = this.title.getTitle();
  private readonly defaultDescription = this.meta.getTag('name="description"')?.content ?? '';

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const title = this.buildTitle(snapshot);
    this.title.setTitle(title ? `${title} | EasyLova` : this.defaultTitle);

    let route: ActivatedRouteSnapshot = snapshot.root;
    while (route.firstChild) {
      route = route.firstChild;
    }

    this.meta.updateTag({
      name: 'description',
      content: route.data['description'] ?? this.defaultDescription,
    });
  }
}
