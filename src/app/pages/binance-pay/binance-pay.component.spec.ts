import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BinancePayComponent } from './binance-pay.component';

describe('BinancePayComponent', () => {
  let component: BinancePayComponent;
  let fixture: ComponentFixture<BinancePayComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BinancePayComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BinancePayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
