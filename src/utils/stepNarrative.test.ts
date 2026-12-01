import { teachingForStep } from './stepNarrative';
import { buildAlgorithmSteps } from '@/algorithms/subarray-sum-equals-k/animationSteps';

describe('step teaching contracts', () => {
  it.each(['brute-force', 'prefix-sum', 'hash-map'] as const)('%s explains each step in both locales', (algorithm) => {
    for (const locale of ['en', 'zh-CN'] as const) {
      const steps = buildAlgorithmSteps(algorithm, [1, 2, -1], 2, locale);
      const teachings = steps.map((step) => teachingForStep(algorithm, step, locale));
      expect(teachings.every((teaching) => teaching.title && teaching.concept && teaching.narration && teaching.why)).toBe(true);
      expect(teachings.every((teaching) => teaching.narration.trim().length > 12)).toBe(true);
      expect(new Set(teachings.slice(0, 4).map((teaching) => teaching.concept)).size).toBeGreaterThan(2);
    }
  });

  it.each(['brute-force', 'prefix-sum', 'hash-map'] as const)('%s gives a concrete formula and a visual diagram on every step', (algorithm) => {
    for (const locale of ['en', 'zh-CN'] as const) {
      const steps = buildAlgorithmSteps(algorithm, [1, 2, -1], 2, locale);
      steps.forEach((step) => {
        // 每一步都要有一个可以照着算的等式，而不是只有“处理中”。
        expect(step.formula.line1.trim().length).toBeGreaterThan(3);
        expect(step.formula.line2.trim().length).toBeGreaterThan(0);
        expect(step.formula.line1).toMatch(/[=≠−+]|P0|登记|store|Seed|check/i);
        // 图解至少一个方块，并给出结论。
        expect(step.diagram.cells.length).toBeGreaterThan(0);
        expect(step.diagram.result.length).toBeGreaterThan(0);
      });
    }
  });

  it('explains the concrete prefix lookup instead of only naming the operation', () => {
    const steps = buildAlgorithmSteps('hash-map', [1, 2, -1], 2);
    const lookup = steps.find((step) => step.operation === 'lookup' && step.binding.variables.index === 1)!;
    const teaching = teachingForStep('hash-map', lookup, 'zh-CN');
    expect(teaching.title).toBe('查出 1 出现 1 次');
    expect(teaching.narration).toContain('P = 3');
    expect(teaching.narration).toContain('3 − 2 = 1');
    expect(teaching.formula.line1).toBe('P − k = 3 − 2 = 1');
    expect(teaching.why).toContain('左边界');
  });

  it('explains a hash match on the same frame that updates answer and ranges', () => {
    const steps = buildAlgorithmSteps('hash-map', [1, -1, 2], 2);
    const match = steps.find((step) => step.operation === 'match' && step.binding.variables.index === 2)!;
    const teaching = teachingForStep('hash-map', match, 'zh-CN');
    expect(match.frame.result).toBe(2);
    expect(match.frame.ranges.length).toBeGreaterThan(0);
    expect(teaching.narration).toContain('答案 0 → 2');
    expect(teaching.formula.line2).toBe('答案 0 + 2 = 2');
    expect(teaching.why).toContain('不同的历史边界');
  });

  it('distinguishes a scanned number from its accumulated prefix total', () => {
    const steps = buildAlgorithmSteps('hash-map', [1, 2], 8);
    const read = steps.find((step) => step.operation === 'read')!;
    const teaching = teachingForStep('hash-map', read, 'zh-CN');
    expect(teaching.title).toBe('累加 nums[0] = 1');
    expect(teaching.narration).toContain('前缀和 0 + 1 = 1');
    expect(teaching.formula.line1).toBe('P = 0 + 1 = 1');
    expect(read.frame.nodes.find((node) => node.id === 'array-0')?.prefixValue).toBe(1);
  });

  it('separates “value absent” from a zero-frequency compare result', () => {
    const steps = buildAlgorithmSteps('hash-map', [1, 2], 9);
    const miss = steps.find((step) => step.operation === 'compare')!;
    const teaching = teachingForStep('hash-map', miss, 'zh-CN');
    expect(teaching.title).toContain('表里没有');
    expect(teaching.narration).toContain('从未出现过');
    expect(teaching.formula.line2).toBe('表中出现 0 次');
    // 不存在的键不允许画成表格方块。
    expect(miss.frame.nodes.some((node) => node.kind === 'hash' && node.label.includes('✗'))).toBe(false);
    expect(miss.chip).toContain('表中没有');
  });

  it('keeps every prefix comparison tied to its own candidate range', () => {
    const steps = buildAlgorithmSteps('prefix-sum', [1, 2, -1], 2);
    const compares = steps.filter((step) => step.operation === 'compare');
    expect(compares.length).toBeGreaterThan(3);
    compares.forEach((step) => {
      const candidate = step.frame.candidate!;
      expect(step.title).toContain(`[${candidate.start}, ${candidate.end}]`);
      expect(step.formula.line1).toContain(`P${candidate.end + 1}`);
      expect(step.frame.ranges.some((range) => range.start === candidate.start && range.end === candidate.end)).toBe(true);
    });
    // 相邻两步的叙述必须不同，避免“同一条解说连播”。
    compares.slice(1).forEach((step, index) => expect(step.narration).not.toBe(compares[index].narration));
  });
});
