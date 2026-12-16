// Pruebas de integridad del contenido pedagógico.
import { describe, it, expect } from 'vitest';
import { LESSONS, ALL_EXERCISES } from './lessons';
import { SECTION_LABELS, type SectionKind } from '../types';
import { GLOSSARY, findTerm } from './glossary';
import { SKILLS } from './curriculum';
import { MISSIONS } from './missions';
import { REMEDIATION } from './remediation';
import { DIAGNOSTIC } from './assessments';
import { CTF } from './ctf';
import { INCIDENT_QUESTIONS } from './incident';
import { M6_OBSERVATIONS } from './assessment-m6';
import { CHECKS } from '../engine/terminal/checks';

const terms = (t: string) => [...t.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1]);
const KINDS = Object.keys(SECTION_LABELS) as SectionKind[];

describe('contenido', () => {
  it('cada lección tiene los 14 pasos pedagógicos, en orden', () => {
    for (const l of LESSONS) expect(l.sections.map((s) => s.kind), l.id).toEqual(KINDS);
  });

  it('todos los [[términos]] existen en el glosario', () => {
    const texts = [...LESSONS.flatMap((l) => l.sections.flatMap((s) => [s.body, ...(s.exercises ?? []).flatMap((e) => [e.prompt, e.explanation, ...e.hints])]))];
    const missing = texts.flatMap(terms).filter((t) => !findTerm(t));
    expect([...new Set(missing)]).toEqual([]);
  });

  it('el glosario no tiene relaciones rotas ni ids duplicados', () => {
    const ids = GLOSSARY.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const g of GLOSSARY) for (const r of g.related) expect(ids, `${g.id} → ${r}`).toContain(r);
    for (const g of GLOSSARY) for (const ref of g.refs ?? []) expect(ref.url).toMatch(/^https:\/\//);
  });

  it('ejercicios: ids únicos, habilidad existente y respuesta válida', () => {
    const all = [...LESSONS.flatMap((l) => l.sections.flatMap((s) => s.exercises ?? [])), ...REMEDIATION, ...DIAGNOSTIC];
    const ids = all.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const skillIds = SKILLS.map((s) => s.id);
    for (const e of all) {
      expect(skillIds, e.id).toContain(e.skill);
      if (e.type === 'mcq') { expect(e.answer).toBeGreaterThanOrEqual(0); expect(e.answer).toBeLessThan(e.options.length); }
      if (e.type === 'text') expect(e.accept.length).toBeGreaterThan(0);
      if (e.type === 'order') expect(e.items.length).toBeGreaterThan(1);
      if (e.type === 'code') { expect(e.tests).toContain('# test:'); expect(e.solution.length).toBeGreaterThan(0); }
      if (e.type === 'terminal') expect(CHECKS[e.check], e.id).toBeTypeOf('function');
    }
    expect(ALL_EXERCISES.size).toBeGreaterThanOrEqual(ids.length - DIAGNOSTIC.length);
  });

  it('cada lección termina con al menos un ejercicio de evaluación', () => {
    for (const l of LESSONS) expect(l.sections.find((s) => s.kind === 'evaluacion')?.exercises?.length ?? 0, l.id).toBeGreaterThan(0);
  });

  it('prerrequisitos y habilidades de misiones existen', () => {
    const skillIds = SKILLS.map((s) => s.id);
    for (const s of SKILLS) for (const p of s.prereqs) expect(skillIds, s.id).toContain(p);
    for (const m of MISSIONS) { expect(skillIds).toContain(m.skill); for (const r of m.requires) expect(skillIds, m.id).toContain(r); }
  });

  it('preguntas del incidente y de la misión 6 son consistentes', () => {
    for (const q of INCIDENT_QUESTIONS) {
      if (q.type === 'text') expect(q.accept?.length).toBeGreaterThan(0);
      else for (const a of [q.answer].flat()) expect(a as number).toBeLessThan(q.options!.length);
    }
    for (const o of M6_OBSERVATIONS) if (o.expected === 'hallazgo') { expect(o.severities?.length).toBeGreaterThan(0); expect(o.remediationKeywords?.length).toBeGreaterThan(0); }
  });

  it('los CTF tienen enunciado y pistas', () => {
    for (const c of CTF) { expect(c.statement.length).toBeGreaterThan(20); expect(c.hints.length).toBeGreaterThan(0); }
  });
});

import { checkFlag } from './ctf';
import { Shell } from '../engine/terminal/shell';

describe('CTF resolubles con el material de la plataforma', () => {
  it('cada respuesta se deriva de los datos o del laboratorio', async () => {
    const hex = CTF.find((c) => c.id === 'ctf-hex')!.data!.split(' ').map((h) => String.fromCharCode(parseInt(h, 16))).join('');
    expect(await checkFlag('ctf-hex', hex)).toBe(true);
    const rol = JSON.parse(Buffer.from(CTF.find((c) => c.id === 'ctf-b64')!.data!, 'base64').toString()).rol;
    expect(await checkFlag('ctf-b64', rol)).toBe(true);
    const sh = new Shell();
    const oculto = sh.run('cat .oculto').out.trim().split(/\s+/)[0];
    expect(await checkFlag('ctf-oculto', oculto)).toBe(true);
    const ip = sh.run('grep Failed /var/log/auth.log').out.match(/from (\S+)/)![1];
    expect(await checkFlag('ctf-fallidos', ip)).toBe(true);
    expect(await checkFlag('ctf-subred', '10.20.30.94')).toBe(true);
    expect(await checkFlag('ctf-subred', '10.20.30.95')).toBe(false);
    expect(await checkFlag('ctf-sqli', '  LAB-FLAG-SQLI-7F3A ')).toBe(true);
  });
});
