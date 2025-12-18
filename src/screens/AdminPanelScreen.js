import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Modal,
  Dimensions
} from "react-native";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');
const PHONE_WIDTH = 390;
const MODAL_WIDTH = Math.min(width * 0.85, PHONE_WIDTH * 0.9, 340);

export default function AdminPanelScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alertVisible, setAlertVisible] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    title: '',
    message: '',
    buttons: [],
  });

  useEffect(() => {
    loadUserData();
  }, []);

  const showAlert = (title, message, buttons) => {
    setAlertConfig({
      title,
      message,
      buttons,
    });
    setAlertVisible(true);
  };

  const hideAlert = () => {
    setAlertVisible(false);
  };

  const loadUserData = async () => {
    try {
      const username = await AsyncStorage.getItem("username");
      const role = await AsyncStorage.getItem("userRole");

      if (role !== 'admin') {
        showAlert(
          "Доступ запрещен",
          "У вас нет прав администратора",
          [{ 
            text: "OK", 
            onPress: () => {
              hideAlert();
              handleLogout();
            }
          }]
        );
        return;
      }
      
      setUser({ username, role });
    } catch (error) {
      console.error("Ошибка загрузки данных:", error);
      showAlert(
        "Ошибка",
        "Не удалось загрузить данные пользователя",
        [{ 
          text: "OK", 
          onPress: () => hideAlert()
        }]
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    showAlert(
      "Выход",
      "Вы действительно хотите выйти?",
      [
        { 
          text: "Отмена", 
          style: "cancel",
          onPress: () => hideAlert()
        },
        { 
          text: "Выйти", 
          style: "destructive",
          onPress: async () => {
            hideAlert();
            try {
              // Очищаем данные пользователя
              await AsyncStorage.multiRemove([
                'username', 
                'userRole', 
                'userToken',
                'token',
                'userId'
              ]);
              // Переходим на экран логина
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            } catch (error) {
              console.error("Ошибка при выходе:", error);
              // Все равно переходим на логин
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            }
          }
        }
      ]
    );
  };

  const menuItems = [
    {
      id: 'reports',
      title: 'Жалобы',
      icon: 'warning',
      color: '#f59e0b',
      screen: 'AdminReports',
      description: 'Просмотр и управление жалобами'
    },
    {
      id: 'stats',
      title: 'Статистика',
      icon: 'stats-chart',
      color: '#3b82f6',
      screen: 'AdminStats',
      description: 'Статистика приложения'
    },
    {
      id: 'users',
      title: 'Пользователи',
      icon: 'people',
      color: '#10b981',
      screen: 'AdminUsers',
      description: 'Управление пользователями'
    },
    {
      id: 'content',
      title: 'Контент',
      icon: 'images',
      color: '#8b5cf6',
      screen: 'AdminContent',
      description: 'Управление фото и комментариями'
    },
  ];

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#c6a3ff" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Кастомный Alert */}
      <Modal
        visible={alertVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={hideAlert}
      >
        <TouchableOpacity 
          style={styles.alertOverlay} 
          activeOpacity={1}
          onPress={hideAlert}
        >
          <View style={styles.alertContainer}>
            <Text style={styles.alertTitle}>{alertConfig.title}</Text>
            <Text style={styles.alertMessage}>{alertConfig.message}</Text>
            
            <View style={styles.alertButtons}>
              {alertConfig.buttons.map((button, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.alertButton,
                    button.style === 'destructive' && styles.destructiveButton,
                    button.style === 'cancel' && styles.cancelButton,
                  ]}
                  onPress={button.onPress}
                >
                  <Text style={[
                    styles.alertButtonText,
                    button.style === 'destructive' && styles.destructiveText,
                  ]}>
                    {button.text}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Шапка */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcome}>Админ панель</Text>
          <Text style={styles.username}>
            {user?.username ? `Привет, ${user.username}!` : 'Администратор'}
          </Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Ionicons name="log-out" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Меню */}
      <ScrollView style={styles.menuContainer}>
        <Text style={styles.sectionTitle}>Управление</Text>
        
        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.menuItem}
            onPress={() => {
              if (item.screen === 'AdminReports' || item.screen === 'AdminStats') {
                navigation.navigate(item.screen);
              } else {
                showAlert(
                  "В разработке", 
                  "Этот раздел пока в разработке",
                  [{ 
                    text: "OK", 
                    onPress: () => hideAlert()
                  }]
                );
              }
            }}
          >
            <View style={[styles.menuIcon, { backgroundColor: `${item.color}20` }]}>
              <Ionicons name={item.icon} size={28} color={item.color} />
            </View>
            <View style={styles.menuContent}>
              <Text style={styles.menuTitle}>{item.title}</Text>
              <Text style={styles.menuDescription}>{item.description}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    backgroundColor: '#c6a3ff',
  },
  welcome: {
    fontSize: 20,
    color: '#fff',
    fontWeight: '600',
  },
  username: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
  },
  logoutButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginHorizontal: 20,
    marginVertical: 20,
  },
  menuContainer: {
    flex: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginVertical: 8,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  menuIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  menuDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginVertical: 20,
    padding: 20,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  infoContent: {
    flex: 1,
    marginLeft: 15,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  footer: {
    padding: 15,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    backgroundColor: '#fff',
  },
  footerText: {
    fontSize: 14,
    color: '#666',
  },
  footerVersion: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  // Стили для кастомного Alert
  alertOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 15,
  },
  alertContainer: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 24,
    width: MODAL_WIDTH,
  },
  alertTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#000',
    textAlign: 'center',
  },
  alertMessage: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
    lineHeight: 22,
    textAlign: 'center',
  },
  alertButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  alertButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
  alertButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
  },
  destructiveButton: {
    backgroundColor: '#ffebee',
  },
  destructiveText: {
    color: '#d32f2f',
  },
});