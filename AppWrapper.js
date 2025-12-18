import React, { useEffect, useState } from "react";
import { View } from "react-native";       
import PhoneFrame from "./src/PhoneFrame";
import App from "./App";

export default function AppWrapper() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setTimeout(() => setLoading(false), 1500);
  }, []);

  return (
    <View style={{
      flex: 1,
      backgroundColor: "rgba(0, 0, 0, 0.5)",
      alignItems: "center",
      justifyContent: "center",
    }}>
    <PhoneFrame loading={loading}>
      {!loading && <App />}
    </PhoneFrame>
    </View>
  );
}
