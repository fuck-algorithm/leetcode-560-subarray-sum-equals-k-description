import type { AlgorithmType } from '@/types';
import type { AlgorithmStep } from '@/algorithms/subarray-sum-equals-k/animationSteps';


type StepTeaching = import('./stepNarrative').StepTeaching;
type Values = import('./stepNarrative').Values;

/** 与核心模块共享的英文本地化讲解。 */
export function englishTeaching(algorithm: AlgorithmType, operation: AlgorithmStep['operation'], v: Values): StepTeaching {
  if (algorithm === 'hash-map') {
    if (operation === 'init') {
      return {
        concept: 'Empty boundary',
        title: 'Seed prefix 0',
        narration: 'Before scanning, record prefix sum 0 with frequency 1.',
        why: 'It is the empty boundary, so ranges that start at index 0 can be counted.',
        formula: { line1: 'P0 = 0', line2: 'recorded once', tone: 'neutral' },
      };
    }
    if (operation === 'read') {
      return {
        concept: 'Accumulate',
        title: `Add nums[${v.index}] = ${v.value}`,
        narration: `Prefix ${v.previousSum} + ${v.value} = ${v.sum}.`,
        why: 'P is the total from index 0 through the current index; it is the right edge of this round.',
        formula: { line1: `P = ${v.previousSum} + ${v.value} = ${v.sum}`, line2: `after nums[${v.index}]`, tone: 'neutral' },
      };
    }
    if (operation === 'lookup' || operation === 'compare' || operation === 'match') {
      const matched = v.matches > 0;
      if (operation === 'match') {
        return {
          concept: 'Match',
          title: `Add ${v.matches} range(s)`,
          narration: `${v.target} occurs ${v.matches} time(s); answer ${v.resultBefore} → ${v.result}.`,
          why: `These ranges all end at ${v.index} but start at different earlier boundaries.`,
          formula: { line1: `P − k = ${v.target}, ${v.matches} time(s)`, line2: `answer ${v.resultBefore} + ${v.matches} = ${v.result}`, tone: 'hit' },
        };
      }
      return {
        concept: 'Lookup',
        title: matched ? `Found ${v.target} ${v.matches} time(s)` : `No entry for ${v.target}`,
        narration: matched
          ? `P = ${v.sum}; P − k = ${v.sum} − ${v.k} = ${v.target}, stored ${v.matches} time(s).`
          : `P = ${v.sum}; P − k = ${v.sum} − ${v.k} = ${v.target}, but it never appeared, so nothing ends here.`,
        why: matched ? `Each occurrence is a left boundary, so ${v.matches} range(s) end at index ${v.index}.` : `A range sums to k only when an earlier prefix equals ${v.target}.`,
        formula: {
          line1: `P − k = ${v.sum} − ${v.k} = ${v.target}`,
          line2: matched ? `stored ${v.matches} time(s)` : 'stored 0 times',
          tone: matched ? 'hit' : 'miss',
        },
      };
    }
    if (operation === 'insert') {
      return {
        concept: 'Record',
        title: `Store prefix ${v.sum}`,
        narration: `Frequency of P = ${v.sum} becomes ${v.count}.`,
        why: 'A later right edge may use it as a left boundary; lookup runs first so a range never reuses its own edge.',
        formula: { line1: `store P = ${v.sum}`, line2: `frequency ${v.count}`, tone: 'neutral' },
      };
    }
    return {
      concept: 'Done',
      title: `Answer = ${v.result}`,
      narration: `All ${v.inputLength} right edges were processed; ${v.result} subarray(s) sum to ${v.k}.`,
      why: 'Every right edge is looked up once, so the scan is O(n).',
      formula: { line1: `answer = ${v.result}`, line2: `k = ${v.k} · ${v.result} ranges`, tone: 'neutral' },
    };
  }

  if (algorithm === 'prefix-sum') {
    if (operation === 'init') {
      return {
        concept: 'First boundary',
        title: 'Create P0 = 0',
        narration: 'The prefix table starts with 0, the total before index 0.',
        why: 'Pj is the sum of all values before boundary j; subtracting two boundaries gives a range sum.',
        formula: { line1: 'P0 = 0', line2: 'first boundary of the table', tone: 'neutral' },
      };
    }
    if (operation === 'read') {
      return {
        concept: 'Build',
        title: `P${v.index + 1} = ${v.sum}`,
        narration: `P${v.index + 1} = P${v.index} + nums[${v.index}] = ${v.previousSum} + ${v.value} = ${v.sum}.`,
        why: 'Each new value adds one more usable boundary.',
        formula: { line1: `P${v.index + 1} = ${v.previousSum} + ${v.value} = ${v.sum}`, line2: `boundary ${v.index + 1} is ready`, tone: 'neutral' },
      };
    }
    if (operation === 'compare' || operation === 'match') {
      const hit = v.rangeSum === v.k;
      return {
        concept: 'Subtract boundaries',
        title: `Check range [${v.start}, ${v.end}]`,
        narration: `Candidate [${v.start}, ${v.end}]: P${v.end + 1} − P${v.start} = ${v.rightPrefix} − ${v.leftPrefix} = ${v.rangeSum}; k = ${v.k}, ${v.rangeSum === v.k ? 'equal' : 'not equal'}.`,
        why: 'The right boundary minus the left boundary is exactly the sum inside the range.',
        formula: {
          line1: `P${v.end + 1} − P${v.start} = ${v.rightPrefix} − ${v.leftPrefix} = ${v.rangeSum}`,
          line2: hit ? `= k，answer +1 = ${v.result}` : `≠ k = ${v.k}`,
          tone: hit ? 'hit' : 'miss',
        },
      };
    }
    return {
      concept: 'Done',
      title: `Answer = ${v.result}`,
      narration: `Every pair of boundaries was checked; ${v.result} range(s) sum to ${v.k}.`,
      why: 'All boundary pairs cover every contiguous range.',
      formula: { line1: `answer = ${v.result}`, line2: `k = ${v.k} · ${v.result} ranges`, tone: 'neutral' },
    };
  }

  if (operation === 'init') {
    return {
      concept: 'Enumerate',
      title: 'Start the range scan',
      narration: 'Fix the left edge, then move the right edge outward.',
      why: 'Every contiguous range is defined by one left and one right edge.',
      formula: { line1: 'left = 0 → enumerate', line2: 'sum restarts at 0', tone: 'neutral' },
    };
  }
  if (operation === 'inspect') {
    return {
      concept: 'Fix the left edge',
      title: `Left edge = index ${v.start}`,
      narration: `Fix left edge ${v.start}; the running sum starts from nums[${v.start}] = ${v.value}.`,
      why: 'The outer loop resets the running sum for each start.',
      formula: { line1: `left = ${v.start}, sum restarts at 0`, line2: `start value nums[${v.start}] = ${v.value}`, tone: 'neutral' },
    };
  }
  if (operation === 'read') {
    return {
      concept: 'Extend',
      title: `Add nums[${v.end}] = ${v.value}`,
      narration: `Range [${v.start}, ${v.end}]: ${v.previousSum} + ${v.value} = ${v.sum}.`,
      why: 'Moving the right edge one step includes exactly one new value.',
      formula: { line1: `sum = ${v.previousSum} + ${v.value} = ${v.sum}`, line2: `range [${v.start}, ${v.end}]`, tone: 'neutral' },
    };
  }
  if (operation === 'compare' || operation === 'match') {
    const hit = v.rangeSum === v.k;
    return {
      concept: 'Compare',
      title: `Check range [${v.start}, ${v.end}]`,
      narration: hit ? `Sum ${v.rangeSum} equals k; answer +1 = ${v.result}.` : `Sum ${v.rangeSum} ≠ k = ${v.k}.`,
      why: hit ? 'This is one valid contiguous subarray.' : 'A range counts only when its sum equals k.',
      formula: {
        line1: `sum = ${v.rangeSum} ${hit ? '= k' : `≠ k = ${v.k}`}`,
        line2: hit ? `answer +1 → ${v.result}` : `range [${v.start}, ${v.end}]`,
        tone: hit ? 'hit' : 'miss',
      },
    };
  }
  return {
    concept: 'Done',
    title: `Answer = ${v.result}`,
    narration: `Every candidate was checked; ${v.result} range(s) sum to ${v.k}.`,
    why: 'The nested loops cover every contiguous range.',
    formula: { line1: `answer = ${v.result}`, line2: `k = ${v.k} · ${v.result} ranges`, tone: 'neutral' },
  };
}
