import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ContentDashComponent } from './content-dash.component';

describe('ContentDashComponent', () => {
  let component: ContentDashComponent;
  let fixture: ComponentFixture<ContentDashComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContentDashComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ContentDashComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
