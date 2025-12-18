import React, { useState, useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { TouchableOpacity } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import SearchScreen from "./src/screens/SearchScreen";
import AddPhotoScreen from "./src/screens/AddPhotoScreen";
import NotificationsScreen from "./src/screens/NotificationsScreen";
import UserProfileScreen from "./src/screens/UserProfileScreen"; 
import EditProfileScreen from './src/screens/EditProfileScreen';
import FriendsListScreen from './src/screens/FriendsListScreen';
import AdminPanelScreen from "./src/screens/AdminPanelScreen";
import AdminReportsScreen from "./src/screens/AdminReportsScreen";
import AdminStatsScreen from "./src/screens/AdminStatsScreen";

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Основной таб-навигатор для обычных пользователей
function MainTabs({ onLogout }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          } else if (route.name === 'Search') {
            iconName = focused ? 'search' : 'search-outline';
          } else if (route.name === 'AddPhoto') {
            iconName = focused ? 'add-circle' : 'add-circle-outline';
          } else if (route.name === 'Notifications') {
            iconName = focused ? 'notifications' : 'notifications-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#c6a3ffff',
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: {
          height: 60,
          paddingBottom: 10,
          paddingTop: 5,
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#eee',
        },
        tabBarLabelStyle: {
          fontSize: 12,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Profile">
        {(props) => <ProfileScreen {...props} onLogoutFromApp={onLogout} />}
      </Tab.Screen>
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="AddPhoto" component={AddPhotoScreen} />
      <Tab.Screen name="Notifications" component={NotificationsScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);

  const checkAuth = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const role = await AsyncStorage.getItem("userRole");
      const userId = await AsyncStorage.getItem("userId");
      
      console.log("🔍 App.js: Проверка авторизации", { 
        token: token ? "есть" : "нет", 
        role: role || "не определена",
        userId: userId || "нет"
      });
      
      // Проверяем, что токен существует и имеет правильный формат (JWT имеет 3 части разделенные точками)
      const isValidToken = token && token.length > 20 && token.split('.').length === 3;
      
      if (isValidToken && role && userId) {
        setUserRole(role);
        setIsAuthenticated(true);
      } else {
        // Если токен невалидный, очищаем хранилище
        if (!isValidToken) {
          await AsyncStorage.multiRemove(['token', 'userId', 'userRole', 'username']);
        }
        setIsAuthenticated(false);
        setUserRole(null);
      }
    } catch (error) {
      console.error("💥 Ошибка проверки авторизации:", error);
      setIsAuthenticated(false);
      setUserRole(null);
    }
  };

  useEffect(() => {
    checkAuth();
    setIsLoading(false);
  }, []);

  // Функция для выхода
  const handleLogout = async () => {
    console.log("🚪 App.js: Выход из приложения");
    try {
      await AsyncStorage.multiRemove(['token', 'userId', 'userRole', 'username']);
    } catch (error) {
      console.error("Ошибка при очистке хранилища:", error);
    }
    setIsAuthenticated(false);
    setUserRole(null);
  };

  if (isLoading) {
    return null;
  }

  // Определяем начальный экран на основе авторизации
  const getInitialRoute = () => {
    if (!isAuthenticated) {
      return 'Login';
    }
    if (userRole === 'admin') {
      return 'AdminPanel';
    }
    return 'Main';
  };

  return (
    <NavigationContainer>
      <Stack.Navigator 
        screenOptions={{ headerShown: false }}
        initialRouteName={getInitialRoute()}
      >
        {/* Регистрируем ВСЕ экраны сразу, но контролируем доступ через navigation */}
        
        {/* Экраны для неавторизованных */}
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        
        {/* Экраны для обычных пользователей */}
        <Stack.Screen name="Main">
          {(props) => <MainTabs {...props} onLogout={handleLogout} />}
        </Stack.Screen>
        <Stack.Screen name="UserProfile" component={UserProfileScreen} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        <Stack.Screen name="FriendsList" component={FriendsListScreen} />
        
        {/* Экраны для администраторов */}
        <Stack.Screen name="AdminPanel">
          {(props) => <AdminPanelScreen {...props} onLogout={handleLogout} />}
        </Stack.Screen>
        <Stack.Screen name="AdminReports" component={AdminReportsScreen} />
        <Stack.Screen name="AdminStats" component={AdminStatsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}