import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
  Modal,
  Dimensions
} from 'react-native';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';
import { getUserFriends, removeFriend } from '../api/user';
import { LinearGradient } from 'expo-linear-gradient';

const API_URL = "http://localhost/photo_api";
const { width } = Dimensions.get('window');
const MODAL_WIDTH = Math.min(width * 0.85, 340);

export default function FriendsListScreen({ route, navigation }) {
  const { userId, token } = route.params;
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState(null);
  
  const [fontsLoaded] = useFonts({
    Comfortaa: require("../../assets/fonts/Comfortaa-Bold.ttf")
  });

  useEffect(() => {
    loadFriends();
  }, []);
  
  if (!fontsLoaded) {
    return null;
  }

  const loadFriends = async () => {
    try {
      setLoading(true);
      const data = await getUserFriends(userId);
      
      if (data.status === 'success') {
        const uniqueFriends = removeDuplicates(data.friends || []);
        setFriends(uniqueFriends);
      } else {
        console.log('Ошибка загрузки друзей:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки друзей:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const removeDuplicates = (friendsArray) => {
    const seen = new Set();
    return friendsArray.filter(friend => {
      const duplicate = seen.has(friend.id);
      seen.add(friend.id);
      return !duplicate;
    });
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadFriends();
  };

  const handleFriendPress = (friend) => {
    console.log('Открываем профиль друга:', friend.id);
    navigation.navigate('UserProfile', { 
      userId: friend.id
    });
  };

  const showDeleteConfirmation = (friend) => {
    setSelectedFriend(friend);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedFriend) return;
    
    try {
      const result = await removeFriend(selectedFriend.id);
      if (result.status === "success") {
        setFriends(prev => prev.filter(f => f.id !== selectedFriend.id));
      }
    } catch (error) {
      console.error('Ошибка удаления друга:', error);
    } finally {
      setShowDeleteModal(false);
      setSelectedFriend(null);
    }
  };

  const handleCancelDelete = () => {
    setShowDeleteModal(false);
    setSelectedFriend(null);
  };

  const renderFriendItem = ({ item, index }) => (
    <TouchableOpacity 
      style={styles.friendItem}
      onPress={() => handleFriendPress(item)}
    >
      <Image
        source={
          item.avatar && item.avatar !== 'false' && item.avatar !== ''
            ? { uri: `${API_URL}${item.avatar}` }
            : require('../../assets/default-avatar.png')
        }
        style={styles.friendAvatar}
      />
      <View style={styles.friendInfo}>
        <Text style={styles.friendName}>{item.username}</Text>
        <Text style={styles.friendStatus}>
          {item.status === 'accepted' ? 'Друг' : 'В ожидании'}
        </Text>
        <Text style={styles.friendDate}>
          Друзья с: {formatDate(item.friendship_date)}
        </Text>
      </View>
      <View style={styles.friendActions}>
        <TouchableOpacity
          onPress={(e) => {
            e.stopPropagation();
            showDeleteConfirmation(item);
          }}
          style={styles.removeButton}
        >
          <Ionicons name="trash-outline" size={20} color="#ff3b30" />
        </TouchableOpacity>
        <Ionicons name="chevron-forward" size={20} color="#ccc" />
      </View>
    </TouchableOpacity>
  );

  const formatDate = (dateString) => {
    if (!dateString) return 'давно';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch (e) {
      return 'давно';
    }
  };

  if (loading && friends.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#c6a3ffff" />
        <Text style={styles.loadingText}>Загрузка друзей...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>Друзья</Text>
        <Text style={styles.count}>{friends.length}</Text>
      </View>

      <FlatList
        data={friends}
        keyExtractor={(item, index) => `${item.id}_${index}`} 
        renderItem={renderFriendItem}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#c6a3ffff']}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={80} color="#e0e0e0" />
            <Text style={styles.emptyText}>Нет друзей</Text>
            <Text style={styles.emptySubtext}>
              Добавьте друзей, чтобы видеть их здесь
            </Text>
          </View>
        }
        contentContainerStyle={friends.length === 0 ? { flex: 1 } : { paddingBottom: 20 }}
      />

      {/* Модальное окно подтверждения удаления */}
      <Modal
        visible={showDeleteModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCancelDelete}
      >
        <View style={styles.modalOverlay}>
          <LinearGradient
            colors={["#c6a3ffff", "#ffffff"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.modalContent}
          >
            <Text style={styles.modalTitle}>Удаление друга</Text>
            <Text style={styles.modalText}>
              Вы уверены, что хотите удалить {selectedFriend?.username} из друзей?
            </Text>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={handleCancelDelete}
              >
                <Text style={styles.cancelButtonText}>Отмена</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.modalButton, styles.deleteButton]}
                onPress={handleConfirmDelete}
              >
                <Text style={styles.deleteButtonText}>Удалить</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    padding: 5,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Comfortaa',
    color: '#4b4b4bff',
  },
  count: {
    fontSize: 16,
    color: '#c6a3ffff',
    backgroundColor: '#f3eaff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#666',
  },
  friendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    marginHorizontal: 15,
    marginVertical: 5,
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  friendAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#c6a3ffff',
  },
  friendInfo: {
    flex: 1,
    marginLeft: 15,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 3,
  },
  friendStatus: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  friendDate: {
    fontSize: 11,
    color: '#999',
  },
  friendActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  removeButton: {
    padding: 5,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 20,
    fontFamily: 'Comfortaa',
    color: '#999',
    marginTop: 20,
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#aaa',
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
  },
  // Стили для модального окна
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
  deleteButton: {
    backgroundColor: '#fd8894ff',
    borderRadius: 40,
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  deleteButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});