import { analyzeCondition, evaluateCondition } from './condition';

describe('evaluateCondition', () => {

  describe('compatibilidad con las condiciones antiguas', () => {
    it('compara un checkbox contra true', () => {
      expect(evaluateCondition('input1=true', { input1: true })).toBe(true);
      expect(evaluateCondition('input1=true', { input1: false })).toBe(false);
    });

    it('acepta == como alias de =', () => {
      expect(evaluateCondition('input1==true', { input1: true })).toBe(true);
      expect(evaluateCondition('input1==true', { input1: false })).toBe(false);
    });

    it('compara números con >=', () => {
      expect(evaluateCondition('edad>=18', { edad: '20' })).toBe(true);
      expect(evaluateCondition('edad>=18', { edad: '17' })).toBe(false);
    });

    it('compara fechas ISO como texto', () => {
      expect(evaluateCondition('fecha>=2021-01-01', { fecha: '2021-06-30' })).toBe(true);
      expect(evaluateCondition('fecha>=2021-01-01', { fecha: '2020-12-31' })).toBe(false);
    });

    it('admite valores con espacios sin comillas', () => {
      expect(evaluateCondition('ciudad=San Pedro', { ciudad: 'San Pedro' })).toBe(true);
      expect(evaluateCondition('ciudad=San Pedro', { ciudad: 'San Pedro de Atacama' })).toBe(false);
    });

    it('un valor vacío comprueba que el campo esté vacío', () => {
      expect(evaluateCondition('campo=', { campo: '' })).toBe(true);
      expect(evaluateCondition('campo=', { campo: 'algo' })).toBe(false);
    });

    it('muestra el campo si la clave no existe', () => {
      expect(evaluateCondition('fantasma=1', {})).toBe(true);
    });

    it('muestra el campo si la condición está vacía', () => {
      expect(evaluateCondition('', { a: '1' })).toBe(true);
      expect(evaluateCondition('   ', { a: '1' })).toBe(true);
    });
  });

  describe('operadores lógicos', () => {
    const values = { a: '1', b: '2', c: '3' };

    it('AND', () => {
      expect(evaluateCondition('a=1 AND b=2', values)).toBe(true);
      expect(evaluateCondition('a=1 AND b=9', values)).toBe(false);
    });

    it('OR', () => {
      expect(evaluateCondition('a=9 OR b=2', values)).toBe(true);
      expect(evaluateCondition('a=9 OR b=9', values)).toBe(false);
    });

    it('AND tiene más precedencia que OR', () => {
      // a=1 OR (b=9 AND c=9)
      expect(evaluateCondition('a=1 OR b=9 AND c=9', values)).toBe(true);
      expect(evaluateCondition('a=9 OR b=2 AND c=9', values)).toBe(false);
    });

    it('los paréntesis cambian la precedencia', () => {
      expect(evaluateCondition('(a=1 OR b=9) AND c=3', values)).toBe(true);
      expect(evaluateCondition('(a=1 OR b=9) AND c=9', values)).toBe(false);
    });

    it('NOT y !', () => {
      expect(evaluateCondition('NOT a=1', values)).toBe(false);
      expect(evaluateCondition('NOT a=9', values)).toBe(true);
      expect(evaluateCondition('!a=9', values)).toBe(true);
      expect(evaluateCondition('NOT (a=1 AND b=9)', values)).toBe(true);
    });

    it('&& y || con y sin espacios', () => {
      expect(evaluateCondition('a=1&&b=2', values)).toBe(true);
      expect(evaluateCondition('a=9||b=2', values)).toBe(true);
      expect(evaluateCondition('a=1 && b=9', values)).toBe(false);
    });

    it('las palabras clave no distinguen mayúsculas', () => {
      expect(evaluateCondition('a=1 and b=2', values)).toBe(true);
      expect(evaluateCondition('a=9 or b=2', values)).toBe(true);
      expect(evaluateCondition('not a=9', values)).toBe(true);
    });

    it('una clave sola comprueba que tenga valor', () => {
      expect(evaluateCondition('a', values)).toBe(true);
      expect(evaluateCondition('a', { a: '' })).toBe(false);
      expect(evaluateCondition('a', { a: false })).toBe(false);
      expect(evaluateCondition('a', { a: 'false' })).toBe(false);
      expect(evaluateCondition('a AND b', values)).toBe(true);
    });
  });

  describe('trampas del analizador léxico', () => {
    it('no confunde AND dentro de una palabra', () => {
      expect(evaluateCondition('ciudad=SAN ANDRES', { ciudad: 'SAN ANDRES' })).toBe(true);
    });

    it('no confunde OR dentro de una palabra', () => {
      expect(evaluateCondition('ciudad=DOLORES', { ciudad: 'DOLORES' })).toBe(true);
      expect(evaluateCondition('ciudad=ORDEN', { ciudad: 'ORDEN' })).toBe(true);
    });

    it('un valor entrecomillado puede contener AND u OR', () => {
      expect(evaluateCondition("f='PERAS AND NARANJAS'", { f: 'PERAS AND NARANJAS' })).toBe(true);
      expect(evaluateCondition('f="PERAS OR NARANJAS"', { f: 'PERAS OR NARANJAS' })).toBe(true);
    });

    it('conserva los paréntesis del valor fuera de un grupo', () => {
      expect(evaluateCondition('ciudad=Santiago (RM)', { ciudad: 'Santiago (RM)' })).toBe(true);
    });

    it('cierra el grupo aunque el valor no lleve comillas', () => {
      expect(evaluateCondition('(ciudad=Santiago) AND a=1', { ciudad: 'Santiago', a: '1' })).toBe(true);
      expect(evaluateCondition('(ciudad=Santiago) AND a=9', { ciudad: 'Santiago', a: '1' })).toBe(false);
    });

    it('un valor sin comillas se come lo que venga hasta un operador lógico', () => {
      // consecuencia de admitir "ciudad=San Pedro": sin AND/OR de por medio no
      // hay forma de saber dónde acaba el valor.
      expect(evaluateCondition('a=1 b=2', { a: '1 b=2', b: '2' })).toBe(true);
      expect(evaluateCondition('a=1 b=2', { a: '1', b: '2' })).toBe(false);
    });

    it('no sustituye claves dentro del valor', () => {
      expect(evaluateCondition('texto=input1', { texto: 'input1', input1: true })).toBe(true);
    });

    it('admite claves con guiones, puntos y otros símbolos', () => {
      expect(evaluateCondition('input-1=a', { 'input-1': 'a', input: 'z' })).toBe(true);
      expect(evaluateCondition('input.a=1', { 'input.a': '1' })).toBe(true);
      expect(evaluateCondition('precio$=1', { 'precio$': '1' })).toBe(true);
    });
  });

  describe('semántica de comparación', () => {
    it('compara como números, no como texto', () => {
      expect(evaluateCondition('escala>=3', { escala: '10' })).toBe(true);
      expect(evaluateCondition('escala<3', { escala: '10' })).toBe(false);
    });

    it('las comillas fuerzan comparación como texto', () => {
      expect(evaluateCondition('codigo>=9', { codigo: '10' })).toBe(true);
      expect(evaluateCondition("codigo>='9'", { codigo: '10' })).toBe(false);
      expect(evaluateCondition("codigo=='007'", { codigo: '007' })).toBe(true);
      expect(evaluateCondition('codigo==007', { codigo: '7' })).toBe(true);
    });

    it('!= y <>', () => {
      expect(evaluateCondition('n!=5', { n: '6' })).toBe(true);
      expect(evaluateCondition('n<>5', { n: '5' })).toBe(false);
    });

    it('trata null y undefined como vacío', () => {
      expect(evaluateCondition('campo=', { campo: null })).toBe(true);
      expect(evaluateCondition('campo=', { campo: undefined })).toBe(true);
    });

    it('distingue el cero y el false del valor vacío', () => {
      expect(evaluateCondition('n=0', { n: 0 })).toBe(true);
      expect(evaluateCondition('n=', { n: 0 })).toBe(false);
      expect(evaluateCondition('c=false', { c: false })).toBe(true);
      expect(evaluateCondition('c=FALSE', { c: false })).toBe(true);
    });
  });

  describe('campos multiple (arrays)', () => {
    it('= comprueba pertenencia', () => {
      expect(evaluateCondition('deps=Turismo', { deps: ['Social', 'Turismo'] })).toBe(true);
      expect(evaluateCondition('deps=Obras', { deps: ['Social', 'Turismo'] })).toBe(false);
    });

    it('!= comprueba que no pertenezca', () => {
      expect(evaluateCondition('deps!=Obras', { deps: ['Social'] })).toBe(true);
      expect(evaluateCondition('deps!=Social', { deps: ['Social'] })).toBe(false);
    });

    it('los relacionales comparan la cantidad de opciones marcadas', () => {
      expect(evaluateCondition('deps>=2', { deps: ['Social', 'Turismo'] })).toBe(true);
      expect(evaluateCondition('deps>=3', { deps: ['Social', 'Turismo'] })).toBe(false);
    });

    it('un valor vacío comprueba que no haya nada marcado', () => {
      expect(evaluateCondition('deps=', { deps: [] })).toBe(true);
      expect(evaluateCondition('deps=', { deps: ['Social'] })).toBe(false);
    });

    it('una clave sola comprueba que haya algo marcado', () => {
      expect(evaluateCondition('deps', { deps: ['Social'] })).toBe(true);
      expect(evaluateCondition('deps', { deps: [] })).toBe(false);
    });
  });

  describe('expresiones inválidas', () => {
    const malformed = ['a=1 AND', '(a=1', '=1', 'AND a=1', "a='sin cerrar", 'a=1 AND (b=2'];

    it('no lanzan y muestran el campo', () => {
      malformed.forEach(c => {
        expect(() => evaluateCondition(c, { a: '1', b: '2' })).not.toThrow();
        expect(evaluateCondition(c, { a: '1', b: '2' })).toBe(true);
      });
    });

    it('respetan el fallback indicado', () => {
      expect(evaluateCondition('(a=1', { a: '1' }, false)).toBe(false);
    });
  });

  it('cachea el árbol, no el resultado', () => {
    expect(evaluateCondition('cache=1', { cache: '1' })).toBe(true);
    expect(evaluateCondition('cache=1', { cache: '2' })).toBe(false);
    expect(evaluateCondition('cache=1', { cache: '1' })).toBe(true);
  });
});

describe('analyzeCondition', () => {
  it('acepta una condición vacía', () => {
    expect(analyzeCondition('')).toEqual({ valid: true, keys: [] });
  });

  it('devuelve las claves referenciadas sin repetir', () => {
    const a = analyzeCondition('(a=1 OR b=2) AND c=3 AND a=1');
    expect(a.valid).toBe(true);
    expect(a.keys).toEqual(['a', 'b', 'c']);
  });

  it('incluye las claves sueltas y las negadas', () => {
    expect(analyzeCondition('NOT a AND b=1').keys).toEqual(['a', 'b']);
  });

  it('marca las condiciones mal formadas con un mensaje', () => {
    const a = analyzeCondition('(a=1');
    expect(a.valid).toBe(false);
    expect(a.error).toBeTruthy();
    expect(a.keys).toEqual([]);
  });
});
