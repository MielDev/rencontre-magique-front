import { TestBed } from '@angular/core/testing';

import { CoinbasePayService } from './coinbase-pay.service';

describe('CoinbasePayService', () => {
  let service: CoinbasePayService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CoinbasePayService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
