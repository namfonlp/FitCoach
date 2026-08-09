import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { useT } from '@/i18n';
import { colors, font, radius, spacing } from '@/theme';

export type ChartPoint = {
  /** Short x-axis caption, e.g. `3 ส.ค.` */
  label: string;
  value: number;
};

const PAD = { left: 38, right: 12, top: 14, bottom: 22 };

function niceBounds(values: number[]): [number, number] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) return [min - 1, max + 1];
  const pad = (max - min) * 0.15;
  return [min - pad, max + pad];
}

/**
 * A single-series line chart. Values are plotted with straight segments rather
 * than smoothed curves, so a reading is never drawn somewhere it never was.
 * Dragging across the chart reveals the value under the finger.
 */
export function LineChart({
  points,
  color = colors.accent,
  height = 190,
  decimals = 1,
  unit,
}: {
  points: ChartPoint[];
  color?: string;
  height?: number;
  decimals?: number;
  unit?: string;
}) {
  const t = useT();
  const [width, setWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const geometry = useMemo(() => {
    if (width === 0 || points.length === 0) return null;

    const values = points.map((p) => p.value);
    const [lo, hi] = niceBounds(values);
    const plotW = Math.max(1, width - PAD.left - PAD.right);
    const plotH = Math.max(1, height - PAD.top - PAD.bottom);

    const x = (i: number) =>
      PAD.left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
    const y = (v: number) => PAD.top + plotH - ((v - lo) / (hi - lo)) * plotH;

    const coords = points.map((p, i) => ({ x: x(i), y: y(p.value) }));
    const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x},${c.y}`).join(' ');
    const area =
      `${line} L${coords[coords.length - 1].x},${PAD.top + plotH}` +
      ` L${coords[0].x},${PAD.top + plotH} Z`;

    // Four gridlines, labelled at the extremes and the two quarter points.
    const ticks = [0, 1, 2, 3].map((i) => {
      const v = hi - ((hi - lo) / 3) * i;
      return { v, y: y(v) };
    });

    return { coords, line, area, ticks, plotW, plotH, lo, hi };
  }, [width, height, points]);

  const handleTouch = (e: GestureResponderEvent) => {
    if (!geometry || points.length === 0) return;
    const touchX = e.nativeEvent.locationX;
    let nearest = 0;
    let best = Infinity;
    geometry.coords.forEach((c, i) => {
      const d = Math.abs(c.x - touchX);
      if (d < best) {
        best = d;
        nearest = i;
      }
    });
    setActiveIndex(nearest);
  };

  if (points.length === 0) {
    return (
      <View style={[s.placeholder, { height }]}>
        <Text style={[font.caption, { color: colors.textFaint }]}>{t('chart.noData')}</Text>
      </View>
    );
  }

  const active = activeIndex !== null ? points[activeIndex] : null;
  const activeCoord = activeIndex !== null && geometry ? geometry.coords[activeIndex] : null;

  return (
    <View style={{ gap: spacing.sm }}>
      <View
        onLayout={onLayout}
        style={{ height }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={handleTouch}
        onResponderMove={handleTouch}
        onResponderRelease={() => setActiveIndex(null)}
        onResponderTerminate={() => setActiveIndex(null)}
      >
        {geometry ? (
          <Svg width={width} height={height}>
            <Defs>
              <LinearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={color} stopOpacity="0.28" />
                <Stop offset="1" stopColor={color} stopOpacity="0" />
              </LinearGradient>
            </Defs>

            {geometry.ticks.map((t, i) => (
              <Line
                key={`grid-${i}`}
                x1={PAD.left}
                y1={t.y}
                x2={width - PAD.right}
                y2={t.y}
                stroke={colors.borderSoft}
                strokeWidth={1}
              />
            ))}
            {geometry.ticks.map((t, i) => (
              <SvgText
                key={`tick-${i}`}
                x={PAD.left - 6}
                y={t.y + 4}
                fill={colors.textFaint}
                fontSize={10}
                textAnchor="end"
              >
                {t.v.toFixed(decimals)}
              </SvgText>
            ))}

            <Path d={geometry.area} fill="url(#areaFill)" />
            <Path
              d={geometry.line}
              stroke={color}
              strokeWidth={2.5}
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {geometry.coords.map((c, i) => (
              <Circle
                key={`dot-${i}`}
                cx={c.x}
                cy={c.y}
                r={i === geometry.coords.length - 1 ? 4.5 : 2.5}
                fill={i === geometry.coords.length - 1 ? color : colors.bg}
                stroke={color}
                strokeWidth={1.5}
              />
            ))}

            {activeCoord ? (
              <>
                <Line
                  x1={activeCoord.x}
                  y1={PAD.top}
                  x2={activeCoord.x}
                  y2={PAD.top + geometry.plotH}
                  stroke={color}
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
                <Circle cx={activeCoord.x} cy={activeCoord.y} r={6} fill={color} />
              </>
            ) : null}

            <SvgText
              x={PAD.left}
              y={height - 6}
              fill={colors.textFaint}
              fontSize={10}
              textAnchor="start"
            >
              {points[0].label}
            </SvgText>
            {points.length > 1 ? (
              <SvgText
                x={width - PAD.right}
                y={height - 6}
                fill={colors.textFaint}
                fontSize={10}
                textAnchor="end"
              >
                {points[points.length - 1].label}
              </SvgText>
            ) : null}
          </Svg>
        ) : null}
      </View>

      <View style={s.readout}>
        <Text style={[font.caption, { color: colors.textDim }]}>
          {active ? active.label : t('chart.recordCount', { n: points.length })}
        </Text>
        <Text style={[font.label, { color }]}>
          {active
            ? `${active.value.toFixed(decimals)}${unit ? ` ${unit}` : ''}`
            : t('chart.tapHint')}
        </Text>
      </View>
    </View>
  );
}

/** Tiny trend line for the small-multiples grid and team list rows. */
export function Sparkline({
  values,
  color = colors.accent,
  width = 64,
  height = 24,
}: {
  values: number[];
  color?: string;
  width?: number;
  height?: number;
}) {
  if (values.length < 2) {
    return <View style={{ width, height }} />;
  }
  const [lo, hi] = niceBounds(values);
  const d = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * (width - 2) + 1;
      const y = height - 2 - ((v - lo) / (hi - lo)) * (height - 4);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <Svg width={width} height={height}>
      <Path
        d={d}
        stroke={color}
        strokeWidth={1.8}
        fill="none"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}

const s = StyleSheet.create({
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
  },
  readout: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
