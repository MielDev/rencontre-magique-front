import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PaiementStep2Component } from './paiement-step-2.component';

describe('PaiementStep2Component', () => {
  let component: PaiementStep2Component;
  let fixture: ComponentFixture<PaiementStep2Component>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaiementStep2Component]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PaiementStep2Component);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
