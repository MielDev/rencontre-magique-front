import { TestBed } from '@angular/core/testing';

import { PaymentEmailService } from './payment-email.service';

describe('PaymentEmailService', () => {
  let service: PaymentEmailService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PaymentEmailService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
