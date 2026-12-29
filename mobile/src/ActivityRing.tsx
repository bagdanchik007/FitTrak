import { useLanguage } from "./Language";
import React, { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Text, View } from "react-native";
import { fmt, palette, styles } from "./ui";

export function ActivityRing({
  steps,
  goal,
}: {
  steps?: number;
  goal?: number;
}) {
  const { t: tr } = useLanguage();

  const [progress] = useState(() => new Animated.Value(0));
  const fraction = steps != null && goal ? Math.min(steps / goal, 1) : 0;
  useEffect(() => {
    let active = true;
    const animate = (reduce: boolean) => {
      if (!active) return;
      if (reduce) progress.setValue(fraction);
      else
        Animated.timing(progress, {
          toValue: fraction,
          duration: 540,
          useNativeDriver: true,
        }).start();
    };
    AccessibilityInfo.isReduceMotionEnabled()
      .then(animate)
      .catch(() => animate(true));
    return () => {
      active = false;
      progress.stopAnimation();
    };
  }, [fraction, progress]);
  const circle = { width: 108, height: 108, borderWidth: 9, borderRadius: 54 };
  return (
    <View
      style={{
        width: 108,
        height: 108,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View style={{ ...circle, position: "absolute", borderColor: "#333" }} />
      {[0, 1].map((side) => (
        <View
          key={side}
          style={{
            position: "absolute",
            left: side ? 0 : 54,
            width: 54,
            height: 108,
            overflow: "hidden",
          }}
        >
          <Animated.View
            style={{
              ...circle,
              left: side ? 0 : -54,
              borderColor: "transparent",
              borderRightColor: palette.brand,
              borderTopColor: palette.brand,
              transform: [
                {
                  rotate: progress.interpolate({
                    inputRange: [side / 2, (side + 1) / 2],
                    outputRange: side
                      ? ["45deg", "225deg"]
                      : ["-135deg", "45deg"],
                    extrapolate: "clamp",
                  }),
                },
              ],
            }}
          />
        </View>
      ))}
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.title, { maxWidth: 82 }]}
      >
        {steps == null ? "–" : fmt(steps)}
      </Text>
      <Text style={{ color: palette.muted, fontSize: 12 }}>
        {tr("Schritte")}
      </Text>
    </View>
  );
}
