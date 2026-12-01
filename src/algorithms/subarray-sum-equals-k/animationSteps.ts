import type { AlgorithmType } from '@/types';
import type { UiLocale } from '@/utils/productUi';
import { describeStep, type StepDiagram, type StepFormula } from '@/utils/stepNarrative';

export type StepOperation = 'init' | 'inspect' | 'read' | 'compare' | 'lookup' | 'match' | 'insert' | 'done';
export type NodeStatus = 'idle' | 'current' | 'compare' | 'visited' | 'done';
export type NodeKind = 'array' | 'prefix' | 'hash';

export interface StepNode {
  id: string;
  kind: NodeKind;
  label: string;
  caption?: string;
  prefixValue?: number;
  x: number;
  y: number;
  status: NodeStatus;
  width?: number;
  height?: number;
}

export interface StepRange {
  start: number;
  end: number;
  sum: number;
}

export interface StepArrow {
  id: string;
  fromId: string;
  toId: string;
  text: string;
  kind: 'data-flow';
  route: 'rounded-elbow';
}

export interface AlgorithmStep {
  id: number;
  title: string;
  description: string;
  operation: StepOperation;
  concept: string;
  narration: string;
  why: string;
  formula: StepFormula;
  diagram: StepDiagram;
  chip?: string;
  binding: { anchorIds: string[]; variables: Record<string, string | number> };
  frame: {
    nodes: StepNode[];
    arrows: StepArrow[];
    ranges: StepRange[];
    candidate?: StepRange;
    result: number;
    metrics: { label: string; value: string }[];
  };
}

interface AddStepInput {
  operation: StepOperation;
  focus: number[];
  anchor: string;
  variables: Record<string, number | string>;
  targetPrefix?: number;
  candidate?: StepRange;
  arrows?: StepArrow[];
  titleOverride?: string;
  chip?: string;
  rangesOverride?: StepRange[];
}

const MAX_LENGTH = 8;
export const LANES = {
  arrayLabelY: 128,
  arrayPrefixY: 152,
  arrayY: 204,
  arrayHeight: 62,
  rangeBandY: 262,
  rangeLabelY: 250,
  chipY: 276,
  upperLabelY: 338,
  prefixY: 392,
  prefixHeight: 50,
  hashY: 398,
  hashHeight: 54,
} as const;
const ARRAY_CENTER_X = 600;
const ARRAY_WIDTH = 108;
const PREFIX_WIDTH = 124;
const HASH_WIDTH = 122;
const HASH_COLUMNS = 5;
const HASH_PITCH_X = 164;
const HASH_PITCH_Y = 82;

export function buildAlgorithmSteps(algorithm: AlgorithmType, nums: number[], k: number, locale: UiLocale = 'zh-CN'): AlgorithmStep[] {
  const text = locale === 'en' ? englishText() : chineseText();
  if (nums.length === 0 || nums.length > MAX_LENGTH || nums.some((value) => !Number.isInteger(value) || Math.abs(value) > 100) || !Number.isInteger(k) || Math.abs(k) > 100) {
    throw new RangeError(`Animation input requires 1–${MAX_LENGTH} integers within [-100, 100].`);
  }

  const prefix = [0];
  nums.forEach((value) => prefix.push(prefix[prefix.length - 1] + value));
  const steps: AlgorithmStep[] = [];
  const ranges: StepRange[] = [];
  const visited = new Set<number>();
  const frequencies = new Map<number, number>();
  const hashSlots = new Map<string, number>();
  let result = 0;


  const arrayPitch = nums.length === 1 ? 0 : Math.min(230, 1000 / (nums.length - 1));
  const prefixPitch = Math.min(230, 1000 / nums.length);
  const prefixStartX = ARRAY_CENTER_X - nums.length / 2 * prefixPitch;
  const hashColumnX = (column: number) => ARRAY_CENTER_X + (column - (HASH_COLUMNS - 1) / 2) * HASH_PITCH_X;
  const slotPosition = (slot: number) => ({ x: hashColumnX(slot % HASH_COLUMNS), y: LANES.hashY + Math.floor(slot / HASH_COLUMNS) * HASH_PITCH_Y });
  const slotFor = (key: string) => {
    const existing = hashSlots.get(key);
    if (existing !== undefined) return existing;
    const occupied = new Set(hashSlots.values());
    let slot = 0;
    while (occupied.has(slot)) slot++;
    hashSlots.set(key, slot);
    return slot;
  };

  const addStep = (input: AddStepInput) => {
    const { operation, focus, anchor, variables, targetPrefix, candidate, arrows = [], chip, rangesOverride } = input;
    const first = focus[0];
    const last = focus[focus.length - 1];
    const prefixIndex = Number(variables.index ?? (candidate?.end ?? -1));
    const nodes: StepNode[] = nums.map((value, index) => {
      let status: NodeStatus = 'idle';
      const inCandidate = candidate !== undefined && index >= candidate.start && index <= candidate.end;
      if (operation === 'match' && candidate) status = inCandidate ? 'done' : visited.has(index) ? 'visited' : 'idle';
      else if (operation === 'compare') {
        if (algorithm === 'prefix-sum') status = inCandidate ? 'visited' : visited.has(index) ? 'visited' : 'idle';
        else status = candidate
          ? (index === candidate.end ? 'current' : inCandidate ? 'visited' : visited.has(index) ? 'visited' : 'idle')
          : focus.includes(index) ? 'current' : 'idle';
      }
      else if (operation === 'read' && focus.length > 1) status = index === last ? 'current' : index === first ? 'visited' : 'visited';
      else if (focus.includes(index)) status = operation === 'insert' ? 'visited' : 'current';
      else if (focus.length > 1 && index > first && index < last) status = 'visited';
      else status = visited.has(index) ? 'visited' : 'idle';
      if (operation === 'lookup' && focus.includes(index)) status = 'current';
      const prefixValue = algorithm !== 'brute-force' && prefixIndex >= 0 && index <= prefixIndex ? prefix[index + 1] : undefined;
      return {
        id: `array-${index}`,
        kind: 'array',
        label: String(value),
        caption: String(index),
        prefixValue,
        x: ARRAY_CENTER_X + (index - (nums.length - 1) / 2) * arrayPitch,
        y: LANES.arrayY,
        width: ARRAY_WIDTH,
        height: LANES.arrayHeight,
        status,
      };
    });



    if (algorithm === 'prefix-sum') {
      const builtCount = operation === 'done' || operation === 'compare' || operation === 'match' ? prefix.length : Math.min(prefix.length, Number(variables.index) + 2);
      for (let index = 0; index < builtCount; index++) {
        const marked = operation === 'compare' && candidate !== undefined && (index === candidate.start || index === candidate.end + 1);
        nodes.push({
          id: `prefix-${index}`,
          kind: 'prefix',
          label: `P${index}=${prefix[index]}`,
          x: prefixStartX + index * prefixPitch,
          y: LANES.prefixY,
          width: PREFIX_WIDTH,
          height: LANES.prefixHeight,
          status: marked ? 'compare' : 'idle',
        });
      }
    }

    if (algorithm === 'hash-map') {
      // 表中没有的键绝不画成方块，只在角标与文字里说明“没查到”。
      const visibleKeys = new Set(frequencies.keys());
      Array.from(visibleKeys).sort((a, b) => a - b).forEach((key) => {
        const count = frequencies.get(key) ?? 0;
        const position = slotPosition(slotFor(`stored-${key}`));
        let status: NodeStatus = 'visited';
        const queried = (operation === 'lookup' || operation === 'compare' || operation === 'match') && key === targetPrefix;
        if (queried) status = count > 0 ? (operation === 'match' ? 'done' : 'compare') : 'idle';
        if (operation === 'lookup' && key === targetPrefix && count > 0) status = 'compare';
        if (operation === 'insert' && key === Number(variables.sum)) status = 'current';
        nodes.push({
          id: `hash-${key}`,
          kind: 'hash',
          label: `${key} × ${count}`,
          caption: queried ? text.badgeLookup : undefined,
          x: position.x,
          y: position.y,
          width: HASH_WIDTH,
          height: LANES.hashHeight,
          status,
        });
      });
    }

    // 箭头端点必须真实存在：缺失即丢弃，绝不制造假表项。
    const validArrows = arrows.filter((arrow) => nodes.some((node) => node.id === arrow.fromId) && nodes.some((node) => node.id === arrow.toId));

    const displayedRanges = rangesOverride ?? (candidate ? [candidate] : []);

    const teachingContext = {
      id: steps.length,
      title: '',
      description: '',
      operation,
      concept: operation,
      narration: '',
      why: '',
      formula: { line1: '', line2: '', tone: 'neutral' as const },
      diagram: { kind: 'hash', label: '', cells: [], operators: [], result: '' },
      binding: { anchorIds: [anchor], variables: { ...variables, k } },
      frame: { nodes, arrows: [], ranges: displayedRanges.map((range) => ({ ...range })), candidate, result, metrics: [] },
    } as AlgorithmStep;
    const teaching = describeStep(algorithm, teachingContext, locale);
    steps.push({
      id: steps.length,
      ...teaching,
      title: input.titleOverride ?? teaching.title,
      description: teaching.narration,
      chip,
      operation,
      binding: { anchorIds: [anchor], variables: { ...variables, k } },
      frame: {
        nodes,
        arrows: validArrows,
        ranges: displayedRanges.map((range) => ({ ...range })),
        candidate,
        result,
        metrics: [
          { label: text.metrics[0], value: variables.index === undefined ? '—' : String(variables.index) },
          { label: text.metrics[1], value: String(result) },
          { label: text.metrics[2], value: String(ranges.length) },
        ],
      },
    });
  };

  if (algorithm === 'hash-map') {
    frequencies.set(0, 1);
    addStep({ operation: 'init', focus: [], anchor: 'hash-init', variables: { sum: 0 } });
    let sum = 0;
    for (let index = 0; index < nums.length; index++) {
      const previousSum = sum;
      sum += nums[index];
      visited.add(index);
      addStep({
        operation: 'read', focus: [index], anchor: 'hash-read',
        variables: { index, value: nums[index], previousSum, sum },
      });
      const target = sum - k;
      const matches = frequencies.get(target) ?? 0;
      const queryArrow: StepArrow = {
        id: `query-${index}`, fromId: `array-${index}`, toId: `hash-${target}`,
        text: text.lookupArrow(sum, k, target), kind: 'data-flow', route: 'rounded-elbow',
      };
      addStep({
        operation: matches > 0 ? 'lookup' : 'compare', focus: [index], anchor: 'hash-query',
        variables: { index, sum, target, matches }, targetPrefix: target,
        arrows: matches > 0 ? [queryArrow] : [],
        chip: matches > 0 ? undefined : text.missChip(target),
      });
      if (matches > 0) {
        const starts = Array.from({ length: index + 1 }, (_, start) => start).filter((start) => prefix[index + 1] - prefix[start] === k);
        starts.forEach((start) => ranges.push({ start, end: index, sum: k }));
        result += matches;
        addStep({
          operation: 'match', focus: [index], anchor: 'hash-match',
          variables: { index, sum, target, matches, result, resultBefore: result - matches },
          targetPrefix: target, arrows: [queryArrow],
          candidate: { start: starts[0], end: index, sum: k },
          rangesOverride: starts.map((start) => ({ start, end: index, sum: k })),
          titleOverride: text.matchTitle(result - matches, matches, result),
        });
      }
      frequencies.set(sum, (frequencies.get(sum) ?? 0) + 1);
      addStep({
        operation: 'insert', focus: [index], anchor: 'hash-insert',
        variables: { index, sum, count: frequencies.get(sum) ?? 0 },
        arrows: [{ id: `write-${index}`, fromId: `array-${index}`, toId: `hash-${sum}`, text: text.writeArrow(sum), kind: 'data-flow', route: 'rounded-elbow' }],
      });
    }
    addStep({ operation: 'done', focus: [], anchor: 'hash-done', variables: { result }, titleOverride: text.doneTitle(result, k), rangesOverride: ranges.slice(-3) });
    return steps;
  }

  if (algorithm === 'prefix-sum') {
    addStep({ operation: 'init', focus: [], anchor: 'prefix-init', variables: { prefixIndex: 0, prefix: 0 } });
    for (let index = 0; index < nums.length; index++) {
      addStep({ operation: 'inspect', focus: [index], anchor: 'prefix-init', variables: { index, value: nums[index], prefix: prefix[index] } });
      addStep({
        operation: 'read', focus: [index], anchor: 'prefix-init',
        variables: { index, value: nums[index], previousSum: prefix[index], nextPrefix: prefix[index + 1], sum: prefix[index + 1] },
        chip: `P${index + 1} = ${prefix[index + 1]}`,
      });
    }
  }

  if (algorithm === 'brute-force') addStep({ operation: 'init', focus: [], anchor: 'brute-check', variables: {} });

  for (let start = 0; start < nums.length; start++) {
    let running = 0;
    for (let end = start; end < nums.length; end++) {
      const before = running;
      running += nums[end];
      const sum = algorithm === 'prefix-sum' ? prefix[end + 1] - prefix[start] : running;
      visited.add(end);
      const focus = start === end ? [end] : [start, end];
      const candidate = { start, end, sum };
      if (algorithm === 'brute-force') {
        addStep({
          operation: end === start ? 'inspect' : 'read', focus, anchor: 'brute-add',
          variables: { start, end, index: end, value: nums[end], previousSum: before, sum },
          candidate: { start, end, sum },
        });
      }
      const variables: Record<string, number> = algorithm === 'prefix-sum'
        ? { start, end, index: end, leftPrefix: prefix[start], rightPrefix: prefix[end + 1], sum, leftBoundary: start, rightBoundary: end + 1 }
        : { start, end, index: end, sum };
      addStep({
        operation: 'compare', focus, anchor: algorithm === 'prefix-sum' ? 'prefix-compare' : 'brute-check', variables, candidate,
        titleOverride: text.compareTitle(start, end),
      });
      if (sum === k) {
        result++;
        ranges.push({ start, end, sum });
        addStep({
          operation: 'match', focus, anchor: algorithm === 'prefix-sum' ? 'prefix-match' : 'brute-check',
          variables: { ...variables, result }, candidate,
          titleOverride: text.matchTitle(result - 1, 1, result),
        });
      }
    }
  }
  addStep({ operation: 'done', focus: [], anchor: algorithm === 'prefix-sum' ? 'prefix-done' : 'brute-done', variables: { result }, titleOverride: text.doneTitle(result, k), rangesOverride: ranges.slice(-3) });
  return steps;
}

function chineseText() {
  return {
    metrics: ['当前下标', '累计答案', '命中区间'],
    badgeStore: '历史表',
    badgeLookup: '查到的键',
    readArrow: (sum: number) => `P 累加到 ${sum}`,
    writeArrow: (sum: number) => `登记 ${sum}`,
    lookupArrow: (sum: number, kValue: number, target: number) => `查 ${sum} − ${kValue} = ${target}`,
    missChip: (target: number) => `查 ${target}：表中没有`,
    compareTitle: (start: number, end: number) => `检查区间 [${start}, ${end}]`,
    matchTitle: (before: number, added: number, after: number) => `答案 ${before} + ${added} = ${after}`,
    doneTitle: (result: number, kValue: number) => `完成：共 ${result} 个区间和为 ${kValue}`,
  };
}

function englishText() {
  return {
    metrics: ['Index', 'Count', 'Ranges'],
    badgeStore: 'history',
    badgeLookup: 'queried key',
    readArrow: (sum: number) => `P → ${sum}`,
    writeArrow: (sum: number) => `store ${sum}`,
    lookupArrow: (sum: number, kValue: number, target: number) => `need ${sum} − ${kValue} = ${target}`,
    missChip: (target: number) => `need ${target}: absent`,
    compareTitle: (start: number, end: number) => `Check range [${start}, ${end}]`,
    matchTitle: (before: number, added: number, after: number) => `Answer ${before} + ${added} = ${after}`,
    doneTitle: (result: number, kValue: number) => `Done: ${result} range(s) sum to ${kValue}`,
  };
}
