import React from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Path } from "react-native-svg";

export default function WaveBackground({ children }) {
  return (
    <View style={styles.container}>
      <Svg
        width="100%"
        height="200"
        viewBox="0 0 1445 790"
        style={styles.wave}
      >
        <Path
          fill="#c6a3ffff"
          d="M0,748L60,700C120,652,240,556,360,508C480,460,600,460,720,508C840,556,960,652,1080,700C1200,748,1320,748,1380,700L1500,652V0H0Z"
        />

      </Svg>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  wave: {
    position: "absolute",
    top: 0,
  },
});
