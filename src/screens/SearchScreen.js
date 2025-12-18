import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  FlatList, 
  TouchableOpacity, 
  Image, 
  StyleSheet, 
  Alert 
} from 'react-native';
import { useFonts } from 'expo-font';
import { searchUsers, sendFriendRequest } from '../api/user';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SearchScreen({ navigation }) { 
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState(null);
  
  const [fontsLoaded] = useFonts({
    Comfortaa: require("../../assets/fonts/Comfortaa-Bold.ttf")
  });

  useEffect(() => {
    const loadToken = async () => {
      const storedToken = await AsyncStorage.getItem("token");
      setToken(storedToken);
    };
    loadToken();
  }, []);
  
  if (!fontsLoaded) {
    return null;
  }

  const handleSearch = async () => {
    if (!query.trim()) return;
    
    setLoading(true);
    try {
      const data = await searchUsers(query);
      if (data.status === 'success') {
        setUsers(data.users);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddFriend = async (userId, index) => {
  try {
    const data = await sendFriendRequest(userId);
    
    if (data.status === 'success') {

      const updatedUsers = [...users];
      updatedUsers[index] = {
        ...updatedUsers[index],
        friend_status: 'pending',
        friend_direction: 'outgoing'
      };
      setUsers(updatedUsers);
      Alert.alert('Успех', data.message);
    } else {

      if (data.message?.includes('уже в друзьях') || 
          data.message?.includes('Заявка уже отправлена')) {

        const updatedUsers = [...users];
        updatedUsers[index] = {
          ...updatedUsers[index],
          friend_status: data.message.includes('уже в друзьях') ? 'accepted' : 'pending'
        };
        setUsers(updatedUsers);
      }
      Alert.alert('Ошибка', data.message || 'Не удалось отправить заявку');
    }
  } catch (error) {
    console.error('Add friend error:', error);
    Alert.alert('Ошибка', 'Произошла ошибка при отправке заявки');
  }
};

  const handleViewProfile = (userId) => {
    console.log("Переход к профилю пользователя с ID:", userId);
    if (token) {
      navigation.navigate('UserProfile', { userId: userId });
    } else {
      Alert.alert("Ошибка", "Требуется авторизация");
    }
  };

  const renderFriendStatus = (item, index) => {
  switch(item.friend_status) {
    case 'accepted':
      return (
        <View style={styles.friendStatusBadge}>
          <Text style={styles.friendStatusText}>
            {item.friend_direction === 'outgoing' ? 'Друг' : 'Друг'}
          </Text>
        </View>
      );
    case 'pending':
      return (
        <View style={styles.pendingBadge}>
          <Text style={styles.pendingText}>
            {item.friend_direction === 'outgoing' 
              ? 'Заявка отправлена' 
              : 'Заявка получена'}
          </Text>
        </View>
      );
    default:

      if (item.is_private) {
        return (
          <TouchableOpacity
            style={[styles.addButton, styles.privateButton]}
            onPress={() => Alert.alert(
              'Приватный профиль',
              'Этот пользователь имеет приватный профиль. После отправки заявки он должен будет её подтвердить.'
            )}
          >
            <Text style={styles.addButtonText}>+ Запросить</Text>
          </TouchableOpacity>
        );
      }
      return (
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => handleAddFriend(item.id, index)}
        >
          <Text style={styles.addButtonText}>+ Добавить</Text>
        </TouchableOpacity>
      );
  }
};

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Поиск друзей</Text>
      <TextInput
        style={styles.searchInput}
        placeholder="Поиск друзей..."
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={handleSearch}
        returnKeyType="search"
        placeholderTextColor="#999"
      />
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <Text>Поиск...</Text>
        </View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item, index }) => (
            <View style={styles.userItem}>
              <TouchableOpacity
                onPress={() => handleViewProfile(item.id)}
                style={styles.avatarContainer}
              >
                <Image
                  source={item.avatar ? { uri: `http://localhost/photo_api/${item.avatar}` } : require('../../assets/default-avatar.png')}
                  style={styles.avatar}
                />
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.userInfo}
                onPress={() => handleViewProfile(item.id)}
              >
                <Text style={styles.username}>{item.username}</Text>
                {item.friend_status === 'accepted' && (
                  <Text style={styles.statusSubtext}>Уже в друзьях</Text>
                )}
              </TouchableOpacity>
              
              {renderFriendStatus(item, index)}
            </View>
          )}
          ListEmptyComponent={
            !loading && query ? (
              <View style={styles.emptyContainer}>
                <Text>Пользователи не найдены</Text>
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 32,
    marginBottom: 20,
    textAlign: 'center',
    fontFamily: 'Comfortaa',
    color: '#4b4b4bff',
  },
  searchInput: {
    height: 45,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 15,
    paddingHorizontal: 20,
    marginBottom: 20,
    fontSize: 18,
    color: '#4b4b4bff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 50,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  avatarContainer: {
    marginRight: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  userInfo: {
    flex: 1,
  },
  username: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  statusSubtext: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  addButton: {
    backgroundColor: '#c6a3ffff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 40,
    minWidth: 100,
    alignItems: 'center',
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  friendStatusBadge: {
    backgroundColor: '#a8d5baff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 40,
    minWidth: 100,
    alignItems: 'center',
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  friendStatusText: {
    color: '#4b4b4bff',
    fontWeight: '600',
    fontSize: 14,
  },
  pendingBadge: {
    backgroundColor: '#ffd89bff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 40,
    minWidth: 100,
    alignItems: 'center',
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  pendingText: {
    color: '#4b4b4bff',
    fontWeight: '600',
    fontSize: 12,
    textAlign: 'center',
  },
  privateButton: {
    backgroundColor: '#d4a5f5ff',
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
});