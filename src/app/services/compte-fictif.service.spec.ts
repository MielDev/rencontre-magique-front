import { TestBed } from '@angular/core/testing';

import { CompteFictifService } from './compte-fictif.service';

describe('CompteFictifService', () => {
  let service: CompteFictifService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CompteFictifService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
