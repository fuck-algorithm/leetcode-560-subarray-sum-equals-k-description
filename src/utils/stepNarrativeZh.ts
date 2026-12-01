import type { AlgorithmType } from '@/types';
import type { AlgorithmStep } from '@/algorithms/subarray-sum-equals-k/animationSteps';


type StepTeaching = import('./stepNarrative').StepTeaching;
type Values = import('./stepNarrative').Values;

/** 与核心模块共享的中文本地化讲解。 */
export function chineseTeaching(algorithm: AlgorithmType, operation: AlgorithmStep['operation'], v: Values): StepTeaching {
  if (algorithm === 'hash-map') {
    if (operation === 'init') {
      return {
        concept: '空边界',
        title: '先登记前缀 0',
        narration: '扫描开始前，把前缀和 0 记作出现 1 次。',
        why: '它代表“空区间”的右边界，从下标 0 开始的区间也能被找到。',
        formula: { line1: 'P0 = 0', line2: '登记出现 1 次', tone: 'neutral' },
      };
    }
    if (operation === 'read') {
      return {
        concept: '累加',
        title: `累加 nums[${v.index}] = ${v.value}`,
        narration: `前缀和 ${v.previousSum} + ${v.value} = ${v.sum}。`,
        why: 'P 是从下标 0 到当前下标的累计和，下一步用它反推左边界。',
        formula: { line1: `P = ${v.previousSum} + ${v.value} = ${v.sum}`, line2: `读完 nums[${v.index}]`, tone: 'neutral' },
      };
    }
    if (operation === 'lookup' || operation === 'compare' || operation === 'match') {
      const matched = v.matches > 0;
      if (operation === 'match') {
        return {
          concept: '命中',
          title: `计入 ${v.matches} 个区间`,
          narration: `${v.target} 出现 ${v.matches} 次，答案 ${v.resultBefore} → ${v.result}。`,
          why: `这 ${v.matches} 个区间都以 ${v.index} 结尾、以不同的历史边界开头。`,
          formula: { line1: `P − k = ${v.target}，出现 ${v.matches} 次`, line2: `答案 ${v.resultBefore} + ${v.matches} = ${v.result}`, tone: 'hit' },
        };
      }
      return {
        concept: '查表',
        title: matched ? `查出 ${v.target} 出现 ${v.matches} 次` : `表里没有 ${v.target}`,
        narration: matched
          ? `P = ${v.sum}，P − k = ${v.sum} − ${v.k} = ${v.target}，表中出现 ${v.matches} 次。`
          : `P = ${v.sum}，P − k = ${v.sum} − ${v.k} = ${v.target}，但它从未出现过，这个右端点没有新区间。`,
        why: matched
          ? `每次出现都对应一个左边界，区间止于当前下标 ${v.index}。`
          : `区间和为 k 要求历史前缀恰好等于 ${v.target}。`,
        formula: {
          line1: `P − k = ${v.sum} − ${v.k} = ${v.target}`,
          line2: matched ? `表中出现 ${v.matches} 次` : '表中出现 0 次',
          tone: matched ? 'hit' : 'miss',
        },
      };
    }
    if (operation === 'insert') {
      return {
        concept: '登记',
        title: `登记 P = ${v.sum}`,
        narration: `P = ${v.sum} 的出现次数更新为 ${v.count}。`,
        why: '后面更大的右端点可以把它当左边界；先查后记，区间才不会只含一个端点。',
        formula: { line1: `登记 P = ${v.sum}`, line2: `出现 ${v.count} 次`, tone: 'neutral' },
      };
    }
    return {
      concept: '完成',
      title: `答案 = ${v.result}`,
      narration: `扫描完 ${v.inputLength} 个元素，共 ${v.result} 个连续子数组的和为 ${v.k}。`,
      why: '每个右端点只查表一次，所以整体是 O(n)。',
      formula: { line1: `答案 = ${v.result}`, line2: `k = ${v.k} · 共 ${v.result} 个区间`, tone: 'neutral' },
    };
  }

  if (algorithm === 'prefix-sum') {
    if (operation === 'init') {
      return {
        concept: '边界起点',
        title: '建立 P0 = 0',
        narration: '前缀表从 0 开始，表示下标 0 之前没有元素。',
        why: 'Pj 就是“下标 j 之前所有元素”的累计和，两边界相减得到区间和。',
        formula: { line1: 'P0 = 0', line2: '前缀表的第一个边界', tone: 'neutral' },
      };
    }
    if (operation === 'read') {
      return {
        concept: '建表',
        title: `P${v.index + 1} = ${v.sum}`,
        narration: `P${v.index + 1} = P${v.index} + nums[${v.index}] = ${v.previousSum} + ${v.value} = ${v.sum}。`,
        why: '每读入一个值，前缀表就多一个可用的边界。',
        formula: { line1: `P${v.index + 1} = ${v.previousSum} + ${v.value} = ${v.sum}`, line2: `边界 ${v.index + 1} 建好`, tone: 'neutral' },
      };
    }
    if (operation === 'compare' || operation === 'match') {
      const hit = v.rangeSum === v.k;
      return {
        concept: '边界相减',
        title: `检查区间 [${v.start}, ${v.end}]`,
        narration: `第 ${v.result + 1} 个候选区间 [${v.start}, ${v.end}]：P${v.end + 1} − P${v.start} = ${v.rightPrefix} − ${v.leftPrefix} = ${v.rangeSum}，目标 k = ${v.k}，${v.rangeSum === v.k ? '相等' : '不相等'}。`,
        why: '右边界前缀减去左边界之前的和，正好等于这段区间的和。',
        formula: {
          line1: `P${v.end + 1} − P${v.start} = ${v.rightPrefix} − ${v.leftPrefix} = ${v.rangeSum}`,
          line2: hit ? `等于 k，答案 +1 = ${v.result}` : `≠ k = ${v.k}`,
          tone: hit ? 'hit' : 'miss',
        },
      };
    }
    return {
      concept: '完成',
      title: `答案 = ${v.result}`,
      narration: `所有边界对都比对完，共 ${v.result} 个区间和为 ${v.k}。`,
      why: '两两边界组合覆盖了全部连续区间。',
      formula: { line1: `答案 = ${v.result}`, line2: `k = ${v.k} · 共 ${v.result} 个区间`, tone: 'neutral' },
    };
  }

  if (operation === 'init') {
    return {
      concept: '枚举',
      title: '开始枚举连续区间',
      narration: '固定左端点，再逐个向右扩展右端点。',
      why: '每个连续区间由一对左右端点唯一确定。',
      formula: { line1: 'left = 0 → 开始枚举', line2: 'sum 从 0 重新累加', tone: 'neutral' },
    };
  }
  if (operation === 'inspect') {
    return {
      concept: '固定左端点',
      title: `左端点 = 下标 ${v.start}`,
      narration: `固定左端点 ${v.start}，区间和从 nums[${v.start}] = ${v.value} 开始。`,
      why: '外层循环为每个起点重新重置区间和。',
      formula: { line1: `left = ${v.start}，sum 从 0 开始`, line2: `起点 nums[${v.start}] = ${v.value}`, tone: 'neutral' },
    };
  }
  if (operation === 'read') {
    return {
      concept: '扩展右端点',
      title: `加入 nums[${v.end}] = ${v.value}`,
      narration: `区间 [${v.start}, ${v.end}]：${v.previousSum} + ${v.value} = ${v.sum}。`,
      why: '右端点右移一格，累计和只增加新纳入的那个值。',
      formula: { line1: `sum = ${v.previousSum} + ${v.value} = ${v.sum}`, line2: `区间 [${v.start}, ${v.end}]`, tone: 'neutral' },
    };
  }
  if (operation === 'compare' || operation === 'match') {
    const hit = v.rangeSum === v.k;
    return {
      concept: '比较',
      title: `检查区间 [${v.start}, ${v.end}]`,
      narration: hit ? `区间和 ${v.rangeSum} 正好等于 k，答案 +1 = ${v.result}。` : `区间和 ${v.rangeSum}，目标 k = ${v.k}，不相等。`,
      why: hit ? '这是一段符合条件的连续子数组。' : '只有区间和恰好等于 k 才计数。',
      formula: {
        line1: `sum = ${v.rangeSum} ${hit ? '= k' : `≠ k = ${v.k}`}`,
        line2: hit ? `答案 +1 → ${v.result}` : `区间 [${v.start}, ${v.end}]`,
        tone: hit ? 'hit' : 'miss',
      },
    };
  }
  return {
    concept: '完成',
    title: `答案 = ${v.result}`,
    narration: `全部候选都比对完，共 ${v.result} 个区间和为 ${v.k}。`,
    why: '两层循环枚举了每一种连续区间。',
    formula: { line1: `答案 = ${v.result}`, line2: `k = ${v.k} · 共 ${v.result} 个区间`, tone: 'neutral' },
  };
}
