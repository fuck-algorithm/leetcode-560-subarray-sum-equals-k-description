import type { AlgorithmType } from '@/types';
import type { AlgorithmStep } from '@/algorithms/subarray-sum-equals-k/animationSteps';
import { englishTeaching } from './stepNarrativeEn';
import { chineseTeaching } from './stepNarrativeZh';
import { chineseDiagram, englishDiagram } from './stepDiagram';

export interface StepFormula {
  line1: string;
  line2: string;
  tone: 'hit' | 'miss' | 'neutral';
}

export type DiagramKind = 'hash' | 'brute' | 'prefix';

export interface StepDiagram {
  kind: DiagramKind;
  label: string;
  /** 参与运算的方块，按出现顺序绘制。 */
  cells: { text: string; tone: 'left' | 'right' | 'target' | 'answer' | 'muted' }[];
  /** 从方块连到下一方块 / 结果的记号。 */
  operators: ('minus' | 'equal' | 'plus' | 'gbullet')[];
  result: string;
}

export interface StepTeaching {
  concept: string;
  title: string;
  narration: string;
  why: string;
  formula: StepFormula;
}

export interface Values {
  index: number;
  value: string;
  k: number;
  sum: number;
  previousSum: number;
  target: number;
  matches: number;
  count: number;
  result: number;
  resultBefore: number;
  start: number;
  end: number;
  rangeSum: number;
  leftPrefix: number;
  rightPrefix: number;
  inputLength: number;
  hit: boolean;
}

export const numeric = (value: unknown, fallback = 0): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export function stepValues(step: AlgorithmStep): Values {
  const vars = step.binding.variables;
  const candidate = step.frame.candidate;
  const arrayNodes = step.frame.nodes.filter((node) => node.id.startsWith('array-'));
  const index = numeric(vars.index, candidate?.end ?? 0);
  const k = numeric(vars.k);
  const sum = numeric(vars.sum ?? vars.nextPrefix, candidate?.sum ?? 0);
  const result = numeric(vars.result, step.frame.result);
  const values: Values = {
    index,
    value: String(vars.value ?? arrayNodes.find((node) => node.id === `array-${index}`)?.label ?? '0'),
    k,
    sum,
    previousSum: numeric(vars.previousSum, sum - numeric(vars.value)),
    target: numeric(vars.target, sum - k),
    matches: numeric(vars.matches),
    count: numeric(vars.count),
    result,
    resultBefore: numeric(vars.resultBefore, result - numeric(vars.matches)),
    start: numeric(vars.start, candidate?.start ?? index),
    end: numeric(vars.end, candidate?.end ?? index),
    rangeSum: candidate?.sum ?? sum,
    leftPrefix: numeric(vars.leftPrefix),
    rightPrefix: numeric(vars.rightPrefix),
    inputLength: arrayNodes.length,
    hit: (candidate?.sum ?? sum) === k,
  };
  return values;
}

export function teachingForStep(
  algorithm: AlgorithmType,
  step: AlgorithmStep,
  locale: 'en' | 'zh-CN',
): StepTeaching {
  const values = stepValues(step);
  const localized = locale === 'en' ? englishTeaching : chineseTeaching;
  return localized(algorithm, step.operation, values);
}

/** 讲解 + 图解：画布下方的“方块运算”视觉解释。 */
export function describeStep(algorithm: AlgorithmType, step: AlgorithmStep, locale: 'en' | 'zh-CN'): StepTeaching & { diagram: StepDiagram } {
  const teaching = teachingForStep(algorithm, step, locale);
  const variables = stepValues(step);
  const diagram = locale === 'en'
    ? englishDiagram(algorithm, step.operation, variables)
    : chineseDiagram(algorithm, step.operation, variables);
  return { ...teaching, diagram };
}
