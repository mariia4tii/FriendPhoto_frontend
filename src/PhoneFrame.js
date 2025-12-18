import React from "react";
import { View, StyleSheet, ActivityIndicator, Text } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import TypeWriter from "./TypeWriter";
import { useFonts } from "expo-font";

export default function PhoneFrame({ loading, children }) {

  const [fontsLoaded] = useFonts({
    SigmarOne: require("../assets/fonts/SigmarOne-Regular.ttf")
  });

  if (!fontsLoaded) {
    return null; 
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.phone}>
        {loading ? (
           <LinearGradient
           colors={["#c6a3ffff", "#ffffff"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.loadingContainer}
           >
            <TypeWriter
              text="F riendPhoto"
              speed={100}
              blinkSpeed={400}
              cursor="|"
              cursorBlink={true}
              hideCursorOnFinish={true}
              style={styles.loadingText}
            />

          </LinearGradient>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
    transform: [{ scale: calcScale() }],
  },

  phone: {
    width: 390,
    height: 844,
    backgroundColor: "#fff",
    borderWidth: 12,
    borderColor: "#000",
    borderRadius: 50,
    overflow: "hidden",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  loadingText: {
    alignItems: "center",
    fontSize: 24,
    fontWeight: "500",
    color: "#333",
    fontFamily: "SigmarOne",
  },
});

function calcScale() {
  if (typeof window === "undefined") return 1;
  const sw = window.innerWidth;
  const sh = window.innerHeight;

  const pw = 390 + 24; 
  const ph = 844 + 24;

  const scaleW = sw / pw;
  const scaleH = sh / ph;

  return Math.min(scaleW, scaleH, 1);
}
