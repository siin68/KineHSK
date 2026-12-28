import React, { useEffect, useRef, type ReactNode } from "react";
import { Animated, PanResponder, View } from "react-native";
import { useApp } from "../state/app-context";
import { T } from "./ui";

export function SwipeCard({
  enabled,
  allowRight = true,
  leftTone = "warn",
  leftLabel = "Cần ôn ↺",
  rightLabel = "Đã nhớ ✓",
  onSwipeLeft,
  onSwipeRight,
  children,
}: {
  enabled: boolean;
  allowRight?: boolean;
  leftTone?: "warn" | "neutral";
  leftLabel?: string;
  rightLabel?: string;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  children: ReactNode;
}) {
  const { p } = useApp();
  const dx = useRef(new Animated.Value(0)).current;
  const enabledRef = useRef(enabled);
  const allowRightRef = useRef(allowRight);
  const leftRef = useRef(onSwipeLeft);
  const rightRef = useRef(onSwipeRight);

  useEffect(() => {
    enabledRef.current = enabled;
    allowRightRef.current = allowRight;
    leftRef.current = onSwipeLeft;
    rightRef.current = onSwipeRight;
    if (!enabled) dx.setValue(0);
  }, [enabled, allowRight, onSwipeLeft, onSwipeRight, dx]);

  const responder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        enabledRef.current &&
        Math.abs(g.dx) > 14 &&
        Math.abs(g.dx) > Math.abs(g.dy) * 1.4 &&
        (g.dx < 0 || allowRightRef.current),
      onPanResponderMove: (_, g) => {
        if (g.dx > 0 && !allowRightRef.current) {
          dx.setValue(Math.min(24, g.dx * 0.2));
        } else {
          dx.setValue(g.dx);
        }
      },
      onPanResponderRelease: (_, g) => {
        const hitRight =
          allowRightRef.current && (g.dx > 85 || (g.vx > 0.65 && g.dx > 40));
        const hitLeft = g.dx < -85 || (g.vx < -0.65 && g.dx < -40);
        if (hitRight || hitLeft) {
          Animated.timing(dx, {
            toValue: hitRight ? 340 : -340,
            duration: 140,
            useNativeDriver: true,
          }).start(() => {
            dx.setValue(0);
            if (hitRight) rightRef.current();
            else leftRef.current();
          });
        } else {
          Animated.spring(dx, {
            toValue: 0,
            useNativeDriver: true,
            speed: 24,
            bounciness: 5,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(dx, {
          toValue: 0,
          useNativeDriver: true,
          speed: 24,
        }).start();
      },
    }),
  ).current;

  const rotate = dx.interpolate({
    inputRange: [-180, 0, 180],
    outputRange: ["-6deg", "0deg", "6deg"],
    extrapolate: "clamp",
  });
  const rightOpacity = dx.interpolate({
    inputRange: [18, 85],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  const leftOpacity = dx.interpolate({
    inputRange: [-85, -18],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const leftBg = leftTone === "neutral" ? p.mint : p.wash;
  const leftBorder = leftTone === "neutral" ? p.jade : p.accent;
  const leftText = leftTone === "neutral" ? p.jade : p.accent;

  return (
    <Animated.View
      {...responder.panHandlers}
      style={{ transform: [{ translateX: dx }, { rotate }] }}
    >
      {children}
      {enabled && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 14,
            left: 14,
            right: 14,
            flexDirection: "row",
            justifyContent: "space-between",
          }}
        >
          <Animated.View
            style={{
              opacity: allowRight ? rightOpacity : 0,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 12,
              backgroundColor: p.mint,
              borderColor: p.jade,
              borderWidth: 1.5,
            }}
          >
            <T bold size={13} color={p.jade}>
              {rightLabel}
            </T>
          </Animated.View>
          <Animated.View
            style={{
              opacity: leftOpacity,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 12,
              backgroundColor: leftBg,
              borderColor: leftBorder,
              borderWidth: 1.5,
            }}
          >
            <T bold size={13} color={leftText}>
              {leftLabel}
            </T>
          </Animated.View>
        </View>
      )}
    </Animated.View>
  );
}
