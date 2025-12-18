import React, { useEffect, useState } from "react";
import { 
  View, 
  Text, 
  Image, 
  Button, 
  ActivityIndicator, 
  Modal,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  StyleSheet,
  Dimensions
} from "react-native";
import { useFonts } from "expo-font";
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import UserGallery from "./UserGallery"; 
import { getProfile } from "../api/user";
import WaveBackground from "../WaveBackground";
import { LinearGradient } from "expo-linear-gradient";

const API_URL = "http://localhost/photo_api";
const { width } = Dimensions.get('window');
const MODAL_WIDTH = Math.min(width * 0.85, 340);

export default function ProfileScreen({ navigation, onLogoutFromApp }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  

  useEffect(() => {
    loadProfile();
  }, []);
  
  const loadProfile = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      
      const storedToken = await AsyncStorage.getItem("token");
      console.log("🔍 ProfileScreen: Токен из хранилища:", storedToken ? "есть" : "нет");
      
      if (!storedToken) {
        console.log("❌ ProfileScreen: Нет токена, иду на Login");
        navigation.navigate("Login");
        return;
      }

      setToken(storedToken);
      
      console.log("🔄 ProfileScreen: Загружаю профиль...");
      const data = await getProfile(storedToken);
      console.log("📊 ProfileScreen: Ответ сервера:", data);
      
      if (data.status === "success") {
        console.log("✅ ProfileScreen: Профиль загружен:", data.user.username);
        const userData = {
          ...data.user,
          friends_count: data.user.friends_count || data.user.friend_count || 0,
          is_private: data.user.is_private || 0,
          photos_count: data.user.photos_count || 0
        };
        setUser(userData);
      } else {
        if (data.message && data.message.includes('Неавторизован')) {

          navigation.navigate("Login");
        } else {
          if (typeof window !== 'undefined') {
            window.alert("Ошибка: Не удалось загрузить профиль. Попробуйте снова.");
          }
        }
      }
    } catch (err) {
      if (typeof window !== 'undefined') {
        window.alert("Ошибка: Не удалось загрузить профиль");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const [fontsLoaded] = useFonts({
    Comfortaa: require("../../assets/fonts/Comfortaa-Bold.ttf")
  });

  const handleDirectLogout = async () => {
    try {
      await AsyncStorage.multiRemove(['token', 'userRole', 'username', 'userId']);

      if (onLogoutFromApp) {
        onLogoutFromApp();
      }
      

      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
      
    } catch (error) {
      navigation.navigate('Login');
    }
  };

  const handleLogoutClick = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    setShowLogoutModal(false);
    
    try {

      await AsyncStorage.multiRemove(['token', 'userRole', 'username', 'userId']);

      if (onLogoutFromApp) {
        onLogoutFromApp();
      }
   
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
      
    } catch (error) {
      console.error("💥 Ошибка при выходе:", error);
      navigation.navigate('Login');
    }
  };

  const cancelLogout = () => {
    console.log("❌ Отмена выхода");
    setShowLogoutModal(false);
  };

  const onRefresh = () => {
    console.log("🔄 ProfileScreen: Ручное обновление");
    setRefreshing(true);
    loadProfile(false);
  };

  const handleEditProfile = () => {
    console.log("✏️ Переход к редактированию профиля");
    navigation.navigate("EditProfile", { 
      user: user,
      onProfileUpdated: loadProfile
    });
  };

  const handleFriendsPress = () => {
    console.log("👥 Переход к списку друзей");
    navigation.navigate("FriendsList", { 
      userId: user.id,
      token: token 
    });
  };

  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#c6a3ffff" />
        <Text style={styles.loadingText}>Загрузка профиля...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="sad-outline" size={80} color="#c6a3ffff" />
        <Text style={styles.errorTitle}>Не удалось загрузить профиль</Text>
        <Text style={styles.errorText}>
          Проверьте подключение к интернету и попробуйте снова
        </Text>
        
        <View style={styles.errorButtons}>
          <TouchableOpacity 
            style={[styles.errorButton, styles.refreshButton]}
            onPress={() => loadProfile(true)}
          >
            <Ionicons name="refresh" size={20} color="#fff" />
            <Text style={styles.errorButtonText}>Обновить</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.errorButton, styles.logoutButton]}
            onPress={handleDirectLogout}
          >
            <Ionicons name="log-out" size={20} color="#fff" />
            <Text style={styles.errorButtonText}>Выйти</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={['#c6a3ffff']}
        />
      }
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Image
          source={
            user.avatar && user.avatar !== 'false' && user.avatar !== ''
              ? { uri: `${API_URL}${user.avatar}` }
              : require('../../assets/default-avatar.png')
          }
          style={styles.avatar}
        />
        
        <View style={styles.userInfo}>
          <Text style={styles.username}>{user.username}</Text>

          <View style={styles.privacyBadge}>
            <Ionicons 
              name={user.is_private == 1 ? "lock-closed" : "lock-open"} 
              size={18} 
              color={user.is_private == 1 ? "#ff6b6b" : "#4CAF50"} 
            />
            <Text style={[
              styles.privacyText, 
              { color: user.is_private == 1 ? "#ff6b6b" : "#4CAF50" }
            ]}>
              {user.is_private == 1 ? 'Закрытый профиль' : 'Открытый профиль'}
            </Text>
          </View>
          
          <TouchableOpacity 
            style={styles.friendsButton}
            onPress={handleFriendsPress}
          >
            <Text style={styles.friendsText}>
              Друзей: {user.friends_count || 0}
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#666" />
          </TouchableOpacity>
          
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity 
          style={styles.editButton}
          onPress={handleEditProfile}
        >
          <Ionicons name="create-outline" size={20} color="#fff" />
          <Text style={styles.buttonText}>Редактировать</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.logoutButtonSmall}
          onPress={handleLogoutClick}
        >
          <Ionicons name="log-out-outline" size={20} color="#fff" />
          <Text style={styles.buttonText}>Выйти</Text>
        </TouchableOpacity>
      </View>

      {token && (
        <View style={styles.gallerySection}>
          <UserGallery userId={user.id} token={token} />
        </View>
      )}

      <Modal
        visible={showLogoutModal}
        transparent={true}
        animationType="fade"
        onRequestClose={cancelLogout}
        accessible={true}
        accessibilityLabel="Подтверждение выхода"
        accessibilityHint="Подтвердите или отмените выход из аккаунта"
      >
        <View 
          style={styles.modalOverlay}
          importantForAccessibility="yes"
          accessibilityViewIsModal={true}
        >
          
          <LinearGradient
            colors={["#c6a3ffff", "#ffffff"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.modalContent}
          >

            <Text style={styles.modalTitle}>Выход</Text>
            <Text style={styles.modalText}>Вы уверены, что хотите выйти?</Text>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={cancelLogout}
                accessible={true}
                accessibilityLabel="Отмена выхода"
                accessibilityRole="button"
              >
                <Text style={styles.cancelButtonText}>Отмена</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalButton, styles.logoutButton]}
                onPress={confirmLogout}
                accessible={true}
                accessibilityLabel="Подтвердить выход"
                accessibilityRole="button"
                accessibilityHint="Выйти из аккаунта"
              >
                <Text style={styles.logoutButtonText}>Выйти</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  content: {
    paddingBottom: 30,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#f8f9fa',
  },
  errorTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  errorButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    maxWidth: 400,
  },
  errorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    marginHorizontal: 5,
  },
  refreshButton: {
    backgroundColor: '#c6a3ffff',
  },
  logoutButton: {
    backgroundColor: '#ff6b6b',
  },
  errorButtonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: "#fff",
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#c6a3ffff',
  },
  userInfo: {
    flex: 1,
    marginLeft: 20,
    justifyContent: 'center',
  },
  username: {
    fontSize: 24,
    fontFamily: "Comfortaa",
    color: '#121212ff',
    marginBottom: 5,
  },
  userRole: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  privacyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
    marginBottom: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  privacyText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 5,
  },
  friendsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: '#c6a3ffff',
    borderRadius: 16,
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  friendsText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
  },
  userStats: {
    fontSize: 16,
    color: '#121212ff',
    fontWeight: '400',
    marginBottom: 3,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
    backgroundColor: '#fff',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#c6a3ffff',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 40,
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  logoutButtonSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fd8894ff',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 40,
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
    fontSize: 16,
  },
  gallerySection: {
    marginTop: 10,
    paddingHorizontal: 15,
  },
  sectionTitle: {
    fontSize: 24,
    fontFamily: 'Comfortaa',
    marginBottom: 15,
    color: '#4b4b4bff',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    borderRadius: 15,
    padding: 24,
    width: MODAL_WIDTH,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 28,
    fontFamily: 'Comfortaa',
    marginBottom: 12,
    color: '#121212ff',
    textAlign: 'center',
  },
  modalText: {
    fontSize: 16,
    marginBottom: 24,
    color: '#121212ff',
    textAlign: 'center',
    lineHeight: 22,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#fff',
    borderRadius: 40,
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  cancelButtonText: {
    color: '#121212ff',
    fontWeight: '600',
    fontSize: 16,
  },
  logoutButton: {
    backgroundColor: '#c6a3ffff',
    borderRadius: 40,
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  logoutButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});