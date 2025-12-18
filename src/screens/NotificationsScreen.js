import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  TouchableOpacity, 
  StyleSheet, 
  RefreshControl,
  ActivityIndicator,
  Alert 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { 
  getNotifications, 
  deleteNotification,
  acceptFriendRequest,
  rejectFriendRequest,
  getFriendRequests
} from '../api/user';
import { useFonts } from "expo-font";

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingRequest, setProcessingRequest] = useState(null);
  const [deletingNotification, setDeletingNotification] = useState(null);

  useEffect(() => {
    loadNotifications();
  }, []);
  const [fontsLoaded] = useFonts({
      Comfortaa: require("../../assets/fonts/Comfortaa-Bold.ttf")
    });
  
    if (!fontsLoaded) {
      return null;
    }
  const loadNotifications = async () => {
    try {
      const data = await getNotifications();
      
      if (data.status === 'success') {
        setNotifications(data.notifications || []);
      } else {
        console.log('Ошибка загрузки уведомлений:', data.message);
      }
    } catch (error) {
      console.error('Notifications error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

 
  const handleDeleteNotification = async (id) => {
    try {
      setDeletingNotification(id);
      
      const data = await deleteNotification(id);
      
      if (data.status === 'success') {
        setNotifications(prev => prev.filter(n => n.id !== id));
        console.log('Уведомление удалено:', id);
      } else {
        Alert.alert('Ошибка', data.message || 'Не удалось удалить уведомление');
      }
    } catch (error) {
      console.error('Delete notification error:', error);
      Alert.alert('Ошибка', 'Ошибка при удалении уведомления');
    } finally {
      setDeletingNotification(null);
    }
  };

  const handleFriendRequest = async (notificationId, action) => {
    try {
      setProcessingRequest(notificationId);
      
      const notification = notifications.find(n => n.id === notificationId);
      if (!notification) {
        Alert.alert('Ошибка', 'Уведомление не найдено');
        return;
      }
      
      const friendId = await findFriendIdFromNotification(notification);
      
      if (!friendId) {
        Alert.alert('Ошибка', 'Не удалось определить отправителя заявки');
        return;
      }
      
      console.log(`Обрабатываю заявку ${action} от пользователя ${friendId}`);
      
      let result;
      if (action === 'accept') {
        result = await acceptFriendRequest(friendId);
      } else {
        result = await rejectFriendRequest(friendId);
      }
      
      if (result.status === 'success') {
        await handleDeleteNotification(notificationId);
        
        Alert.alert(
          'Успешно',
          action === 'accept' 
            ? 'Заявка в друзья принята!' 
            : 'Заявка в друзья отклонена',
          [{ text: 'OK' }]
        );
        
      } else {
        Alert.alert('Ошибка', result.message || 'Произошла ошибка');
      }
    } catch (error) {
      console.error('Friend request error:', error);
      Alert.alert('Ошибка', 'Не удалось обработать заявку');
    } finally {
      setProcessingRequest(null);
    }
  };

  const findFriendIdFromNotification = async (notification) => {
    try {
  
      if (notification.friend_id) {
        return notification.friend_id;
      }
      

      if (notification.data) {
        try {
          const data = JSON.parse(notification.data);
          if (data.sender_id || data.friend_id) {
            return data.sender_id || data.friend_id;
          }
        } catch (e) {
          console.log('Не удалось распарсить данные:', e);
        }
      }
      
      const message = notification.message;
      const usernameMatch = message.match(/Пользователь (\w+)/);
      if (usernameMatch) {
        const username = usernameMatch[1];
        console.log('Найден username в сообщении:', username);
        
        const requestsData = await getFriendRequests();
        if (requestsData.status === 'success' && requestsData.requests) {
          const matchingRequest = requestsData.requests.find(request => 
            request.username && request.username.toLowerCase() === username.toLowerCase()
          );
          
          if (matchingRequest) {
            console.log('Найдена заявка по username:', matchingRequest);
            return matchingRequest.user_id;
          }
          
          if (requestsData.requests.length > 0) {
            console.log('Берем последнюю заявку:', requestsData.requests[0]);
            return requestsData.requests[0].user_id;
          }
        }
      }
      
      console.warn('Не удалось найти friend_id для уведомления:', notification);
      return null;
      
    } catch (error) {
      console.error('Error finding friend id:', error);
      return null;
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'friend_request':
        return { name: 'person-add', color: '#4CAF50', label: 'Заявка в друзья' };
      case 'comment':
        return { name: 'chatbubble', color: '#2196F3', label: 'Комментарий' };
      case 'like':
        return { name: 'heart', color: '#FF4081', label: 'Лайк' };
      case 'friend_response':
        return { name: 'person-check', color: '#4CAF50', label: 'Ответ на заявку' };
      default:
        return { name: 'notifications', color: '#9C27B0', label: 'Уведомление' };
    }
  };

  const formatTime = (dateString) => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'давно';
      }
      
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'только что';
      if (diffMins < 60) return `${diffMins} мин назад`;
      if (diffHours < 24) return `${diffHours} ч назад`;
      if (diffDays < 7) return `${diffDays} д назад`;
      
      return date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'short',
      });
    } catch (error) {
      return 'давно';
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadNotifications();
  };

  const renderNotificationItem = ({ item }) => {
    const icon = getNotificationIcon(item.type);
    
    return (
      <TouchableOpacity
        style={[
          styles.notificationItem,
          item.is_read === 0 && styles.unread
        ]}
        onPress={() => {
          if (item.type !== 'friend_request') {
            handleDeleteNotification(item.id);
          }
        }}
        disabled={item.type === 'friend_request'}
      >
        <View style={[styles.iconContainer, { backgroundColor: `${icon.color}15` }]}>
          <Ionicons name={icon.name} size={22} color={icon.color} />
        </View>
        
        <View style={styles.notificationContent}>
          <View style={styles.notificationHeader}>
            <Text style={styles.type}>{icon.label}</Text>
            <Text style={styles.time}>{formatTime(item.created_at)}</Text>
          </View>
          
          <Text style={styles.message}>{item.message}</Text>

          {item.type === 'friend_request' && (
            <View style={styles.friendActions}>
              <TouchableOpacity
                style={[styles.actionButton, styles.acceptButton]}
                onPress={() => handleFriendRequest(item.id, 'accept')}
                disabled={processingRequest === item.id}
              >
                {processingRequest === item.id ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="checkmark" size={16} color="#fff" />
                    <Text style={styles.actionButtonText}>Принять</Text>
                  </>
                )}
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.actionButton, styles.rejectButton]}
                onPress={() => handleFriendRequest(item.id, 'reject')}
                disabled={processingRequest === item.id}
              >
                {processingRequest === item.id ? (
                  <ActivityIndicator size="small" color="#666" />
                ) : (
                  <>
                    <Ionicons name="close" size={16} color="#666" />
                    <Text style={[styles.actionButtonText, styles.rejectText]}>Отклонить</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, styles.deleteButton]}
                onPress={() => handleDeleteNotification(item.id)}
                disabled={deletingNotification === item.id}
              >
                {deletingNotification === item.id ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="trash-outline" size={16} color="#fff" />
                    <Text style={styles.actionButtonText}>Удалить</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {item.type !== 'friend_request' && (
            <View style={styles.hintContainer}>
              <Text style={styles.hintText}>
                Нажмите, чтобы удалить
              </Text>
              <Ionicons name="chevron-forward" size={14} color="#999" />
            </View>
          )}
        </View>
        
        {item.is_read === 0 && (
          <View style={styles.unreadDot} />
        )}
        
        {deletingNotification === item.id && (
          <View style={styles.deletingOverlay}>
            <ActivityIndicator size="small" color="#fff" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  if (loading && notifications.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#c6a3ffff" />
        <Text style={styles.loadingText}>Загрузка уведомлений...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Уведомления</Text>
        <Text style={styles.count}>
          {notifications.length} всего
        </Text>
      </View>
      
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#c6a3ffff']}
            tintColor="#c6a3ffff"
          />
        }
        renderItem={renderNotificationItem}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="notifications-off-outline" size={80} color="#e0e0e0" />
            <Text style={styles.emptyText}>Нет уведомлений</Text>
            <Text style={styles.emptySubtext}>
              Здесь будут появляться заявки в друзья, лайки и комментарии
            </Text>
          </View>
        }
      />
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    fontFamily: 'Comfortaa', 
  },
  count: {
    fontSize: 14,
    color: '#c6a3ffff',
    backgroundColor: '#f3eaff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    fontWeight: '600',
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    marginHorizontal: 15,
    marginVertical: 6,
    backgroundColor: '#fff',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    position: 'relative',
  },
  unread: {
    borderLeftWidth: 4,
    borderLeftColor: '#c6a3ffff',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    marginTop: 2,
  },
  notificationContent: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  type: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    textTransform: 'uppercase',
  },
  time: {
    fontSize: 11,
    color: '#999',
  },
  message: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    marginBottom: 12,
  },
  friendActions: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  acceptButton: {
    backgroundColor: '#4CAF50',
  },
  hintContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  hintText: {
    fontSize: 12,
    color: '#999',
    marginRight: 4,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#c6a3ffff',
    marginLeft: 10,
    marginTop: 4,
  },
  deletingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 20,
    color: '#999',
    marginTop: 20,
    marginBottom: 10,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#aaa',
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
  },
  actionButton: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  paddingHorizontal: 16,
  paddingVertical: 12,
  borderRadius: 40,          
  gap: 6,
  minWidth: 100,
  borderTopWidth: 2,
  borderRightWidth: 4,
  borderBottomWidth: 5,
  borderLeftWidth: 2,
},
acceptButton: {
  backgroundColor: '#c6a3ffff', 
  borderColor: '#121212ff',     
},
rejectButton: {
  backgroundColor: '#f5f5f5',   
  borderColor: '#121212ff',          
},
deleteButton: {
  backgroundColor: '#f65050ff',   
  borderColor: '#121212ff',       
},
actionButtonText: {
  fontSize: 16,
  fontWeight: '600',
  color: '#fff',             
},
rejectText: {
  color: '#666',               
},

});
