import { FormyInputBase } from './model';

/*
 * Extracción de valores de un formulario respondido, pensada para generar
 * documentos (p.ej. Word con docxtemplater o la librería docx).
 */

export interface FormyTableMatrix {
  headers: string[];
  keys: string[];
  rows: any[][];
}

/* Filas de una tabla normalizadas: todas las claves de columna presentes, '' si falta. */
export function tableRows(question: FormyInputBase<any>): { [key: string]: any }[] {
  const columns = question.columns || [];
  const rows: any[] = Array.isArray(question.value) ? question.value : [];
  return rows.map(row => {
    const normalized: { [key: string]: any } = {};
    columns.forEach(col => {
      const v = row ? row[col.key] : undefined;
      normalized[col.key] = v === undefined || v === null ? '' : v;
    });
    return normalized;
  });
}

/* Tabla como cabeceras + matriz de valores, en el orden de las columnas. */
export function tableToMatrix(question: FormyInputBase<any>): FormyTableMatrix {
  const columns = question.columns || [];
  const keys = columns.map(col => col.key);
  return {
    headers: columns.map(col => col.label),
    keys,
    rows: tableRows(question).map(row => keys.map(k => row[k]))
  };
}

/*
 * Mapa clave -> valor de todo el formulario. Las tablas salen como array de
 * objetos por fila y los 'multiple' como array con las claves seleccionadas.
 */
export function formyValues(questions: FormyInputBase<any>[]): { [key: string]: any } {
  const values: { [key: string]: any } = {};
  (questions || []).forEach(q => {
    switch (q.controlType) {
      case 'table':
        values[q.key] = tableRows(q);
        break;
      case 'multiple':
        values[q.key] = (q.options || []).filter(opt => !!opt.value).map(opt => opt.key);
        break;
      case 'separator':
      case 'text':
      case 'image':
        break;
      default:
        values[q.key] = q.value === undefined || q.value === null ? '' : q.value;
    }
  });
  return values;
}
