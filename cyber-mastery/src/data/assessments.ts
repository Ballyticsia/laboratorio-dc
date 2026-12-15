// Evaluación diagnóstica y evaluaciones acumulativas por fase.
import type { McqExercise } from '../types';

const NOSE = 'No lo sé todavía';

/** Diagnóstico: cada pregunta tiene "No lo sé" como opción válida, sin penalización. */
export const DIAGNOSTIC: McqExercise[] = [
  { id: 'd1', type: 'mcq', skill: 'hw', prompt: '¿Qué componente pierde su contenido al apagar el computador?', options: ['El disco duro', 'La memoria RAM', 'El teclado', NOSE], answer: 1, hints: [], explanation: 'La RAM es volátil.' },
  { id: 'd2', type: 'mcq', skill: 'binario', prompt: '¿Cuánto vale 1010 (binario) en decimal?', options: ['10', '1010', '5', NOSE], answer: 0, hints: [], explanation: '8 + 2 = 10.' },
  { id: 'd3', type: 'mcq', skill: 'archivos', prompt: '¿Cuál es una ruta absoluta en Linux?', options: ['documentos/a.txt', '/etc/hosts', '../a.txt', NOSE], answer: 1, hints: [], explanation: 'Empieza con /.' },
  { id: 'd4', type: 'mcq', skill: 'terminal', prompt: '¿Qué hace el comando pwd?', options: ['Cambia la contraseña', 'Muestra la carpeta actual', 'Apaga el equipo', NOSE], answer: 1, hints: [], explanation: 'print working directory.' },
  { id: 'd5', type: 'mcq', skill: 'permisos', prompt: '¿Qué significa el permiso 600 en Linux?', options: ['Todos pueden leer', 'Solo el propietario lee y escribe', 'Solo se puede ejecutar', NOSE], answer: 1, hints: [], explanation: 'rw-------' },
  { id: 'd6', type: 'mcq', skill: 'py-variables', prompt: 'En Python, ¿qué tipo devuelve input()?', options: ['int', 'str', 'bool', NOSE], answer: 1, hints: [], explanation: 'Siempre texto.' },
  { id: 'd7', type: 'mcq', skill: 'py-condicionales', prompt: 'En Python, ¿qué palabra se usa para "si no, si…"?', options: ['else if', 'elif', 'elseif', NOSE], answer: 1, hints: [], explanation: 'elif.' },
  { id: 'd8', type: 'mcq', skill: 'ip', prompt: 'Con máscara /24, ¿están 10.0.0.5 y 10.0.1.5 en la misma red?', options: ['Sí', 'No', 'Depende del cable', NOSE], answer: 1, hints: [], explanation: 'El tercer número difiere.' },
  { id: 'd9', type: 'mcq', skill: 'cia', prompt: 'Un ataque que deja una web fuera de servicio afecta principalmente a la…', options: ['Confidencialidad', 'Integridad', 'Disponibilidad', NOSE], answer: 2, hints: [], explanation: 'Disponibilidad.' },
  { id: 'd10', type: 'mcq', skill: 'sqli', prompt: '¿Cuál es la defensa principal contra la inyección SQL?', options: ['Ocultar los errores', 'Consultas parametrizadas', 'Usar HTTPS', NOSE], answer: 1, hints: [], explanation: 'Parametrizar separa estructura y datos.' },
];

export const NOSE_LABEL = NOSE;

/** Evaluaciones acumulativas: toman ejercicios de evaluación de las lecciones de la fase. */
export const PHASE_EXAMS = [
  { id: 'exam-f0', title: 'Evaluación acumulativa — Fase 0', phase: 'f0' },
  { id: 'exam-f1', title: 'Evaluación acumulativa — Fase 1', phase: 'f1' },
  { id: 'exam-f2', title: 'Evaluación acumulativa — Fase 2', phase: 'f2' },
  { id: 'exam-f3', title: 'Evaluación acumulativa — Fase 3', phase: 'f3' },
  { id: 'exam-f4f5', title: 'Evaluación acumulativa — Fases 4 y 5', phase: 'f4f5' },
];
