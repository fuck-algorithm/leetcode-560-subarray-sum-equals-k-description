import type { AlgorithmType } from '@/types';
import type { AlgorithmStep } from '@/algorithms/subarray-sum-equals-k/animationSteps';
import type { StepDiagram, Values } from './stepNarrative';

type Tone = StepDiagram['cells'][number]['tone'];

const cell = (text: string, tone: Tone) => ({ text: String(text), tone });

/** 中文图解：把本步的算术关系画成“方块 + 运算符”。 */
export function chineseDiagram(algorithm: AlgorithmType, operation: AlgorithmStep['operation'], v: Values): StepDiagram {
  if (algorithm === 'hash-map') {
    if (operation === 'init') {
      return { kind: 'hash', label: '先登记空前缀', cells: [cell('P0', 'left'), cell('0', 'right')], operators: ['gbullet'], result: '出现 1 次' };
    }
    if (operation === 'lookup' || operation === 'compare' || operation === 'match') {
      const cells = [cell(`P=${v.sum}`, 'left'), cell(`k=${v.k}`, 'muted'), cell(`差值 ${v.target}`, 'target')];
      if (operation === 'match') {
        return { kind: 'hash', label: '历史表里查到', cells, operators: ['minus', 'equal'], result: `查到 ${v.matches} 次 → 答案 +${v.matches} = ${v.result}` };
      }
      return {
        kind: 'hash',
        label: '查表：P − k = 需要的左边界',
        cells,
        operators: ['minus', 'equal'],
        result: v.matches > 0 ? `出现 ${v.matches} 次，可作 ${v.matches} 个起点` : '出现 0 次，本轮没有新区间',
      };
    }
    if (operation === 'insert') {
      return { kind: 'hash', label: '把本轮前缀登记进历史表', cells: [cell(`P=${v.sum}`, 'right'), cell(`× ${v.count}`, 'answer')], operators: ['gbullet'], result: `登记后出现 ${v.count} 次` };
    }
    if (operation === 'done') return { kind: 'hash', label: '扫描结束', cells: [cell(`答案 ${v.result}`, 'answer')], operators: [], result: `k = ${v.k}` };
    return { kind: 'hash', label: '本步计算：累加', cells: [cell(`上一前缀 ${v.previousSum}`, 'muted'), cell(`nums[${v.index}]=${v.value}`, 'right'), cell(`P=${v.sum}`, 'left')], operators: ['plus', 'equal'], result: `前缀更新为 ${v.sum}` };
  }

  if (algorithm === 'prefix-sum') {
    if (operation === 'init') return { kind: 'prefix', label: '建表起点', cells: [cell('P0', 'left'), cell('0', 'right')], operators: ['gbullet'], result: '下标 0 之前没有元素' };
    if (operation === 'read') {
      return { kind: 'prefix', label: '建立前缀边界', cells: [cell(`P${v.index}`, 'muted'), cell(`nums[${v.index}]=${v.value}`, 'right'), cell(`P${v.index + 1}=${v.sum}`, 'left')], operators: ['plus', 'equal'], result: `边界 ${v.index + 1} 建好` };
    }
    if (operation === 'compare' || operation === 'match') {
      return {
        kind: 'prefix',
        label: '用两个前缀边界相减',
        cells: [cell(`P${v.end + 1}=${v.rightPrefix}`, 'right'), cell(`P${v.start}=${v.leftPrefix}`, 'left'), cell(`区间和 ${v.rangeSum}`, 'target')],
        operators: ['minus', 'equal'],
        result: v.hit ? `命中，答案 +1 = ${v.result}` : `≠ k(${v.k})，跳过`,
      };
    }
    return { kind: 'prefix', label: '扫描结束', cells: [cell(`答案 ${v.result}`, 'answer')], operators: [], result: `k = ${v.k}` };
  }

  if (operation === 'init') return { kind: 'brute', label: '枚举开始', cells: [cell('左端点', 'left'), cell('右端点', 'right')], operators: ['gbullet'], result: '每个连续区间都要检查' };
  if (operation === 'compare' || operation === 'match') {
    return {
      kind: 'brute',
      label: '区间求和后与 k 比较',
      cells: [cell(`区间和 ${v.rangeSum}`, 'target'), cell(`k=${v.k}`, 'muted')],
      operators: ['equal'],
      result: v.hit ? `相等，答案 +1 = ${v.result}` : '不相等，继续下一个',
    };
  }
  if (operation === 'read') {
    return { kind: 'brute', label: '把新元素加进区间和', cells: [cell(`之前 ${v.previousSum}`, 'muted'), cell(`nums[${v.end}]=${v.value}`, 'right'), cell(`sum=${v.sum}`, 'left')], operators: ['plus', 'equal'], result: `区间 [${v.start}, ${v.end}] 的和` };
  }
  if (operation === 'done') return { kind: 'brute', label: '枚举结束', cells: [cell(`答案 ${v.result}`, 'answer')], operators: [], result: `k = ${v.k}` };
  return { kind: 'brute', label: '固定左端点', cells: [cell(`left=${v.start}`, 'left')], operators: [], result: '从 0 开始向右累加' };
}

/** 英文图解，与中文结构一一对应。 */
export function englishDiagram(algorithm: AlgorithmType, operation: AlgorithmStep['operation'], v: Values): StepDiagram {
  if (algorithm === 'hash-map') {
    if (operation === 'init') return { kind: 'hash', label: 'Seed the empty prefix', cells: [cell('P0', 'left'), cell('0', 'right')], operators: ['gbullet'], result: 'frequency 1' };
    if (operation === 'lookup' || operation === 'compare' || operation === 'match') {
      const cells = [cell(`P=${v.sum}`, 'left'), cell(`k=${v.k}`, 'muted'), cell(`need ${v.target}`, 'target')];
      if (operation === 'match') return { kind: 'hash', label: 'Found in history', cells, operators: ['minus', 'equal'], result: `${v.matches} hit(s) → answer +${v.matches} = ${v.result}` };
      return { kind: 'hash', label: 'Solve for the left prefix', cells, operators: ['minus', 'equal'], result: v.matches > 0 ? `${v.matches} start(s) available` : 'absent, nothing ends here' };
    }
    if (operation === 'insert') return { kind: 'hash', label: 'Store the running prefix', cells: [cell(`P=${v.sum}`, 'right'), cell(`× ${v.count}`, 'answer')], operators: ['gbullet'], result: `frequency ${v.count}` };
    if (operation === 'done') return { kind: 'hash', label: 'Scan finished', cells: [cell(`answer ${v.result}`, 'answer')], operators: [], result: `k = ${v.k}` };
    return { kind: 'hash', label: 'Accumulate this value', cells: [cell(`prev ${v.previousSum}`, 'muted'), cell(`nums[${v.index}]=${v.value}`, 'right'), cell(`P=${v.sum}`, 'left')], operators: ['plus', 'equal'], result: `prefix is now ${v.sum}` };
  }

  if (algorithm === 'prefix-sum') {
    if (operation === 'init') return { kind: 'prefix', label: 'First boundary', cells: [cell('P0', 'left'), cell('0', 'right')], operators: ['gbullet'], result: 'nothing before index 0' };
    if (operation === 'read') return { kind: 'prefix', label: 'Build a boundary', cells: [cell(`P${v.index}`, 'muted'), cell(`nums[${v.index}]=${v.value}`, 'right'), cell(`P${v.index + 1}=${v.sum}`, 'left')], operators: ['plus', 'equal'], result: `boundary ${v.index + 1} ready` };
    if (operation === 'compare' || operation === 'match') {
      return {
        kind: 'prefix', label: 'Boundary difference = range sum',
        cells: [cell(`P${v.end + 1}=${v.rightPrefix}`, 'right'), cell(`P${v.start}=${v.leftPrefix}`, 'left'), cell(`sum ${v.rangeSum}`, 'target')],
        operators: ['minus', 'equal'],
        result: v.hit ? `matches k, answer +1 = ${v.result}` : `≠ k (${v.k})`,
      };
    }
    return { kind: 'prefix', label: 'Scan finished', cells: [cell(`answer ${v.result}`, 'answer')], operators: [], result: `k = ${v.k}` };
  }

  if (operation === 'init') return { kind: 'brute', label: 'Enumeration starts', cells: [cell('left', 'left'), cell('right', 'right')], operators: ['gbullet'], result: 'check every contiguous range' };
  if (operation === 'compare' || operation === 'match') {
    return {
      kind: 'brute', label: 'Compare the range sum with k',
      cells: [cell(`sum ${v.rangeSum}`, 'target'), cell(`k=${v.k}`, 'muted')],
      operators: ['equal'],
      result: v.hit ? `equal, answer +1 = ${v.result}` : 'not equal, move on',
    };
  }
  if (operation === 'read') return { kind: 'brute', label: 'Add the new value', cells: [cell(`prev ${v.previousSum}`, 'muted'), cell(`nums[${v.end}]=${v.value}`, 'right'), cell(`sum=${v.sum}`, 'left')], operators: ['plus', 'equal'], result: `sum of range [${v.start}, ${v.end}]` };
  if (operation === 'done') return { kind: 'brute', label: 'Enumeration finished', cells: [cell(`answer ${v.result}`, 'answer')], operators: [], result: `k = ${v.k}` };
  return { kind: 'brute', label: 'Fix the left edge', cells: [cell(`left=${v.start}`, 'left')], operators: [], result: 'accumulate from 0' };
}
