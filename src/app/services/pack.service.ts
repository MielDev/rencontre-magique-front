import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class PackService {
  private pack: any;

  constructor() {
    console.log('PackService initialisé');
  }

  setPack(pack: any) {
    this.pack = pack;
  }

  getPack() {
    return this.pack;
  }
}
