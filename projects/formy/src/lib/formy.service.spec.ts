import { FormArray, FormGroup } from '@angular/forms';
import { FormyService } from './formy.service';
import { FormyInputBase } from './model/model';

function question(partial: Partial<FormyInputBase<any>>): FormyInputBase<any> {
  return Object.assign(new FormyInputBase<any>({}), partial);
}

function table(partial: Partial<FormyInputBase<any>> = {}): FormyInputBase<any> {
  return question(Object.assign({
    key: 'integrantes', label: 'Integrantes', controlType: 'table',
    columns: [
      { key: 'nombre', label: 'Nombre', controlType: 'textbox', required: true },
      { key: 'edad', label: 'Edad', controlType: 'number' },
      { key: 'vive', label: 'Vive', controlType: 'checkbox', required: true }
    ]
  }, partial));
}

describe('FormyService (tablas)', () => {
  const service = new FormyService();

  it('crea una fila por cada valor existente', () => {
    const form = service.toFormGroup([table({ value: [{ nombre: 'Ana', edad: 30 }, { nombre: 'Luis' }] as any })]);
    const rows = form.get('integrantes') as FormArray;
    expect(rows.length).toBe(2);
    expect(rows.value).toEqual([
      { nombre: 'Ana', edad: 30, vive: false },
      { nombre: 'Luis', edad: '', vive: false }
    ]);
  });

  it('crea el mínimo de filas vacías si no hay valores', () => {
    const form = service.toFormGroup([table({ min: 2 })]);
    expect((form.get('integrantes') as FormArray).length).toBe(2);
  });

  it('una tabla obligatoria sin filas es inválida', () => {
    const form = service.toFormGroup([table({ required: true })]);
    expect(form.get('integrantes').errors.required).toBeTruthy();
  });

  it('valida el mínimo y máximo de filas', () => {
    const form = service.toFormGroup([table({ min: 1, max: 2 })]);
    const rows = form.get('integrantes') as FormArray;
    rows.removeAt(0);
    expect(rows.errors.minlength).toBeTruthy();
    rows.push(service.createTableRow(table()));
    rows.push(service.createTableRow(table()));
    rows.push(service.createTableRow(table()));
    expect(rows.errors.maxlength).toBeTruthy();
  });

  it('una celda obligatoria vacía invalida el formulario; checkbox no se exige', () => {
    const form = service.toFormGroup([table({ value: [{ edad: 3 }] as any })]);
    expect(form.valid).toBe(false);
    ((form.get('integrantes') as FormArray).at(0) as FormGroup).get('nombre').setValue('Ana');
    expect(form.valid).toBe(true);
  });
});
