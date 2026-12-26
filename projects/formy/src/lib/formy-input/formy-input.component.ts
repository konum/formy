import { Component, ElementRef, Input } from '@angular/core';
import { FormGroup, FormArray, FormControl } from '@angular/forms';
import { FormyInputBase } from '../model/model';
import { FormyService } from '../formy.service';


let nextId = 0;

@Component({
  standalone: false,
  selector: 'app-formy-input',
  templateUrl: './formy-input.component.html',
  styleUrls: ['./formy-input.component.css']
})
export class FormyInputComponent {
  @Input() question: FormyInputBase<string>;
  @Input() form: FormGroup;
  scale: number[] = [];
  options: any;

  /** Prefijo de los id de etiqueta, ayuda y error: la clave de la pregunta puede traer espacios. */
  readonly uid = `fy-${nextId++}`;

  constructor(private qcs: FormyService, private el: ElementRef<HTMLElement>) { }

  ngOnInit() {
    if (this.question.controlType === 'multiple') {
      this.options = this.question.options.map(p => {
        return { name: p.key, value: !!p.value ? p.value : false };
      });
    }
  }

  onCheckboxChange(name, e) {
    const checkArray: FormArray = this.form.get(this.question.key) as FormArray;
    checkArray.markAsTouched();
    checkArray.markAsDirty();
    if (e.target.checked) {
      let control : any = new FormControl(e.target.value);
      control.name = name;
      checkArray.push(control);
    } else {
      let i: number = 0;
      checkArray.controls.forEach((item: any) => {
        if (item.name === name) {
          checkArray.removeAt(i);
        }
        i++;
      });
    }
    this.form.updateValueAndValidity({emitEvent:true});
  }

  /** El campo son varios controles: el nombre se asocia al grupo, no a un control. */
  get isGroup(): boolean {
    return ['scale', 'multiple', 'table'].includes(this.question.controlType);
  }

  /** Ayuda y error del campo, para los lectores de pantalla. */
  get describedBy(): string | null {
    const ids = [this.question.placeholder && `${this.uid}-help`, this.invalid && `${this.uid}-error`].filter(Boolean);
    return ids.length ? ids.join(' ') : null;
  }

  cellLabel(column: { label: string }, index: number): string {
    return `${column.label}, fila ${index + 1}`;
  }

  /** El botón pulsado puede desaparecer: el foco pasa a la fila nueva o a «Agregar fila». */
  private focusAfterRender(selector: string) {
    setTimeout(() => this.el.nativeElement.querySelector<HTMLElement>(selector)?.focus());
  }

  get rows(): FormArray { return this.form.get(this.question.key) as FormArray; }

  get canAddRow() {
    return this.rows.enabled && (!this.question.max || this.rows.length < this.question.max);
  }

  get canRemoveRow() {
    return this.rows.enabled && this.rows.length > (this.question.min || 0);
  }

  addRow() {
    this.rows.push(this.qcs.createTableRow(this.question));
    this.rows.markAsDirty();
    this.rows.markAsTouched();
    this.focusAfterRender('tbody tr:last-child :is(input, select)');
  }

  removeRow(index: number) {
    this.rows.removeAt(index);
    this.rows.markAsDirty();
    this.rows.markAsTouched();
    this.focusAfterRender('.fy-add-row');
  }

  cellInvalid(index: number, colKey: string) {
    const cell = this.rows.at(index).get(colKey);
    return !!cell && cell.invalid && cell.touched;
  }

  get isValid() { return this.form.controls[this.question.key].valid; }

  get invalid(): boolean {
    const ctrl = this.form.controls[this.question.key];
    return !!ctrl && !!ctrl.errors && ctrl.touched;
  }

  /* En orden de prioridad: la plantilla muestra sólo el primero. */
  get errorMessages(): string[] {
    const errors = this.form.controls[this.question.key]?.errors || {};
    const messages = {
      required: 'Este campo es obligatorio',
      pattern: 'El formato no es válido',
      min: `El valor mínimo es ${this.question.min}`,
      max: `El valor máximo es ${this.question.max}`,
      minlength: `Debe tener al menos ${this.question.min} filas`,
      maxlength: `Puede tener como máximo ${this.question.max} filas`,
      rutValidator: 'El RUT no es válido',
      email: 'El correo no es válido'
    };
    const result = Object.keys(messages).filter(key => !!errors[key]).map(key => messages[key]);
    return result.length > 0 ? result : ['El valor no es válido'];
  }

  numbers() {
    this.scale = [];
    if (!!this.question && this.question.controlType === 'scale') {
      const size = this.question.max - this.question.min;
      for (let index = 0; index <= size; index++) {
        this.scale[index] = index + this.question.min;
      }
    }
    return this.scale;
  }
}
