import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CoinbasePayComponent } from './coinbase-pay.component';

describe('CoinbasePayComponent', () => {
  let component: CoinbasePayComponent;
  let fixture: ComponentFixture<CoinbasePayComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CoinbasePayComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CoinbasePayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
