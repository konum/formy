import { Injectable } from '@angular/core';
import { FormyInputBase, FormyTableColumn } from './model/model';
import { AbstractControl, FormControl, Validators, FormGroup, FormArray, ValidatorFn } from '@angular/forms';
import { RunDvValidatorDirective, runDvValidator } from './validators/runDv-validator.directive';
import { rutValidator } from './validators/rut-validator.directive';

@Injectable({
  providedIn: 'root'
})
export class FormyService {

  constructor() { }

  validatorsFor(question: FormyInputBase<any>): ValidatorFn[] {
    const validators = [];
    if (question.controlType === 'table') {
      // min/max son número de filas. Validators.required trata [] como vacío.
      if (question.required) {
        validators.push(Validators.required);
      }
      // Validators.minLength da por válido un array vacío.
      const min = question.min;
      if (!!min) {
        validators.push((c: AbstractControl) => (c.value || []).length < min
          ? { minlength: { requiredLength: min, actualLength: (c.value || []).length } } : null);
      }
      if (!!question.max) {
        validators.push(Validators.maxLength(question.max));
      }
      return validators;
    }
    if (!!question.min) {
      validators.push(Validators.min(question.min));
    }
    if (!!question.max) {
      validators.push(Validators.max(question.max));
    }
    if (question.required) {
      if (question.controlType === 'checkbox')
        validators.push(Validators.requiredTrue);
      else
        validators.push(Validators.required);
    }
    if (question.controlType === 'rut') {
      validators.push(rutValidator);
    }
    if (question.controlType === 'email') {
      validators.push(Validators.email);
    }
    return validators;
  }

  toFormGroup(questions: FormyInputBase<string>[]) {
    let group: any = {};

    questions.forEach(question => {
      const validators = this.validatorsFor(question);
      if (question.controlType === 'table') {
        group[question.key] = this.toTableArray(question, validators);
      } else if (question.controlType !== 'multiple') {
        group[question.key] = new FormControl(question.value || '', validators);
      } else {
        /* const arra = [];
        question.options.forEach((opt,index) => {
          arra.push(new FormControl(opt.value || ''));
        }); */
        group[question.key] = new FormArray([], validators);
      }
    });
    const form = new FormGroup(group);
    if (!!group['run'] && !!group['dv']) {
      form.setValidators([runDvValidator]);
    }
    return form;
  }

  /* Una fila de tabla: un FormControl por columna, indexado por la clave de columna. */
  createTableRow(question: FormyInputBase<any>, rowValue: { [key: string]: any } = {}): FormGroup {
    const row: { [key: string]: FormControl } = {};
    (question.columns || []).forEach((col: FormyTableColumn) => {
      const isCheckbox = col.controlType === 'checkbox';
      const initial = rowValue[col.key] !== undefined && rowValue[col.key] !== null
        ? rowValue[col.key]
        : (isCheckbox ? false : '');
      row[col.key] = new FormControl(initial, col.required && !isCheckbox ? [Validators.required] : []);
    });
    return new FormGroup(row);
  }

  private toTableArray(question: FormyInputBase<any>, validators: ValidatorFn[]): FormArray {
    const values: any[] = Array.isArray(question.value) ? question.value : [];
    const rows = values.map(v => this.createTableRow(question, v || {}));
    while (rows.length < (question.min || 0)) {
      rows.push(this.createTableRow(question));
    }
    return new FormArray(rows, validators);
  }
}
