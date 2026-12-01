import React from 'react';
import type { AlgorithmStep } from '@/algorithms/subarray-sum-equals-k/animationSteps';
import type { StepDiagram } from '@/utils/stepNarrative';

const variableLabels: Record<string, { 'zh-CN': string; en: string }> = {
  index: { 'zh-CN': '当前下标', en: 'Index' },
  value: { 'zh-CN': '元素值', en: 'Value' },
  previousSum: { 'zh-CN': '加入前的前缀', en: 'Prefix before' },
  sum: { 'zh-CN': '当前前缀和', en: 'Prefix now' },
  nextPrefix: { 'zh-CN': '新前缀和', en: 'New prefix' },
  prefix: { 'zh-CN': '已有前缀', en: 'Built prefix' },
  prefixIndex: { 'zh-CN': '前缀下标', en: 'Boundary index' },
  target: { 'zh-CN': '需要的差值', en: 'Needed prefix' },
  matches: { 'zh-CN': '出现次数', en: 'Occurrences' },
  count: { 'zh-CN': '登记后频次', en: 'Frequency after' },
  result: { 'zh-CN': '累计答案', en: 'Answer' },
  resultBefore: { 'zh-CN': '答案变化前', en: 'Answer before' },
  start: { 'zh-CN': '区间左端', en: 'Range start' },
  end: { 'zh-CN': '区间右端', en: 'Range end' },
  leftPrefix: { 'zh-CN': '左边界前缀', en: 'Left prefix' },
  rightPrefix: { 'zh-CN': '右边界前缀', en: 'Right prefix' },
  k: { 'zh-CN': '目标 k', en: 'Target k' },
};

const orderedKeys: Record<AlgorithmStep['operation'], string[]> = {
  init: ['prefixIndex', 'prefix', 'sum', 'k'],
  inspect: ['start', 'end', 'index', 'value'],
  read: ['index', 'value', 'previousSum', 'sum'],
  compare: ['start', 'end', 'leftPrefix', 'rightPrefix', 'sum', 'matches', 'target', 'k'],
  lookup: ['index', 'sum', 'target', 'matches', 'k'],
  match: ['resultBefore', 'matches', 'result', 'target', 'sum', 'k'],
  insert: ['index', 'sum', 'count'],
  done: ['result', 'k'],
};

const visibleVariables = (step: AlgorithmStep) => orderedKeys[step.operation]
  .filter((name) => step.binding.variables[name] !== undefined)
  .slice(0, 4)
  .map((name) => [name, step.binding.variables[name]] as const);

const operatorText = {
  'zh-CN': { minus: '−', plus: '+', equal: '=', gbullet: '→' },
  en: { minus: '−', plus: '+', equal: '=', gbullet: '→' },
} as const;

const DiagramRow: React.FC<{ diagram: StepDiagram; locale: 'en' | 'zh-CN' }> = ({ diagram, locale }) => (
  <div className="step-visual">
    <span className="visual-label">{diagram.label}</span>
    <span className="diagram">
      {diagram.cells.map((unit, index) => (
        <React.Fragment key={`${unit.text}-${index}`}>
          {index > 0 && diagram.operators[index - 1] && <span className="diagram-op">{operatorText[locale][diagram.operators[index - 1]]}</span>}
          <span className={`diagram-cell is-${unit.tone}`}>{unit.text}</span>
        </React.Fragment>
      ))}
      {diagram.result && <><span className="diagram-op">⇒</span><span className="diagram-result">{diagram.result}</span></>}
    </span>
  </div>
);

interface Props {
  step: AlgorithmStep;
  diagram: StepDiagram;
  algorithmName: string;
  locale: 'en' | 'zh-CN';
}

export const StepExplanation: React.FC<Props> = ({ step, diagram, algorithmName, locale }) => (
  <section className="lesson-panel" aria-live="polite">
    <header className="lesson-heading">
      <small className="lesson-algorithm">{algorithmName}</small>
      <h2 className="step-title-label">{step.title}</h2>
      <span className="operation-badge" data-operation={step.operation}>{step.concept}</span>
    </header>
    <p className="step-narration">{step.narration}</p>
    <p className="step-why"><strong>{locale === 'en' ? 'Why: ' : '为什么：'}</strong>{step.why}</p>
    <DiagramRow diagram={diagram} locale={locale} />
    <div className={`step-formula is-${step.formula.tone}`} role="note" aria-label={locale === 'en' ? 'This step calculation' : '本步计算'}>
      <span>{step.formula.line1}</span>
      <strong>{step.formula.line2}</strong>
    </div>
    <dl className="variable-list">
      {visibleVariables(step).map(([name, value]) => (
        <div key={name}><dt>{variableLabels[name]?.[locale] ?? name}</dt><dd>{value}</dd></div>
      ))}
    </dl>
    <div className="canvas-metrics">
      {step.frame.metrics.map((metric, index) => (
        <div key={`${metric.label}-${index}`}><small>{metric.label}</small><strong>{metric.value}</strong></div>
      ))}
    </div>
  </section>
);

export default StepExplanation;
