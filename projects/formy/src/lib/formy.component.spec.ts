import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { FormArray, FormControl } from '@angular/forms';
import { FormyComponent } from './formy.component';
import { FormyModule } from './formy.module';
import { FormyInputBase } from './model/model';

function question(partial: Partial<FormyInputBase<any>>): FormyInputBase<any> {
  return Object.assign(new FormyInputBase<any>({}), partial);
}

describe('FormyComponent (condiciones)', () => {
  let fixture: ComponentFixture<FormyComponent>;
  let component: FormyComponent;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({ imports: [FormyModule] }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(FormyComponent);
    component = fixture.componentInstance;
  });

  it('muestra y oculta el campo al cambiar el valor del que depende', () => {
    component.questions = [
      question({ key: 'acepta', label: 'Acepta', controlType: 'checkbox' }),
      question({ key: 'edad', label: 'Edad', controlType: 'number' }),
      question({ key: 'motivo', label: 'Motivo', controlType: 'textbox', condition: 'acepta=true AND edad>=18' })
    ];
    fixture.detectChanges();

    expect(component.questions[2].visible).toBe(false);

    component.form.controls['acepta'].setValue(true);
    component.form.controls['edad'].setValue('20');
    expect(component.questions[2].visible).toBe(true);

    component.form.controls['edad'].setValue('9');
    expect(component.questions[2].visible).toBe(false);
  });

  it('compara contra las opciones marcadas de un campo multiple', () => {
    component.questions = [
      question({
        key: 'deps', label: 'Departamentos', controlType: 'multiple',
        options: [{ key: 'Social', value: false }, { key: 'Turismo', value: false }]
      }),
      question({ key: 'detalle', label: 'Detalle', controlType: 'textbox', condition: 'deps=Turismo' })
    ];
    fixture.detectChanges();

    expect(component.questions[1].visible).toBe(false);

    // igual que onCheckboxChange: el valor del control es el "on" del navegador
    // y la clave de la opción viaja en control.name
    const array = component.form.get('deps') as FormArray;
    const control: any = new FormControl('on');
    control.name = 'Turismo';
    array.push(control);

    expect(component.questions[1].visible).toBe(true);
  });

  it('un campo oculto y obligatorio no bloquea la validez del formulario', () => {
    component.questions = [
      question({ key: 'acepta', label: 'Acepta', controlType: 'checkbox' }),
      question({ key: 'motivo', label: 'Motivo', controlType: 'textbox', required: true, condition: 'acepta=true' })
    ];
    fixture.detectChanges();

    expect(component.questions[1].visible).toBe(false);
    expect(component.form.valid).toBe(true);

    component.form.controls['acepta'].setValue(true);
    expect(component.questions[1].visible).toBe(true);
    expect(component.form.valid).toBe(false);   // ahora sí exige el motivo

    component.form.controls['motivo'].setValue('porque sí');
    expect(component.form.valid).toBe(true);
  });

  it('respeta los demás validadores al restaurarlos', () => {
    component.questions = [
      question({ key: 'acepta', label: 'Acepta', controlType: 'checkbox' }),
      question({ key: 'correo', label: 'Correo', controlType: 'email', required: true, condition: 'acepta=true' })
    ];
    fixture.detectChanges();

    component.form.controls['acepta'].setValue(true);
    component.form.controls['correo'].setValue('no-es-un-correo');
    expect(component.form.controls['correo'].valid).toBe(false);

    component.form.controls['correo'].setValue('alguien@ejemplo.cl');
    expect(component.form.controls['correo'].valid).toBe(true);
  });

  it('sigue evaluando las condiciones tras reconstruir el formulario', () => {
    component.questions = [
      question({ key: 'acepta', label: 'Acepta', controlType: 'checkbox' }),
      question({ key: 'motivo', label: 'Motivo', controlType: 'textbox', condition: 'acepta=true' })
    ];
    fixture.detectChanges();

    component.questions = [
      question({ key: 'acepta', label: 'Acepta', controlType: 'checkbox' }),
      question({ key: 'motivo', label: 'Motivo', controlType: 'textbox', condition: 'acepta=true' })
    ];
    component.ngOnChanges({});
    fixture.detectChanges();

    expect(component.questions[1].visible).toBe(false);
    component.form.controls['acepta'].setValue(true);
    expect(component.questions[1].visible).toBe(true);
  });

  it('no evalúa condiciones si checkConditions es false', () => {
    component.questions = [
      question({ key: 'acepta', label: 'Acepta', controlType: 'checkbox' }),
      question({ key: 'motivo', label: 'Motivo', controlType: 'textbox', condition: 'acepta=true' })
    ];
    component.checkConditions = false;
    fixture.detectChanges();

    expect(component.questions[1].visible).toBe(true);
  });
});
