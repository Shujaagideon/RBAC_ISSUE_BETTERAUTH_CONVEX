"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * FancyLoader
 * - variant: "equalizer" | "ring"
 * - size: "sm" | "md" | "lg"
 * - label: screen-reader text
 * - fullscreen: center on viewport with soft accents
 */
export function FancyLoader({
  variant = "equalizer",
  size = "md",
  label = "Loading",
  fullscreen = false,
  className,
}: {
  variant?: "equalizer" | "ring";
  size?: "sm" | "md" | "lg";
  label?: string;
  fullscreen?: boolean;
  className?: string;
}) {
  const Wrapper = fullscreen ? "main" : "div";

  return (
    <Wrapper
      className={cn(
        fullscreen
          ? "relative min-h-svh grid place-items-center overflow-hidden bg-background text-foreground px-4"
          : "relative inline-flex items-center justify-center",
        className
      )}
      role={fullscreen ? "status" : undefined}
      aria-live="polite"
      aria-busy="true"
    >
      {fullscreen ? <BackgroundAccents /> : null}

      {variant === "equalizer" ? (
        <Equalizer size={size} />
      ) : (
        <RingSpinner size={size} />
      )}

      <span className="sr-only">{label}</span>
    </Wrapper>
  );
}

/**
 * Background accents to match your SignIn/Sidebar aesthetic.
 */
function BackgroundAccents() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 bg-noise"/>
  );
}

/**
 * Equalizer: animated bars with staggered easing and soft glow.
 * Variant inspired by equalizer UI patterns.
 * Related inspiration and equalizer UI ideas can be found across community repos:
 * [github.com](https://github.com/ritey01/Equalizer-landing-page),
 * [github.com](https://github.com/abdulrashid232/Equalizer-project),
 * [github.com](https://github.com/magsaram/Equalizer-landing-page),
 * and implementations in web/react contexts like [github.com](https://github.com/theobourgeois/WebEq) and
 * [github.com](https://github.com/Buddhalow/react-native-equalizer).
 */
function Equalizer({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const dims =
    size === "sm"
      ? { w: 44, h: 24, barW: 4, gap: 4 }
      : size === "lg"
      ? { w: 96, h: 48, barW: 6, gap: 6 }
      : { w: 72, h: 36, barW: 5, gap: 5 };

  const bars = 7; // odd number for symmetry
  const heights = Array.from({ length: bars }, (_, i) => i);

  return (
    <div
      aria-hidden
      className="relative"
      style={{ width: dims.w, height: dims.h }}
    >
      {/* subtle glow */}
      <div
        className="absolute inset-0 blur-md opacity-30"
        style={{
          background:
            "linear-gradient(90deg, var(--color-primary), var(--color-chart-2))",
          borderRadius: 10,
        }}
      />
      {/* bars */}
      <div className="relative flex h-full items-end justify-center">
        {heights.map((i) => {
          const isCenter = i === Math.floor(bars / 2);
          const delay = `${i * 80}ms`;
          return (
            <span
              key={i}
              className="mx-0.5 inline-block animate-eq rounded-[2px]"
              style={{
                width: dims.barW,
                marginLeft: dims.gap / 2,
                marginRight: dims.gap / 2,
                background:
                  "linear-gradient(180deg, var(--color-primary), var(--color-chart-2))",
                boxShadow:
                  "0 0 0 1px hsl(var(--color-border) / 0.5) inset, 0 4px 12px hsl(0 0% 0% / 0.15)",
                animationDelay: delay,
                height: isCenter ? dims.h * 0.85 : dims.h * 0.7,
              }}
            />
          );
        })}
      </div>

      <style jsx>{`
        @keyframes eq {
          0%,
          100% {
            transform: scaleY(0.45);
          }
          50% {
            transform: scaleY(1);
          }
        }
        .animate-eq {
          animation: eq 1100ms cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
          transform-origin: center bottom;
        }
      `}</style>
    </div>
  );
}

/**
 * RingSpinner: refined conic ring with center dot and smooth rotation.
 * Based on minimalist conic-gradient spinner techniques.
 */
function RingSpinner({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const dims = size === "sm" ? 24 : size === "lg" ? 48 : 32;
  const gapPx = 5; // ring thickness control

  return (
    <div aria-hidden className="relative" style={{ width: dims, height: dims }}>
      {/* Outer subtle glow */}
      <div
        className="absolute inset-0 rounded-full blur-[6px] opacity-40"
        style={{
          background:
            "conic-gradient(from 0deg, var(--color-primary), transparent 60%)",
        }}
      />
      {/* Main ring */}
      <div
        className={cn("relative inline-block animate-spin-smooth rounded-full")}
        style={{
          width: "100%",
          height: "100%",
          background:
            "conic-gradient(from 0deg, var(--color-primary) 0deg, var(--color-primary) 120deg, transparent 120deg 360deg)",
          WebkitMask: `radial-gradient(farthest-side, transparent calc(50% - ${gapPx}px), #000 calc(50% - ${
            gapPx - 1
          }px))`,
          mask: `radial-gradient(farthest-side, transparent calc(50% - ${gapPx}px), #000 calc(50% - ${
            gapPx - 1
          }px))`,
        }}
      />
      {/* Center dot for balance */}
      <div className="absolute inset-0 grid place-items-center">
        <span className="h-1.5 w-1.5 rounded-full bg-primary/80" />
      </div>

      <style jsx>{`
        @keyframes spin-smooth {
          to {
            transform: rotate(360deg);
          }
        }
        .animate-spin-smooth {
          animation: spin-smooth 900ms linear infinite;
        }
      `}</style>
    </div>
  );
}