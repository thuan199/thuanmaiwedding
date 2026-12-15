"use client";
import { useLayoutEffect, useRef } from "react";
import styles from "./fit-name.module.css";

export default function FitName({ children }: { children: string }) {
  const line = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const outer = line.current;
    const inner = text.current;
    if (!outer || !inner) return;
    let active = true;
    const fit = () => {
      if (!active) return;
      inner.style.fontSize = "inherit";
      const available = outer.clientWidth - 8;
      const natural = inner.getBoundingClientRect().width;
      const fontSize = parseFloat(getComputedStyle(inner).fontSize);
      if (available > 0 && natural > available) {
        inner.style.fontSize = `${(fontSize * available) / natural}px`;
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(outer);
    void document.fonts.ready.then(fit);
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      active = false;
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [children]);
  return (
    <span
      ref={line}
      className={styles.line}
      style={{
        display: "block",
        fontSize: "inherit",
        fontWeight: "inherit",
        lineHeight: "inherit",
        color: "inherit",
        margin: 0,
        letterSpacing: "inherit",
      }}
    >
      <span
        ref={text}
        className={styles.text}
        style={{
          display: "inline-block",
          fontSize: "inherit",
          fontWeight: "inherit",
          lineHeight: "inherit",
          color: "inherit",
          margin: 0,
          letterSpacing: "inherit",
        }}
      >
        {children}
      </span>
    </span>
  );
}
