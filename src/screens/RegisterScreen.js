import React, { useState } from "react";
import { Feather } from '@expo/vector-icons';
import { View, TextInput, Text, StyleSheet, TouchableOpacity } from "react-native";
import { register, login } from "../api/user";
import { useFonts } from "expo-font";
import WaveBackground from "../WaveBackground";
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function RegisterScreen({ navigation }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [fontsLoaded] = useFonts({
    Comfortaa: require("../../assets/fonts/Comfortaa-Bold.ttf")
  });

  if (!fontsLoaded) return null;

  const validate = () => {
    const newErrors = {};

    if (!username.trim()) {
      newErrors.username = "Введите имя пользователя";
    } else if (username.length < 3) {
      newErrors.username = "Минимум 3 символа";
    }

    if (!password) {
      newErrors.password = "Введите пароль";
    } else if (password.length < 4) {
      newErrors.password = "Минимум 4 символа";
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = "Подтвердите пароль";
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = "Пароли не совпадают";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;

    setLoading(true);

    try {
      const res = await register(username, password);

      if (res.status === "success") {
        const loginRes = await login(username, password);

        if (loginRes.status === "success") {
          await AsyncStorage.setItem("token", loginRes.token);
          await AsyncStorage.setItem("userId", loginRes.user.id.toString());
          navigation.navigate("Main");
        } else {
          setErrors({ general: "Не удалось войти после регистрации" });
        }
      } else {
        setErrors({ general: res.message || "Ошибка регистрации" });
      }
    } catch (err) {
      setErrors({ general: "Сервер недоступен" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <WaveBackground>
      <View style={styles.container}>
        <Text style={styles.title}>Регистрация</Text>

        {errors.general && <Text style={styles.errorText}>{errors.general}</Text>}

        {errors.username && <Text style={styles.errorText}>{errors.username}</Text>}
        <TextInput
          placeholder="Имя пользователя"
          value={username}
          onChangeText={(text) => {
            setUsername(text);
            setErrors((p) => ({ ...p, username: null }));
          }}
          style={[styles.input, errors.username && styles.inputError]}
          autoCapitalize="none"
        />

        {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
        <View style={[styles.inputWrapper, errors.password && styles.inputError]}>
          <TextInput
            placeholder="Пароль"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setErrors((p) => ({ ...p, password: null }));
            }}
            secureTextEntry={!passwordVisible}
            style={styles.inputField}
          />
          <TouchableOpacity onPress={() => setPasswordVisible(!passwordVisible)}>
            <Feather name={passwordVisible ? "eye-off" : "eye"} size={22} color="#888" />
          </TouchableOpacity>
        </View>

        {errors.confirmPassword && (
          <Text style={styles.errorText}>{errors.confirmPassword}</Text>
        )}
        <View style={[styles.inputWrapper, errors.confirmPassword && styles.inputError]}>
          <TextInput
            placeholder="Подтвердите пароль"
            value={confirmPassword}
            onChangeText={(text) => {
              setConfirmPassword(text);
              setErrors((p) => ({ ...p, confirmPassword: null }));
            }}
            secureTextEntry={!confirmPasswordVisible}
            style={styles.inputField}
          />
          <TouchableOpacity onPress={() => setConfirmPasswordVisible(!confirmPasswordVisible)}>
            <Feather name={confirmPasswordVisible ? "eye-off" : "eye"} size={22} color="#888" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleRegister}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? "Регистрация..." : "Зарегистрироваться"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate("Login")}>
          <Text style={styles.linkText}>Есть аккаунт? Войти</Text>
        </TouchableOpacity>
      </View>
    </WaveBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20 },
  title: {
    fontSize: 32,
    marginBottom: 24,
    textAlign: "center",
    fontFamily: "Comfortaa",
  },
  input: {
    fontSize: 18,
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 15,
    borderRadius: 15,
    marginBottom: 10,
    backgroundColor: "#fff",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 15,
    paddingHorizontal: 10,
    marginBottom: 10,
    backgroundColor: "#fff",
  },
  inputField: {
    flex: 1,
    fontSize: 18,
    paddingVertical: 14,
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
    marginTop: 20,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "600",
    textAlign: "center",
  },
  linkText: {
    textAlign: "center",
    marginTop: 10,
    fontSize: 16,
    color: "#c6a3ffff",
    fontWeight: "600",
  },
});
