import { Component, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { FormyComponent } from '../formy.component';
import { analyzeCondition } from '../model/condition';
import { FormyInputBase, FormyTableColumn } from '../model/model';
@Component({
  standalone: false,
  selector: 'lib-formy-editor',
  templateUrl: './editor.component.html',
  styleUrls: ['./editor.component.css']
})
export class FormyEditorComponent implements OnInit, OnDestroy {
  @Input() questions: FormyInputBase<any>[];
  @Input() questionsJson: string;
  @Input() extended = true;
  @Input() debug = false;
  @Input() disabledTypes: string[] = [];
  @Output() onSave: EventEmitter<any> = new EventEmitter();
  @Output() questionsChange: EventEmitter<FormyInputBase<any>[]> = new EventEmitter();
  @ViewChild("formy", { static: false }) formy: FormyComponent;
  title = 'test-forms';
  testQuestions: FormyInputBase<any>[];
  errors: Map<string, FormyInputBase<any>> = new Map();
  editMode = true;
  showValid = false;
  testValid = true;
  regexHelp = false;
  exportJson=false;
  importJson=false;
  copiado=false;
  jsonInvalido=false;
  jsonToImport='';
  addMenuOpen = false;
  moreMenuOpen = false;
  /* Pantalla angosta: el panel de propiedades se muestra bajo la pregunta activa. */
  narrow = false;
  dragFrom: number = null;
  dropTarget: number = null;
  dropAfter = false;
  private mediaQuery: MediaQueryList;
  private onMediaChange = (e: MediaQueryListEvent) => this.narrow = e.matches;
  regexExamples = [
    { pattern: '[0-9]{6}', label: '6 dígitos', example: '217281' },
    { pattern: '.{10,20}', label: 'Entre 10 y 20 caracteres', example: 'Calle nº10-Dpto 12' },
    { pattern: '[aA-zZ ]{0,10}', label: 'Hasta 10 letras y espacios', example: 'Pablo Casa' },
    { pattern: '[0-9]{3}-[0-9]{3}', label: 'Dos números de 3 cifras con guión', example: '456-123' },
    { pattern: '[aA-zZ0-9À-ÿñÑ ]{0,30}', label: 'Hasta 30 letras o números con acentos', example: 'Iñaqui Pérez 10' },
    { pattern: '[+]{1}[0-9]{11,12}', label: 'Teléfono completo', example: '+56912345112' }
  ];
  types = [
    {
      value: 'dropdown',
      label: 'Opciones'
    },
    {
      value: 'checkbox',
      label: 'Checkbox'
    },
    {
      value: 'textbox',
      label: 'Texto corto'
    },
    {
      value: 'textboxarea',
      label: 'Texto largo'
    }, {
      value: 'number',
      label: 'Número'
    },
    {
      value: 'date',
      label: 'Fecha'
    },
    {
      value: 'time',
      label: 'Hora'
    },
    {
      value: 'scale',
      label: 'Escala'
    },
    {
      value: 'multiple',
      label: 'Selección múltiple'
    },
    {
      value: 'separator',
      label: 'Separador'
    },
    {
      value: 'text',
      label: 'Instrucciones'
    },
    {
      value: 'rut',
      label: 'Rut'
    },
    {
      value: 'email',
      label: 'Email'
    },
    {
      value: 'image',
      label: 'Imágen externa'
    },
    {
      value: 'table',
      label: 'Tabla'
    }
  ]
  columnTypes = [
    { value: 'textbox', label: 'Texto' },
    { value: 'number', label: 'Número' },
    { value: 'date', label: 'Fecha' },
    { value: 'time', label: 'Hora' },
    { value: 'dropdown', label: 'Opciones' },
    { value: 'checkbox', label: 'Checkbox' }
  ]
  ngOnInit() {
    if (!this.questions && !!this.questionsJson) {
      this.questions = JSON.parse(this.questionsJson);
    } else if (!this.questions) {
      this.questions = [];
    }
    this.disabledTypes.forEach(p=>{
      this.types = this.types.filter(type=>type.value !== p);
    });
    if (typeof window !== 'undefined' && !!window.matchMedia) {
      this.mediaQuery = window.matchMedia('(max-width: 900px)');
      this.narrow = this.mediaQuery.matches;
      this.mediaQuery.addEventListener('change', this.onMediaChange);
    }
    /*     setInterval(() => {
          this.questionsChange.emit(this.questions);
        }, 1000) */
  }

  ngOnDestroy() {
    this.mediaQuery?.removeEventListener('change', this.onMediaChange);
  }

  @HostListener('document:click')
  closeMenus() {
    this.addMenuOpen = false;
    this.moreMenuOpen = false;
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.closeMenus();
    this.exportJson = false;
    this.importJson = false;
  }

  get selectedQuestion(): FormyInputBase<any> {
    return this.questions?.find(q => q.selected);
  }

  typeLabel(controlType: string): string {
    return this.types.find(t => t.value === controlType)?.label || controlType;
  }

  /* Firma de la configuración de una pregunta. Si cambia, la vista previa se
     recrea (lib-formy arma su FormGroup sólo al recibir el input). */
  previewKey(question: FormyInputBase<any>): string {
    return JSON.stringify(question, (k, v) =>
      ['value', 'selected', 'error', 'visible'].includes(k) ? undefined : v);
  }

  validateForm(): boolean {
    return this.validateQuestions(this.questions);
  }

  validateQuestions(questions:FormyInputBase<any>[]): boolean {
    this.errors.clear();
    this.checkQuestions(questions);
    questions.forEach(question => {
      if (!question.key) {
        question.error = true;
        this.errors.set(`La clave es obligatoria`, question);
        return;
      } if (!question.label) {
        question.error = true;
        this.errors.set(`${question.key} le falta etiqueta.`, question);
        return;
      }
      if (!question.controlType) {
        question.error = true;
        this.errors.set(`${question.key} el tipo es obligatorio.`, question);
      }
      if (this.questions.filter(p => p.key === question.key).length > 1) {
        question.error = true;
        this.errors.set(`Clave ${question.key} duplicada`, question);
      }
      if (!!question.condition) {
        const analysis = analyzeCondition(question.condition);
        if (!analysis.valid) {
          question.error = true;
          this.errors.set(`Condición inválida en ${question.key}: ${analysis.error}`, question);
        }
        analysis.keys.forEach(key => {
          if (questions.filter(p => p.key === key).length !== 1) {
            question.error = true;
            this.errors.set(`Falta el componente ${key} de la condición "${question.condition}".`, question);
          }
        });
      }

      if (question.controlType === 'dropdown' && (!question.options || question.options.length === 0)) {
        question.error = true;
        this.errors.set(`Faltan opciones en el componentente ${question.key}`, question);
      }

      if (question.controlType === 'table') {
        this.validateTable(question);
      }

      if (!!question.pattern) {
        try {
          let regex = new RegExp(question.pattern);
        } catch (error) {
          question.error = true;
          this.errors.set(`El patrón de ${question.key} es inválido.`, question);
        }
      }
    });
    this.showValid = this.errors.size === 0;
    return this.errors.size === 0;
  }

  private validateTable(question: FormyInputBase<any>) {
    const columns = question.columns || [];
    if (columns.length === 0) {
      question.error = true;
      this.errors.set(`Faltan columnas en la tabla ${question.key}`, question);
    }
    columns.forEach((col, index) => {
      if (!col.key) {
        question.error = true;
        this.errors.set(`La columna ${index + 1} de ${question.key} no tiene clave`, question);
      } else if (columns.filter(p => p.key === col.key).length > 1) {
        question.error = true;
        this.errors.set(`Columna ${col.key} duplicada en ${question.key}`, question);
      }
      if (!col.label) {
        question.error = true;
        this.errors.set(`La columna ${col.key || index + 1} de ${question.key} no tiene etiqueta`, question);
      }
      if (col.controlType === 'dropdown' && (!col.options || col.options.length === 0)) {
        question.error = true;
        this.errors.set(`Faltan opciones en la columna ${col.key} de ${question.key}`, question);
      }
    });
    if (!!question.min && !!question.max && question.min > question.max) {
      question.error = true;
      this.errors.set(`En ${question.key} el mínimo de filas es mayor que el máximo`, question);
    }
  }

  clearValues() {
    this.questions.forEach(p => {
      p.value = undefined;
      if (!!p.options) {
        p.options.forEach(opt => {
          if (!!opt.key) {
            opt.value = false;
          }
        });
      }
    });
  }

  checkQuestions(questions) {
    questions.forEach(question => {
      question.value = '';
      switch (question.controlType) {
        case 'checkbox':
          question.pattern = '';
          question.min = undefined;
          question.max = undefined;
          break;
        case 'dropdown':
          question.options.forEach(opt => {
            if (!!opt.value) {
              opt.key = opt.value;
            } else {
              this.removeOption(question, undefined);
            }
          });
          question.pattern = '';
          question.min = undefined;
          question.max = undefined;
          break;
        case 'multiple':
          question.options.forEach(opt => {
            if (!!opt.key) {
              opt.value = false;
            } else {
              this.removeOption(question, '');
            }
          });

          question.pattern = '';
          question.min = undefined;
          question.max = undefined;
          break;
        case 'separator':
          question.required = false;
          question.pattern = '';
          break;
        case 'text':
          question.required = false;
          question.pattern = '';
          break;
        case 'textbox':
          question.min = undefined;
          question.max = undefined;
          break;
        case 'textboxarea':
          question.min = undefined;
          question.max = undefined;
          break;
        case 'table':
          question.pattern = '';
          question.value = undefined;
          (question.columns || []).forEach(col => {
            if (col.controlType === 'dropdown') {
              col.options = (col.options || []).filter(opt => !!opt.key);
              col.options.forEach(opt => opt.value = opt.key);
            } else {
              delete col.options;
            }
          });
          break;
        case 'rut':
          question.pattern = '';
          question.min = undefined;
          question.max = undefined;
          question.placeholder = 'Sin puntos y con guión'
          break;

        default:
          break;
      }
    });
  }

  upQuestion(question) {
    const index = this.questions.indexOf(question);
    this.moveQuestion(index, index - 1);
  }

  downQuestion(question) {
    const index = this.questions.indexOf(question);
    this.moveQuestion(index, index + 1);
  }

  moveQuestion(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || from >= this.questions.length || to >= this.questions.length) {
      return;
    }
    const questions = this.questions.slice(0);
    const [moved] = questions.splice(from, 1);
    questions.splice(to, 0, moved);
    this.setQuestions(questions);
  }

  /* Reasigna order según la posición y avisa al padre ([(questions)]). */
  private setQuestions(questions: FormyInputBase<any>[]) {
    questions.forEach((q, index) => q.order = index);
    this.questions = questions;
    this.questionsChange.emit(this.questions);
  }

  onDragStart(event: DragEvent, index: number, card: HTMLElement) {
    this.dragFrom = index;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(index));
    event.dataTransfer.setDragImage(card, 20, 20);
  }

  onDragOver(event: DragEvent, index: number) {
    if (this.dragFrom === null) {
      return;
    }
    event.preventDefault();
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.dropTarget = index;
    this.dropAfter = event.clientY > rect.top + rect.height / 2;
  }

  onDrop(event: DragEvent, index: number) {
    if (this.dragFrom === null) {
      return;
    }
    event.preventDefault();
    let to = this.dropAfter ? index + 1 : index;
    if (this.dragFrom < to) {
      to--;
    }
    this.moveQuestion(this.dragFrom, to);
    this.onDragEnd();
  }

  onDragEnd() {
    this.dragFrom = null;
    this.dropTarget = null;
  }


  save() {
    if (this.validateForm()) {
      this.onSave.emit(this.questions);
    }
  }

  select(question) {
    this.questions.forEach(element => {
      element.selected = false;
    });
    question.selected = true;
    question.error = false;
    this.regexHelp = false;
    this.showValid = false;
  }

  backToEdit() {
    this.editMode = true;
    this.clearValues();
  }

  openJson(mode: 'export' | 'import') {
    this.moreMenuOpen = false;
    this.exportJson = mode === 'export';
    this.importJson = mode === 'import';
    this.copiado = false;
    this.jsonInvalido = false;
  }

  test() {
    if (this.validateForm()) {
      this.testQuestions = this.questions.slice(0);
      this.editMode = false;
    }
  }

  validar() {
    if ( this.formy)
      this.testValid = this.formy.checkForm();
  }


  addQuestion(controlType = 'textbox') {
    this.addMenuOpen = false;
    const question = new FormyInputBase({ key: this.uniqueKey('input'), controlType });
    this.setQuestions([...this.questions, question]);
    this.goToQuestion(question);
  }

  duplicateQuestion(question: FormyInputBase<any>) {
    const copy: FormyInputBase<any> = JSON.parse(JSON.stringify(question));
    copy.key = this.uniqueKey(`${question.key}-copia`);
    copy.label = question.label ? `${question.label} (copia)` : '';
    const questions = this.questions.slice(0);
    questions.splice(this.questions.indexOf(question) + 1, 0, copy);
    this.setQuestions(questions);
    this.goToQuestion(copy);
  }

  private uniqueKey(base: string): string {
    let index = this.questions.length;
    let key = `${base}-${index}`;
    while (this.questions.some(q => q.key === key)) {
      key = `${base}-${++index}`;
    }
    return key;
  }

  goToQuestion(question) {
    this.select(question);
    setTimeout(function () {
      document.querySelector(`#question-${question.order}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 200);
  }

  removeQuestion(question) {
    if (confirm(`¿Eliminar pregunta ${question.label || question.key}?`)) {
      const index = this.questions.indexOf(question);
      this.setQuestions(this.questions.filter(p => p !== question));
      const next = this.questions[Math.min(index, this.questions.length - 1)];
      if (next) {
        this.select(next);
      }
    }
  }

  addOption(question: FormyInputBase<any>) {
    !question.options ? question.options = [] : '';
    question.options.push({ key: undefined, value: undefined });
  }

  removeOption(question: FormyInputBase<any>, key) {
    question.options = question.options.filter(p => p.key != key);
  }

  removeOptionItem(question: FormyInputBase<any>, opt) {
    question.options = question.options.filter(p => p !== opt);
  }

  /* Enter en una opción pasa a la siguiente; en la última agrega otra.
     owner es la pregunta o la columna de tabla dueña de las opciones. */
  onOptionEnter(event: Event, list: HTMLElement, owner: { options?: { key: string, value: any }[] }) {
    event.preventDefault();
    const inputs = Array.from(list.querySelectorAll('input'));
    const next = inputs[inputs.indexOf(event.target as HTMLInputElement) + 1];
    if (next) {
      next.focus();
      return;
    }
    !owner.options ? owner.options = [] : '';
    owner.options.push({ key: undefined, value: undefined });
    this.focusLastInput(list);
  }

  focusLastInput(list: HTMLElement) {
    setTimeout(() => {
      const inputs = list.querySelectorAll('input');
      (inputs[inputs.length - 1] as HTMLInputElement)?.focus();
    });
  }


  addColumn(question: FormyInputBase<any>) {
    !question.columns ? question.columns = [] : '';
    question.columns.push({ key: `col-${question.columns.length}`, label: '', controlType: 'textbox' });
  }

  removeColumn(question: FormyInputBase<any>, col: FormyTableColumn) {
    question.columns = question.columns.filter(p => p !== col);
  }

  moveColumn(question: FormyInputBase<any>, index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= question.columns.length) {
      return;
    }
    const columns = question.columns.slice(0);
    [columns[index], columns[target]] = [columns[target], columns[index]];
    question.columns = columns;
  }

  addColumnOption(col: FormyTableColumn) {
    !col.options ? col.options = [] : '';
    col.options.push({ key: undefined, value: undefined });
  }

  removeColumnOption(col: FormyTableColumn, opt) {
    col.options = col.options.filter(p => p !== opt);
  }

  importar(){
    let questions;
    try{
    questions = JSON.parse(this.jsonToImport);
    }catch(error){
      this.jsonInvalido=true;
      return;
    }
    this.jsonInvalido=false;
    if (this.validateQuestions(questions)) {
      this.setQuestions(questions);
      this.editMode = true;
      this.importJson = false;
    }
  }

  copyJson(){
    navigator.clipboard.writeText(JSON.stringify(this.questions)).catch(() => {
      console.error("Unable to copy text");
    });
    this.copiado=true;
    setTimeout(() => this.copiado = false, 2000);
  }
  asJson() {
    return JSON.stringify(this.questions);
  }

  asPrettyJson() {
    return JSON.stringify(this.questions, null, 2);
  }
}
