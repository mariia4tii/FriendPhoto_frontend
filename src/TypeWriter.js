import React, { useEffect, useRef, useState } from "react";
import { Text } from "react-native";

export default function TypeWriter({
  text = "",
  speed = 120,
  blinkSpeed = 500,
  cursor = "|",
  cursorBlink = true,
  hideCursorOnFinish = false,
  style,
}) {
  const [displayed, setDisplayed] = useState("");
  const [showCursor, setShowCursor] = useState(true);

  const indexRef = useRef(0);
  const timeoutRef = useRef(null);
  const blinkRef = useRef(null);

  useEffect(() => {
    setDisplayed("");
    indexRef.current = 0;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    function tick() {
      if (!text || indexRef.current >= text.length) {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
        return;
      }

      setDisplayed((prev) => prev + text.charAt(indexRef.current));
      indexRef.current += 1;

      timeoutRef.current = setTimeout(tick, speed);
    }

    timeoutRef.current = setTimeout(tick, speed);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [text, speed]);

  useEffect(() => {
    if (!cursorBlink) {
      setShowCursor(false);
      return;
    }

    setShowCursor(true);

    if (blinkRef.current) {
      clearInterval(blinkRef.current);
    }
    blinkRef.current = setInterval(() => {
      setShowCursor((s) => !s);
    }, blinkSpeed);

    return () => {
      if (blinkRef.current) {
        clearInterval(blinkRef.current);
        blinkRef.current = null;
      }
    };
  }, [cursorBlink, blinkSpeed, text]);

  const shouldShowCursor =
    cursorBlink &&
    showCursor &&
    (!hideCursorOnFinish || displayed.length < text.length);

  return (
    <Text style={style}>
      {displayed}
      {shouldShowCursor ? cursor : ""}
    </Text>
  );
}
