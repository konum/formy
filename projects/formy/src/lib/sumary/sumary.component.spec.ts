import { waitForAsync, ComponentFixture, TestBed } from '@angular/core/testing';

import { FormySumaryComponent } from './sumary.component';

describe('FormySumaryComponent', () => {
  let component: FormySumaryComponent;
  let fixture: ComponentFixture<FormySumaryComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ FormySumaryComponent ]
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FormySumaryComponent);
    component = fixture.componentInstance;
    component.answers = [];
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
