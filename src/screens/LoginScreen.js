import React, { useState } from "react";
import { View, TextInput, Text, StyleSheet, TouchableOpacity } from "react-native";
import { login } from "../api/user";
import WaveBackground from "../WaveBackground";
import { useFonts } from "expo-font";
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function LoginScreen({ navigation }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});

  const [fontsLoaded] = useFonts({
    Comfortaa: require("../../assets/fonts/Comfortaa-Bold.ttf")
  });

  if (!fontsLoaded) {
    return null;
  }

  const validate = () => {
    const newErrors = {};

    if (!username.trim()) {
      newErrors.username = "Введите имя пользователя";
    } else if (username.length < 3) {
      newErrors.username = "Минимум 3 символа";
    }

    if (!password) {
      newErrors.password = "Введите пароль";
    } else if (password.length < 0) {
      newErrors.password = "Минимум 0 символов";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;

    try {
      const res = await login(username, password);

      if (res.status === "success") {
        await AsyncStorage.setItem("token", res.token);
        await AsyncStorage.setItem("userId", res.user.id.toString());
        await AsyncStorage.setItem("username", res.user.username || username);
        await AsyncStorage.setItem("userRole", res.user.role || "user");

        if (res.user.role === "admin") {
          navigation.navigate("AdminPanel");
        } else {
          navigation.navigate("Main");
        }
      } else {
        setErrors({ general: res.message });
      }
    } catch (err) {
      setErrors({ general: "Сервер недоступен" });
    }
  };

  return (
    <WaveBackground>
      <View style={styles.container}>
        <Text style={styles.title}>Вход</Text>

        {errors.general && <Text style={styles.errorText}>{errors.general}</Text>}

        {errors.username && <Text style={styles.errorText}>{errors.username}</Text>}
        <TextInput
          placeholder="Имя пользователя"
          value={username}
          onChangeText={(text) => {
            setUsername(text);
            setErrors((prev) => ({ ...prev, username: null }));
          }}
          style={[
            styles.input,
            errors.username && styles.inputError
          ]}
        />

        {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
        <TextInput
          placeholder="Пароль"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setErrors((prev) => ({ ...prev, password: null }));
          }}
          secureTextEntry
          style={[
            styles.input,
            errors.password && styles.inputError
          ]}
        />

        <TouchableOpacity style={styles.button} onPress={handleLogin}>
          <Text style={styles.buttonText}>Войти</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkContainer}
          onPress={() => navigation.navigate("Register")}
        >
          <Text style={styles.questionText}>Нету аккаунта?</Text>
          <Text style={styles.linkText}>Регистрация</Text>
        </TouchableOpacity>
      </View>
    </WaveBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  title: {
    fontSize: 32,
    marginBottom: 24,
    textAlign: "center",
    fontFamily: "Comfortaa",
  },
  input: {
    fontSize: 18,
    color: "#4b4b4bff",
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 15,
    marginBottom: 10,
    borderRadius: 15,
  },
  inputError: {
    borderColor: "#ff4d4f",
  },
  errorText: {
    color: "#ff4d4f",
    fontSize: 14,
    marginBottom: 6,
    marginLeft: 4,
  },
  button: {
    backgroundColor: "#c6a3ffff",
    paddingVertical: 14,
    borderRadius: 40,
    marginBottom: 10,
    marginTop: 20,
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  buttonText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "600",
    textAlign: "center",
  },
  linkContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  questionText: {
    fontSize: 16,
    color: "#4b4b4bff",
    marginRight: 108,
  },
  linkText: {
    fontSize: 16,
    color: "#c6a3ffff",
  },
});
