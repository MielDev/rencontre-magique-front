import { Component } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';

const defaultActivatedRoute = {
  snapshot: {
    paramMap: {
      get: () => null
    },
    queryParamMap: {
      get: () => null
    },
    params: {},
    queryParams: {}
  },
  params: of({}),
  queryParams: of({}),
  paramMap: of({
    get: () => null
  }),
  queryParamMap: of({
    get: () => null
  })
};

const configureTestingModule = TestBed.configureTestingModule.bind(TestBed);

@Component({
  standalone: true,
  template: ''
})
class TestRouteComponent {}

(TestBed as any).configureTestingModule = (moduleDef: any = {}) => {
  TestBed.resetTestingModule();

  return configureTestingModule({
    ...moduleDef,
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([{ path: '**', component: TestRouteComponent }]),
      { provide: ActivatedRoute, useValue: defaultActivatedRoute },
      ...(moduleDef.providers ?? [])
    ]
  });
};
