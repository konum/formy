import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormArray, FormGroup } from '@angular/forms';
import { Subscription } from 'rxjs';
import { FormyService } from './formy.service';
import { ConditionValues, evaluateCondition } from './model/condition';
import { FormyInputBase } from './model/model';

@Component({
  standalone: false,
  selector: 'lib-formy',
  templateUrl: './formy.component.html',
  styleUrls: ['./formy.component.css']
})
export class FormyComponent implements OnInit, OnChanges, OnDestroy {

  @Input() questions: FormyInputBase<string>[];
  @Input() questionsJson: string;
  @Input() disabled = false;
  @Input() checkConditions = true;
  @Output() onChange: EventEmitter<any> = new EventEmitter();
  form: FormGroup;
  payLoad = '';
  private changesSub: Subscription;

  constructor(private qcs: FormyService) { }

  ngOnInit() {
    if (!this.questions && !this.questionsJson) {
      return;
    }
    if (!!this.questions && !!this.questionsJson) {
      console.log('Only questions input is used.')
    }
    if (!this.questions && !!this.questionsJson) {
      this.questions = JSON.parse(this.questionsJson);
    }
    this.form = this.qcs.toFormGroup(this.questions);
    if (this.disabled) {
      this.form.disable();
    }
    this.refreshVisibility();
    this.listenChanges();
  }

  private listenChanges() {
    if (!!this.changesSub) {
      this.changesSub.unsubscribe();
    }
    this.changesSub = this.form.valueChanges.subscribe(val => {
      this.refreshVisibility();
      if (this.form.valid) {
        this.questions.forEach(p => {
          if (p.controlType === 'multiple') {
            const checkArray: FormArray = this.form.get(p.key) as FormArray;
            for (let index = 0; index < p.options.length; index++) {
              let option = checkArray.controls.filter((c: any) => c.name === p.options[index].key)[0];
              p.options[index].value = !!option;
            }
          } else {
            p.value = this.form.controls[p.key].value;
          }
        });
        this.onChange.emit(this.questions);
      } else {
        this.onChange.emit(undefined);
      }
    });
  }

  get hasRequired(): boolean {
    return !this.disabled && this.questions.some(q => q.visible
      && (q.required || q.controlType === 'table' && q.columns?.some(c => c.required)));
  }

  checkForm() {
    this.form.markAllAsTouched();
    return this.form.valid;
  }
  checkFormAndEmit() {
    this.form.markAllAsTouched();
    if (this.form.valid) {
      this.onChange.emit(this.questions);
    } else {
      this.onChange.emit(undefined);
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (!!this.questions) {
      this.form = this.qcs.toFormGroup(this.questions);
      this.refreshVisibility();
      this.listenChanges();
    }
  }

  ngOnDestroy() {
    if (!!this.changesSub) {
      this.changesSub.unsubscribe();
    }
  }

  /* Valores contra los que se evalúan las condiciones. Los campos 'multiple'
     guardan la clave de la opción en control.name: el value del FormControl es
     el "on" por defecto del navegador y no sirve para comparar. */
  private conditionValues(): ConditionValues {
    const values: ConditionValues = {};
    this.questions.forEach(q => {
      const ctrl = this.form.controls[q.key];
      if (!ctrl) {
        return; // clave ausente -> desconocida -> se muestra el campo
      }
      values[q.key] = q.controlType === 'multiple'
        ? (ctrl as FormArray).controls.map((c: any) => c.name)
        : ctrl.value;
    });
    return values;
  }

  private refreshVisibility() {
    const values = this.conditionValues();
    this.questions.forEach(q => {
      const visible = !q.condition || !this.checkConditions
        || evaluateCondition(q.condition, values);
      if (visible !== q.visible) {
        this.applyValidators(q, visible);
      }
      q.visible = visible;
    });
  }

  /* Un campo oculto no debe bloquear form.valid. emitEvent:false evita reentrar
     en el subscriber de valueChanges. */
  private applyValidators(question: FormyInputBase<any>, visible: boolean) {
    const ctrl = this.form.controls[question.key];
    if (!ctrl) {
      return;
    }
    ctrl.setValidators(visible ? this.qcs.validatorsFor(question) : null);
    ctrl.updateValueAndValidity({ emitEvent: false });
    /* Las celdas obligatorias de una tabla invalidan el form aunque el FormArray
       no tenga validadores: oculta, se deshabilita entera. */
    if (question.controlType === 'table') {
      if (!visible) {
        ctrl.disable({ emitEvent: false });
      } else if (!this.disabled) {
        ctrl.enable({ emitEvent: false });
      }
    }
  }

  checkCondition(question: FormyInputBase<any>) {
    if (!question.condition || !this.checkConditions) {
      return true;
    }
    return evaluateCondition(question.condition, this.conditionValues());
  }

  onSubmit() {
    this.payLoad = JSON.stringify(this.form.getRawValue());
  }

}
