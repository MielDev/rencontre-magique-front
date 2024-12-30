import { TestBed } from '@angular/core/testing';

import { BinancePayService } from './binance-pay.service';

describe('BinancePayService', () => {
  let service: BinancePayService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(BinancePayService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
