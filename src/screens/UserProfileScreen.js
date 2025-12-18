import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Alert,
  Dimensions,
} from "react-native";
import { useFonts } from "expo-font";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getUserProfile, checkFriendship, sendFriendRequest, reportUser } from "../api/user";
import UserGallery from "./UserGallery";

const { width, height } = Dimensions.get("window");
const MODAL_WIDTH = Math.min(width * 0.85, 340);
const MODAL_MAX_HEIGHT = Math.min(height * 0.8, 500);

export default function UserProfileScreen({ route, navigation }) {
  const { userId } = route.params;
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);
  const [isFriend, setIsFriend] = useState(false);
  const [hasAccess, setHasAccess] = useState(true);
  const [showOptions, setShowOptions] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);

  const [fontsLoaded] = useFonts({
    Comfortaa: require("../../assets/fonts/Comfortaa-Bold.ttf"),
  });

  useEffect(() => {
    const loadToken = async () => {
      try {
        const storedToken = await AsyncStorage.getItem("token");
        setToken(storedToken);
        if (storedToken) loadUserProfile(storedToken);
        else {
          Alert.alert("Ошибка", "Требуется авторизация");
          navigation.goBack();
        }
      } catch (err) {
        console.error(err);
        setLoading(false);
      }
    };
    loadToken();
  }, [userId]);

  const loadUserProfile = async (token) => {
    try {
      setLoading(true);
      const profileData = await getUserProfile(userId, token);
      if (profileData.status === "success") {
        setUser(profileData.user);
        const friendData = await checkFriendship(profileData.user.id, userId, token);
        if (friendData.status === "success") {
          setIsFriend(friendData.is_friend);
          setHasAccess(profileData.user.is_private ? friendData.is_friend : true);
        } else setHasAccess(!profileData.user.is_private);
      } else {
        Alert.alert("Ошибка", "Не удалось загрузить профиль");
        navigation.goBack();
      }
    } catch (err) {
      console.error(err);
      Alert.alert("Ошибка", "Произошла ошибка при загрузке профиля");
    } finally {
      setLoading(false);
    }
  };

  const handleAddFriend = async () => {
    try {
      const result = await sendFriendRequest(userId);
      if (result.status === "success") Alert.alert("Успех", "Заявка в друзья отправлена");
      else Alert.alert("Ошибка", result.message);
    } catch (err) {
      console.error(err);
      Alert.alert("Ошибка", "Не удалось отправить заявку");
    }
  };

  const handleReportUser = () => {
    setShowOptions(false);
    setReportModalVisible(true);
  };

  const handleReportSubmit = async (reason) => {
    if (!token) return;
    try {
      const result = await reportUser(userId, reason, token);
      if (result.status === "success") Alert.alert("Спасибо", "Жалоба отправлена модераторам");
      else Alert.alert("Ошибка", result.message || "Не удалось отправить жалобу");
    } catch (err) {
      console.error(err);
      Alert.alert("Ошибка", "Не удалось отправить жалобу");
    } finally {
      setReportModalVisible(false);
    }
  };

  const handleFriendsPress = () => {
  navigation.navigate("FriendsList", { 
    userId: user.id,
    isMyProfile: false,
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
        <Text>Пользователь не найден</Text>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.errorButtonText}>Назад</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Профиль</Text>
        <TouchableOpacity onPress={() => setShowOptions(!showOptions)} style={styles.menuButton}>
          <Ionicons name="ellipsis-vertical" size={24} color="#333" />
        </TouchableOpacity>
      </View>
      {showOptions && (
        <View style={styles.optionsMenu}>
          <TouchableOpacity style={styles.optionItem} onPress={handleReportUser}>
            <MaterialIcons name="report" size={20} color="#ff3b30" />
            <Text style={[styles.optionText, { color: "#ff3b30" }]}>Пожаловаться на пользователя</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView style={styles.scrollContent}>
        <View style={styles.profileSection}>
          <Image
            source={
              user.avatar && user.avatar !== "false" && user.avatar !== ""
                ? { uri: `http://localhost/photo_api${user.avatar}` }
                : require("../../assets/default-avatar.png")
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
              <Text
                style={[
                  styles.privacyText,
                  { color: user.is_private == 1 ? "#ff6b6b" : "#4CAF50" },
                ]}
              >
                {user.is_private == 1 ? "Закрытый профиль" : "Открытый профиль"}
              </Text>
            </View>

            <TouchableOpacity style={styles.friendsButton} onPress={handleFriendsPress}>
              <Text style={styles.friendsText}>Друзей: {user.friends_count || 0}</Text>
              <Ionicons name="chevron-forward" size={16} color="#666" />
            </TouchableOpacity>

            {!isFriend && !hasAccess && user.is_private == 1 && (
              <TouchableOpacity style={styles.addFriendButton} onPress={handleAddFriend}>
                <Ionicons name="person-add" size={20} color="#fff" />
                <Text style={styles.addFriendText}>Добавить в друзья</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {hasAccess && token && (
          <View style={styles.gallerySection}>
            <UserGallery userId={user.id} token={token} />
          </View>
        )}
      </ScrollView>

      <Modal visible={reportModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.reportModalContainer}>
            <Text style={styles.reportModalTitle}>Пожаловаться на {user.username}</Text>
            <View style={styles.reportOptions}>
              <TouchableOpacity style={styles.reportOption} onPress={() => handleReportSubmit("Спам")}>
                <MaterialIcons name="block" size={18} color="#666" />
                <Text style={styles.reportOptionText}>Спам</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.reportOption} onPress={() => handleReportSubmit("Мошенничество")}>
                <MaterialIcons name="warning" size={18} color="#666" />
                <Text style={styles.reportOptionText}>Мошенничество</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.reportOption} onPress={() => handleReportSubmit("Оскорбления")}>
                <MaterialIcons name="no-adult-content" size={18} color="#666" />
                <Text style={styles.reportOptionText}>Оскорбления или угрозы</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={[styles.cancelButton, { marginTop: 10 }]} onPress={() => setReportModalVisible(false)}>
              <Text style={styles.cancelButtonText}>Отмена</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa" },
  scrollContent: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 15, fontSize: 16, color: "#666" },
  errorContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  errorButtonText: { color: "#c6a3ffff", fontSize: 16, fontWeight: "600" },


  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 50,
    paddingBottom: 10,
    paddingHorizontal: 15,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    zIndex: 10,
  },
  backButton: { padding: 5 },
  menuButton: { padding: 5 },
  headerTitle: { fontSize: 24, fontFamily: "Comfortaa", color: "#4b4b4bff" },
  optionsMenu: { backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: "#eee" },
  optionItem: { flexDirection: "row", alignItems: "center", paddingHorizontal: 15, paddingVertical: 12 },
  optionText: { fontSize: 14, marginLeft: 10, fontWeight: "500" },

  profileSection: { flexDirection: "row", padding: 20, backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#eee" },
  avatar: { width: 100, height: 100, borderRadius: 50, borderWidth: 3, borderColor: "#c6a3ffff" },
  userInfo: { flex: 1, marginLeft: 20, justifyContent: "center" },
  username: { fontSize: 24, fontFamily: "Comfortaa", color: "#121212ff", marginBottom: 5 },

  privacyBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
    marginBottom: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "#f8f9fa",
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  privacyText: { fontSize: 12, fontWeight: "600", marginLeft: 5 },

  friendsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    marginBottom: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: "#c6a3ffff",
    borderRadius: 16,
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  friendsText: { fontSize: 16, color: "#fff", fontWeight: "500" },

  addFriendButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#c6a3ffff",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 40,
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
    marginTop: 10,
  },
  addFriendText: { color: "#fff", fontWeight: "600", marginLeft: 8, fontSize: 14 },

  gallerySection: { marginTop: 10, paddingHorizontal: 15 },

  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center" },
  reportModalContainer: { width: MODAL_WIDTH, backgroundColor: "#fff", borderRadius: 16, padding: 20 },
  reportModalTitle: { fontSize: 18, fontFamily: "Comfortaa", marginBottom: 12, color: "#121212ff" },
  reportOptions: { paddingVertical: 5 },
  reportOption: { flexDirection: "row", alignItems: "center", paddingVertical: 10 },
  reportOptionText: { marginLeft: 8, fontSize: 14, color: "#333" },
  cancelButton: { backgroundColor: "#f0f0f0", borderRadius: 40, paddingVertical: 10, alignItems: "center" },
  cancelButtonText: { color: "#121212ff", fontWeight: "600", fontSize: 16 },
});
