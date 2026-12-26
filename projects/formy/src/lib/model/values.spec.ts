import { FormyInputBase } from './model';
import { formyValues, tableToMatrix } from './values';

function question(partial: Partial<FormyInputBase<any>>): FormyInputBase<any> {
  return Object.assign(new FormyInputBase<any>({}), partial);
}

const integrantes = question({
  key: 'integrantes', label: 'Integrantes', controlType: 'table',
  columns: [
    { key: 'nombre', label: 'Nombre', controlType: 'textbox' },
    { key: 'edad', label: 'Edad', controlType: 'number' }
  ],
  value: [{ nombre: 'Ana', edad: 30 }, { nombre: 'Luis' }] as any
});

describe('formyValues', () => {
  it('devuelve las tablas como array de objetos normalizado', () => {
    const values = formyValues([
      question({ key: 'titulo', label: 'Título', controlType: 'separator' }),
      question({ key: 'nombre', label: 'Nombre', controlType: 'textbox', value: 'Pedro' }),
      question({
        key: 'deps', label: 'Deps', controlType: 'multiple',
        options: [{ key: 'Social', value: true }, { key: 'Turismo', value: false }]
      }),
      integrantes
    ]);
    expect(values).toEqual({
      nombre: 'Pedro',
      deps: ['Social'],
      integrantes: [{ nombre: 'Ana', edad: 30 }, { nombre: 'Luis', edad: '' }]
    });
  });

  it('una tabla sin valor es un array vacío', () => {
    expect(formyValues([question({ key: 't', controlType: 'table', columns: [] })])).toEqual({ t: [] });
  });
});

describe('tableToMatrix', () => {
  it('devuelve cabeceras y filas en el orden de las columnas', () => {
    expect(tableToMatrix(integrantes)).toEqual({
      headers: ['Nombre', 'Edad'],
      keys: ['nombre', 'edad'],
      rows: [['Ana', 30], ['Luis', '']]
    });
  });
});
