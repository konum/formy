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

  describe('tablas', () => {
    const integrantes = () => question({
      key: 'integrantes', label: 'Integrantes', controlType: 'table', min: 1, max: 2,
      columns: [{ key: 'nombre', label: 'Nombre', controlType: 'textbox', required: true }]
    });

    it('agrega filas hasta el máximo y vuelca el valor como array de objetos', () => {
      component.questions = [integrantes()];
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelectorAll('tbody tr').length).toBe(1);

      const add = () => Array.from(el.querySelectorAll('button')).find(b => b.textContent.includes('Agregar fila'));
      add().click();
      fixture.detectChanges();
      expect(el.querySelectorAll('tbody tr').length).toBe(2);
      expect(add()).toBeUndefined();

      const rows = component.form.get('integrantes') as FormArray;
      rows.at(0).get('nombre').setValue('Ana');
      rows.at(1).get('nombre').setValue('Luis');
      expect(component.questions[0].value as any).toEqual([{ nombre: 'Ana' }, { nombre: 'Luis' }]);
    });

    it('una tabla oculta con celdas obligatorias no bloquea el formulario', () => {
      component.questions = [
        question({ key: 'acepta', label: 'Acepta', controlType: 'checkbox' }),
        Object.assign(integrantes(), { condition: 'acepta=true' })
      ];
      fixture.detectChanges();
      expect(component.form.valid).toBe(true);

      component.form.controls['acepta'].setValue(true);
      expect(component.form.valid).toBe(false);
    });

    it('permite condiciones sobre el número de filas', () => {
      component.questions = [
        integrantes(),
        question({ key: 'nota', label: 'Nota', controlType: 'textbox', condition: 'integrantes>=2' })
      ];
      fixture.detectChanges();
      expect(component.questions[1].visible).toBe(false);

      const el: HTMLElement = fixture.nativeElement;
      Array.from(el.querySelectorAll('button')).find(b => b.textContent.includes('Agregar fila')).click();
      expect(component.questions[1].visible).toBe(true);
    });
  });

  describe('accesibilidad', () => {
    const el = () => fixture.nativeElement as HTMLElement;
    const text = (ids: string) => ids.split(' ').map(id => document.getElementById(id)?.textContent.trim()).join(' | ');

    it('un campo obligatorio informa que lo es, su ayuda y su error', () => {
      component.questions = [
        question({ key: 'nombre local', label: 'Nombre', controlType: 'textbox', type: 'text', required: true, placeholder: 'Como en la patente' })
      ];
      fixture.detectChanges();
      const input = el().querySelector('input');
      expect(el().textContent).toContain('son obligatorios');
      expect(input.labels[0].textContent).toContain('Nombre');
      expect(input.getAttribute('aria-required')).toBe('true');
      expect(input.hasAttribute('aria-invalid')).toBe(false);
      expect(text(input.getAttribute('aria-describedby'))).toBe('Como en la patente');

      component.checkForm();
      fixture.detectChanges();
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(text(input.getAttribute('aria-describedby'))).toBe('Como en la patente | Este campo es obligatorio');
    });

    it('los grupos toman el nombre de la pregunta y no dejan etiquetas sin control', () => {
      const options = [{ key: 'Uno', value: false }];
      component.questions = [
        question({ key: 'esc', label: 'Evalúa', controlType: 'scale', min: 1, max: 3, required: true }),
        question({ key: 'mul', label: 'Elige', controlType: 'multiple', options }),
        question({ key: 'tab', label: 'Integrantes', controlType: 'table', min: 1, columns: [{ key: 'n', label: 'Nombre', controlType: 'textbox', required: true }] })
      ];
      fixture.detectChanges();
      const names = Array.from(el().querySelectorAll('[role=radiogroup], [role=group], table'))
        .map(g => text(g.getAttribute('aria-labelledby')));
      expect(names[0]).toContain('Evalúa');
      expect(names[1]).toContain('Elige');
      expect(names[2]).toContain('Integrantes');
      expect(Array.from(el().querySelectorAll('label')).every(l => !!l.control)).toBe(true);
      expect(el().querySelector('td input').getAttribute('aria-label')).toBe('Nombre, fila 1');
    });
  });
});
