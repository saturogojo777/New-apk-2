import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Circle, Group, Path, Skia } from '@shopify/react-native-skia';

import { colors, radius } from '../theme';

// Line icons drawn with Skia (already a dependency — no icon library added).
// Each path uses a 24 x 24 coordinate space and is scaled to the requested size.
const ICONS = {
  photo: {
    stroke: [
      'M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 17V7A1.5 1.5 0 0 1 4 5.5Z',
      'M3 16.5 8.5 11l4 4 2.5-2.5 5.5 5.5',
    ],
    circle: [{ cx: 8.5, cy: 9.5, r: 1.6 }],
  },
  signature: {
    stroke: ['M3.5 20.5l4-1 9.5-9.5a2.1 2.1 0 0 0-3-3L4.5 16.5l-1 4Z', 'M14 20.5c3 0 4.5-1.5 6.5-1.5'],
    circle: [],
  },
  folder: {
    stroke: ['M3 7.5A1.5 1.5 0 0 1 4.5 6h4l2 2h7A1.5 1.5 0 0 1 19 9.5v8A1.5 1.5 0 0 1 17.5 19h-13A1.5 1.5 0 0 1 3 17.5v-10Z'],
    circle: [{ cx: 10, cy: 12.5, r: 1.4 }],
  },
};

function buildIcon(name) {
  const spec = ICONS[name] ?? ICONS.photo;
  return {
    paths: spec.stroke.map((d) => Skia.Path.MakeFromSVGString(d)).filter(Boolean),
    circles: spec.circle,
  };
}

export default function AppIcon({ name, size = 26, color = colors.primary, tile = true }) {
  const icon = useMemo(() => buildIcon(name), [name]);
  const iconCanvas = (
    <Canvas style={{ width: size, height: size }}>
      <Group transform={[{ scale: size / 24 }]}>
        {icon.paths.map((path, index) => (
          <Path
            key={`p-${index}`}
            path={path}
            style="stroke"
            strokeWidth={1.7}
            strokeCap="round"
            strokeJoin="round"
            color={color}
          />
        ))}
        {icon.circles.map((circle, index) => (
          <Circle
            key={`c-${index}`}
            cx={circle.cx}
            cy={circle.cy}
            r={circle.r}
            style="stroke"
            strokeWidth={1.7}
            color={color}
          />
        ))}
      </Group>
    </Canvas>
  );

  if (!tile) return iconCanvas;

  return (
    <View style={[styles.tile, { width: size + 26, height: size + 26 }]}>{iconCanvas}</View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.tile,
    backgroundColor: colors.primarySoft,
  },
});
