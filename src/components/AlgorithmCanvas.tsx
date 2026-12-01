import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { LANES } from '@/algorithms/subarray-sum-equals-k/animationSteps';
import type { AlgorithmStep, StepNode } from '@/algorithms/subarray-sum-equals-k/animationSteps';
import { arrowPath, routeBetweenNodes } from '@/utils/arrowGeometry';

interface Props {
  step: AlgorithmStep;
  reducedMotion: boolean;
  speed: number;
  locale: 'en' | 'zh-CN';
}

const nodeWidth = (node: StepNode) => node.width ?? 84;
const nodeHeight = (node: StepNode) => node.height ?? 48;
/** 本轮前缀值以角标显示，不占据表格槽位。 */


const colors = {
  idle: { fill: '#dde9e6', text: '#0f1f1b', stroke: '#31554d' },
  current: { fill: '#2f9e7d', text: '#ffffff', stroke: '#18765a' },
  compare: { fill: '#e8b04b', text: '#3a2a00', stroke: '#b07a12' },
  visited: { fill: '#9ad3c2', text: '#0f1f1b', stroke: '#4f8d7b' },
  done: { fill: '#18765a', text: '#ffffff', stroke: '#0f4f3d' },
} as const;

const statusText = {
  'zh-CN': {
    current: '当前处理', compare: '比较 / 候选', visited: '已处理', done: '命中答案', idle: '未处理',
    laneArray: '输入数组 nums · 方块下方数字是下标',
    lanePrefix: '前缀边界 Pj = 下标 j 之前的累计和',
    laneHash: '历史前缀表：左边是前缀和，× 后是出现次数',
    laneHashValue: '本轮前缀值',
    formula: '本步计算',
    legend: '图例',
  },
  en: {
    current: 'Current', compare: 'Compare / candidate', visited: 'Done before', done: 'Answer', idle: 'Untouched',
    laneArray: 'nums · the small number below is the index',
    lanePrefix: 'Prefix boundaries · Pj is the total before index j',
    laneHash: 'History table: left is a prefix sum, × is how many times it appeared',
    laneHashValue: 'Prefix of this round',
    formula: 'This step',
    legend: 'Legend',
  },
} as const;

type NodeStatusKey = keyof typeof colors;
const legendOrder: NodeStatusKey[] = ['current', 'compare', 'visited', 'done', 'idle'];

const legendLabels = {
  'zh-CN': { current: '当前处理', compare: '比较 / 候选', visited: '已处理', done: '命中答案', idle: '未处理', answer: '命中区间条' },
  en: { current: 'Current', compare: 'Compare / candidate', visited: 'Done before', done: 'Answer', idle: 'Untouched', answer: 'Matched range bar' },
} as const;

const rangeBarColor = '#18765a';

const positionLegend = (svgElement: SVGSVGElement) => {
  const bounds = svgElement.getBoundingClientRect();
  const viewBox = svgElement.viewBox.baseVal;
  if (!bounds.width || !bounds.height || !viewBox.width || !viewBox.height) return;
  const scale = Math.min(bounds.width / viewBox.width, bounds.height / viewBox.height);
  const legend = d3.select(svgElement).select<SVGGElement>('.layer-legend');
  const legendBox = legend.node()?.getBBox();
  if (!legendBox?.width || legendBox.height === undefined) return;
  const padding = 12 / scale;
  const legendScale = Math.min(1, (viewBox.width * 0.8) / legendBox.width, (viewBox.height * 0.16) / legendBox.height);
  legend.attr('transform', `translate(${viewBox.x + padding},${viewBox.y + viewBox.height - padding - legendBox.height * legendScale}) scale(${legendScale})`);
};

/** 泳道说明：固定在数组上方的一行，说明“这一层是什么、方块里的字是什么”。 */
interface LaneLabel { id: string; text: string; x: number; y: number }

const laneLabels = (step: AlgorithmStep, locale: 'en' | 'zh-CN'): LaneLabel[] => {
  const text = { ...statusText[locale], ...legendLabels[locale] };
  const arrayNodes = step.frame.nodes.filter((node) => node.kind === 'array');
  const prefixNodes = step.frame.nodes.filter((node) => node.kind === 'prefix');
  const hashNodes = step.frame.nodes.filter((node) => node.kind === 'hash');
  const labels: LaneLabel[] = [];
  if (arrayNodes.length) {
    labels.push({ id: 'lane-array', text: text.laneArray, x: arrayNodes[0].x - nodeWidth(arrayNodes[0]) / 2, y: LANES.arrayLabelY });
  }
  if (prefixNodes.length) {
    labels.push({ id: 'lane-prefix', text: text.lanePrefix, x: prefixNodes[0].x - nodeWidth(prefixNodes[0]) / 2, y: LANES.upperLabelY });
  }
  if (hashNodes.length) {
    labels.push({ id: 'lane-hash', text: text.laneHash, x: Math.min(...hashNodes.map((node) => node.x - nodeWidth(node) / 2)), y: LANES.upperLabelY });
  }
  return labels;
};

export const AlgorithmCanvas: React.FC<Props> = ({ step, locale }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const fitRef = useRef<() => void>(() => undefined);
  // 教学视窗的水平范围跟随数组的固定跨度，避免每步缩放跳变。
  const spanRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const lastBoxRef = useRef<{ minX: number; minY: number; width: number; height: number } | null>(null);
  const text = { ...statusText[locale], ...legendLabels[locale] };

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    const root = svg.select<SVGGElement>('.zoom-layer');
    const svgElement = svgRef.current;
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.75, 2])
      .on('zoom', (event) => root.attr('transform', event.transform.toString()));
    svg.call(zoom).on('dblclick.zoom', null);
    // 视窗跟随画面实际内容：量出包围盒后按容器宽高比留边，做到铺满而不裁切。
    const updateViewBox = () => {
      const width = svgElement.clientWidth;
      const height = svgElement.clientHeight;
      if (!width || !height) return;
      const aspect = width / height;
      const span = spanRef.current;
      if (!span) return;
      const padding = 26;
      let boxWidth = span.width + padding * 2;
      let boxHeight = span.height + padding * 2;
      if (boxWidth / boxHeight < aspect) boxWidth = boxHeight * aspect;
      else boxHeight = boxWidth / aspect;
      const minX = span.x + span.width / 2 - boxWidth / 2;
      // 内容略偏上，底部留出一条空带给固定图例。
      const minY = span.y + span.height / 2 - boxHeight / 2;
      svg.attr('viewBox', `${minX} ${minY} ${boxWidth} ${boxHeight}`);
      // 定位完全交给 viewBox；zoom 层保持 identity，用户手动拖拽/缩放仍然生效。
      if (!lastBoxRef.current) {
        svg.call(zoom.transform, d3.zoomIdentity);
        lastBoxRef.current = { minX, minY, width: boxWidth, height: boxHeight };
      }
      positionLegend(svgElement);
    };
    const observer = new ResizeObserver(updateViewBox);
    observer.observe(svgElement);
    updateViewBox();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!svgRef.current) return;
    const root = d3.select(svgRef.current).select<SVGGElement>('.zoom-layer');
    const nodeLayer = root.select<SVGGElement>('.layer-nodes');
    const nodes = nodeLayer.selectAll<SVGGElement, StepNode>('g.canvas-node')
      .data(step.frame.nodes, (node) => node.id)
      .join(
        (enter) => {
          const group = enter.append('g').attr('class', 'canvas-node');
          group.append('rect').attr('rx', 8);
          group.append('text').attr('class', 'node-prefix').attr('text-anchor', 'middle');
          group.append('text').attr('class', 'node-caption').attr('text-anchor', 'middle');
          group.append('text').attr('class', 'node-label').attr('text-anchor', 'middle').attr('dominant-baseline', 'middle');
          return group;
        },
        (update) => update,
        (exit) => exit.remove(),
      );

    nodes.attr('data-node-id', (node) => node.id)
      .attr('data-node-kind', (node) => node.kind)
      .attr('data-status', (node) => node.status)
      .attr('transform', (node) => `translate(${node.x},${node.y})`);

    nodes.select('rect')
      .attr('x', (node) => -nodeWidth(node) / 2)
      .attr('y', (node) => -nodeHeight(node) / 2)
      .attr('width', nodeWidth)
      .attr('height', nodeHeight)
      .attr('fill', (node) => colors[node.status].fill)
      .attr('stroke', (node) => colors[node.status].stroke)
      .attr('stroke-width', (node) => (node.status === 'current' || node.status === 'done' ? 2.5 : 1.5));

    nodes.select<SVGTextElement>('.node-label')
      .attr('y', (node) => (node.kind === 'array' ? -4 : 2))
      .attr('fill', (node) => colors[node.status].text)
      .text((node) => node.label);

    nodes.select<SVGTextElement>('.node-caption')
      .attr('data-caption', (node) => node.caption ?? '')
      .attr('y', (node) => (node.kind === 'array' ? 20 : -nodeHeight(node) / 2 - 8))
      .attr('fill', (node) => (node.status === 'current' || node.status === 'done' ? '#e2f7ec' : '#46605a'))
      .attr('font-size', (node) => (node.kind === 'array' ? 13 : 11))
      .text((node) => node.caption ?? '');

    // 每个数组方块上方的“当前前缀和”，让“前缀和从哪来”直接可见。
    nodes.select<SVGTextElement>('.node-prefix')
      .attr('y', (node) => LANES.arrayPrefixY - node.y)
      .attr('fill', (node) => (node.status === 'current' || node.status === 'compare' ? '#12513b' : '#6b8079'))
      .attr('font-size', 12)
      .attr('font-weight', 600)
      .text((node) => (node.kind === 'array' && node.prefixValue !== undefined ? `P=${node.prefixValue}` : ''));

    const bounds = new Map(step.frame.nodes.map((node) => [node.id, { x: node.x, y: node.y, width: nodeWidth(node), height: nodeHeight(node) }]));
    const arrows = step.frame.arrows.map((arrow) => ({ ...arrow, geometry: routeBetweenNodes(arrow, bounds) }));
    const arrowPaths = root.select<SVGGElement>('.layer-arrows').selectAll<SVGPathElement, typeof arrows[number]>('path.flow-arrow')
      .data(arrows, (arrow) => arrow.id)
      .join(
        (enter) => {
          const path = enter.append('path').attr('class', 'flow-arrow').attr('fill', 'none');
          path.append('title');
          return path;
        },
        (update) => update,
        (exit) => exit.remove(),
      );
    arrowPaths
      .attr('data-arrow-id', (arrow) => arrow.id)
      .attr('data-from-id', (arrow) => arrow.fromId)
      .attr('data-to-id', (arrow) => arrow.toId)
      .attr('data-route', (arrow) => arrow.route ?? 'straight')
      .attr('d', (arrow) => arrowPath(arrow.geometry ?? arrow))
      .attr('stroke', '#258464')
      .attr('stroke-width', 2)
      .attr('marker-end', 'url(#arrow-tip)');
    arrowPaths.select('title').text((arrow) => arrow.text);

    const arrowLabels = root.select<SVGGElement>('.layer-arrow-labels').selectAll<SVGGElement, typeof arrows[number]>('g.arrow-label')
      .data(arrows, (arrow) => arrow.id)
      .join(
        (enter) => {
          const group = enter.append('g').attr('class', 'arrow-label');
          group.append('rect').attr('rx', 4);
          group.append('text').attr('text-anchor', 'middle').attr('dominant-baseline', 'middle');
          return group;
        },
        (update) => update,
        (exit) => exit.remove(),
      );
    arrowLabels.attr('transform', (arrow) => {
      const geometry = arrow.geometry;
      if (!geometry?.from || !geometry.to) return 'translate(-999,-999)';
      const midX = (geometry.from.x + geometry.to.x) / 2;
      // 箭头从数组下沿连到表的上沿，标签放在这段空档的中间。
      const midY = (geometry.from.y + geometry.to.y) / 2;
      return `translate(${midX},${midY})`;
    });
    arrowLabels.select('text').text((arrow) => arrow.text).attr('fill', '#1c6b50').attr('font-size', 11).attr('font-weight', 600);
    arrowLabels.each(function () {
      const group = d3.select(this);
      const label = group.select<SVGTextElement>('text').node()?.getBBox();
      if (!label) return;
      group.select('rect').attr('x', label.x - 5).attr('y', label.y - 2).attr('width', label.width + 10).attr('height', label.height + 4)
        .attr('fill', '#edf2ee').attr('stroke', '#bcd8cc').attr('stroke-width', 1);
      group.select('text').raise();
    });

    const hashNodes = step.frame.nodes.filter((node) => node.kind === 'hash');
    const boxes = root.select<SVGGElement>('.layer-boxes');
    boxes.selectAll<SVGRectElement, { id: string; x: number; y: number; width: number; height: number }>('rect.lane-box')
      .data(hashNodes.length ? [{
        id: 'hash-box',
        x: Math.min(...hashNodes.map((node) => node.x - nodeWidth(node) / 2)) - 16,
        y: Math.min(...hashNodes.map((node) => node.y - nodeHeight(node) / 2)) - 12,
        width: Math.max(...hashNodes.map((node) => node.x + nodeWidth(node) / 2)) - Math.min(...hashNodes.map((node) => node.x - nodeWidth(node) / 2)) + 32,
        height: Math.max(...hashNodes.map((node) => node.y + nodeHeight(node) / 2)) - Math.min(...hashNodes.map((node) => node.y - nodeHeight(node) / 2)) + 24,
      }] : [], (box) => box.id)
      .join('rect')
      .attr('class', 'lane-box')
      .attr('rx', 10)
      .attr('x', (box) => box.x).attr('y', (box) => box.y)
      .attr('width', (box) => box.width).attr('height', (box) => box.height)
      .attr('fill', '#f0f6f2').attr('stroke', '#c3d8cc').attr('stroke-width', 1.5);

    // 区间条带：数组下方；前缀和算法放在数组与前缀表之间，绝不压住泳道标题。
    // 区间条固定贴在数组下方，前缀表/历史表的泳道标题单独占一行，互不遮挡。
    const rangeBandY = LANES.rangeBandY;
    // 只画本步真正相关的区间：候选帧画候选，结束帧画最后几个命中结果。
    const ranges = step.frame.ranges;
    const rangeLayer = root.select<SVGGElement>('.layer-ranges');
    rangeLayer.selectAll<SVGRectElement, typeof ranges[number]>('rect.answer-range')
      .data(ranges, (range) => `${range.start}-${range.end}`)
      .join('rect')
      .attr('class', 'answer-range')
      .attr('data-range-id', (range) => `answer-${range.start}-${range.end}`)
      .attr('x', (range) => {
        const start = bounds.get(`array-${range.start}`);
        return (start?.x ?? 600) - (start?.width ?? 72) / 2;
      })
      .attr('width', (range) => {
        const start = bounds.get(`array-${range.start}`);
        const end = bounds.get(`array-${range.end}`);
        return Math.max(8, (end?.x ?? 600) + (end?.width ?? 72) / 2 - ((start?.x ?? 600) - (start?.width ?? 72) / 2));
      })
      .attr('height', 7)
      .attr('rx', 3)
      .attr('y', (_, index) => rangeBandY + index * 9)
      .attr('fill', rangeBarColor)
      .attr('opacity', (range) => (step.frame.candidate && range.start === step.frame.candidate.start && range.end === step.frame.candidate.end ? 0.98 : 0.5));

    const rangeLabelTexts = (() => {
      if (!ranges.length) return [];
      const targetRange = step.frame.candidate
        ? ranges.find((range) => range.start === step.frame.candidate?.start && range.end === step.frame.candidate?.end) ?? ranges[ranges.length - 1]
        : ranges[ranges.length - 1];
      if (!targetRange) return [];
      const isMatch = targetRange.sum === Number(step.binding.variables.k);
      return [{
        id: `range-label-${targetRange.start}-${targetRange.end}`,
        range: targetRange,
        text: locale === 'en'
          ? `[${targetRange.start}, ${targetRange.end}] sum = ${targetRange.sum}${isMatch ? ', equals k' : ''}`
          : `区间 [${targetRange.start}, ${targetRange.end}] 的和 = ${targetRange.sum}${isMatch ? '，等于 k' : ''}`,
      }];
    })();
    root.select<SVGGElement>('.layer-range-labels').selectAll<SVGTextElement, typeof rangeLabelTexts[number]>('text.range-label')
      .data(rangeLabelTexts, (label) => label.id)
      .join('text')
      .attr('class', 'range-label')
      .attr('text-anchor', 'middle')
      .attr('font-size', 12)
      .attr('font-weight', 700)
      .attr('fill', '#0d4a35')
      .attr('x', (label) => {
        const end = bounds.get(`array-${label.range.end}`);
        return (end?.x ?? 600) + (end?.width ?? 108) / 2 + 10;
      })
      .attr('text-anchor', 'start')
      .attr('y', () => LANES.rangeBandY + 4)
      .text((label) => label.text);

    root.select<SVGGElement>('.layer-chips').selectAll<SVGTextElement, string>('text.chip-label')
      .data(step.chip ? [step.chip] : [], (value) => value)
      .join('text')
      .attr('class', 'chip-label')
      .attr('text-anchor', 'middle')
      .attr('font-size', 14)
      .attr('font-weight', 700)
      .attr('fill', '#0b3f2d')
      .attr('x', () => {
        const focused = step.frame.nodes.find((node) => node.kind === 'array' && (node.status === 'current' || node.status === 'compare'));
        return focused?.x ?? 600;
      })
      .attr('y', () => LANES.rangeBandY - 6)
      .text((value) => value);

    // 量出画面真实包围盒（节点 + 标签 + 区间条），并保证它包含整条数组的跨度，
    // 这样同一输入的各帧不会因为多出/少掉一个表项而缩放跳变。
    const arrayNodesForSpan = step.frame.nodes.filter((node) => node.kind === 'array');
    const prefixNodesForSpan = step.frame.nodes.filter((node) => node.kind === 'prefix');
    const hashNodesForSpan = step.frame.nodes.filter((node) => node.kind === 'hash');
    const contentLayer = root.select<SVGGElement>('.layer-content').node();
    const layerBox = contentLayer?.getBoundingClientRect && contentLayer.getBBox();
    if (layerBox && arrayNodesForSpan.length && layerBox.width > 0) {
      const left = Math.min(layerBox.x, ...step.frame.nodes.map((node) => node.x - nodeWidth(node) / 2)) - 24;
      const top = Math.min(layerBox.y, LANES.arrayLabelY - 20);
      const right = Math.max(layerBox.x + layerBox.width, ...step.frame.nodes.map((node) => node.x + nodeWidth(node) / 2)) + 24;
      const bottom = Math.max(
        layerBox.y + layerBox.height,
        prefixNodesForSpan.length ? LANES.prefixY + LANES.prefixHeight + 12 : 0,
        hashNodesForSpan.length ? LANES.hashY + LANES.hashHeight + 12 : 0,
        LANES.rangeLabelY + 16,
      );
      // 只在明显变化时更新，避免相邻步骤的细微差异带来抖动。
      const prev = spanRef.current;
      if (!prev || Math.abs(prev.x - left) > 4 || Math.abs(prev.y - top) > 4 || Math.abs(prev.width - (right - left)) > 4 || Math.abs(prev.height - (bottom - top)) > 4) {
        spanRef.current = { x: left, y: top, width: right - left, height: bottom - top };
      }
    }
    fitRef.current();

    const labelLayer = root.select<SVGGElement>('.layer-labels');
    labelLayer.selectAll<SVGTextElement, LaneLabel>('text.lane-label')
      .data(laneLabels(step, locale), (label) => label.id)
      .join('text')
      .attr('class', 'lane-label')
      .attr('data-lane-label', (label) => label.id)
      .attr('x', (label) => label.x)
      .attr('y', (label) => label.y)
      .attr('text-anchor', 'start')
      .attr('fill', '#3f564d')
      .attr('font-size', 12.5)
      .attr('font-weight', 600)
      .text((label) => label.text);

    // 图例：只列出现过的节点状态；区间条单独用一行小说明。
    const legendLayer = d3.select<SVGGElement, unknown>(svgRef.current).select<SVGGElement>('.layer-legend');
    const usedStatuses = legendOrder.filter((status) => step.frame.nodes.some((node) => node.status === status));
    const legendItems = usedStatuses.map((status) => ({ status, label: text[status] }));
    const legend = legendLayer.selectAll<SVGGElement, typeof legendItems[number]>('g.legend-item')
      .data(legendItems, (item) => item.status)
      .join((enter) => {
        const item = enter.append('g').attr('class', 'legend-item');
        item.append('rect').attr('class', 'legend-swatch').attr('width', 14).attr('height', 14).attr('rx', 3);
        item.append('text').attr('class', 'legend-text').attr('x', 20).attr('y', 11).attr('font-size', 12);
        return item;
      });
    legend.select('rect.legend-swatch').attr('fill', (item) => colors[item.status].fill).attr('stroke', (item) => colors[item.status].stroke).attr('stroke-width', 1.5);
    legend.select('text.legend-text').attr('fill', '#2f443b').text((item) => item.label);


    // 图例按真实文本宽度排布，中英文标签长度不同也不会互相压叠。
    let cursor = 0;
    legend.attr('transform', function () {
      const start = cursor;
      const box = d3.select(this).select<SVGTextElement>('text').node();
      cursor += (box?.getComputedTextLength() || box?.getBBox().width || 60) + 34;
      return `translate(${start},0)`;
    });
    const rangeLegend = legendLayer.selectAll<SVGGElement, { kind: string }>('g.legend-range')
      .data(ranges.length ? [{ kind: 'range' }] : [])
      .join((enter) => {
        const item = enter.append('g').attr('class', 'legend-range');
        item.append('rect').attr('width', 18).attr('height', 6).attr('rx', 3).attr('y', 4);
        item.append('text').attr('x', 24).attr('y', 11).attr('font-size', 12);
        return item;
      });

    rangeLegend.select('rect').attr('fill', rangeBarColor);
    rangeLegend.select('text').attr('fill', '#2f443b').text(text.answer);
    rangeLegend.attr('transform', () => `translate(${cursor},0)`);
    positionLegend(svgRef.current);
    const nodesById = new Map(step.frame.nodes.map((node) => [node.id, node]));
    void nodesById;
    void statusText;
  }, [step, locale]);

  return <svg ref={svgRef} className="algorithm-svg" viewBox="0 0 1200 720" role="img" aria-label={locale === 'zh-CN' ? '算法执行画布' : 'Algorithm execution canvas'} style={{ touchAction: 'none' }}>
    <defs><marker id="arrow-tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#258464" /></marker></defs>
    <g className="zoom-layer">
      <g className="layer-content">
      <g className="layer-boxes" />
      <g className="layer-ranges" />
      <g className="layer-labels" />
      <g className="layer-nodes" />
      <g className="layer-arrows" />
      <g className="layer-arrow-labels" />
      <g className="layer-range-labels" />
      <g className="layer-chips" />
      </g>
    </g>
    <g className="layer-legend" />
  </svg>;
};

export default AlgorithmCanvas;
