import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Modal,
  Dimensions,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from "expo-linear-gradient";
import { updateProfile, uploadAvatar } from '../api/user';

const API_URL = "http://localhost/photo_api/";
const { width } = Dimensions.get('window');
const MODAL_WIDTH = Math.min(width * 0.85, 340);

export default function EditProfileScreen({ route, navigation }) {
  const { user } = route.params;

  const [username, setUsername] = useState(user.username || '');
  const [isPrivate, setIsPrivate] = useState(
    user.is_private === 1 || user.is_private === true || user.is_private === '1'
  );
  const [avatar, setAvatar] = useState(user.avatar);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);

  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Разрешение не предоставлено', 'Для загрузки аватара нужен доступ к галерее');
        }
      }
    })();
  }, []);

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        await uploadAvatarImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Ошибка выбора изображения:', error);
      Alert.alert('Ошибка', 'Не удалось выбрать изображение');
    }
  };

  const uploadAvatarImage = async (uri) => {
    try {
      setUploading(true);
      
      const response = await fetch(uri);
      const blob = await response.blob();
      
      let fileExtension = 'jpg';
      const uriParts = uri.split('.');
      if (uriParts.length > 1) {
        fileExtension = uriParts.pop().toLowerCase();
      }
      if (fileExtension === 'jpeg') fileExtension = 'jpg';
      
      const formData = new FormData();
      const fileName = `avatar_${Date.now()}.${fileExtension}`;
      const file = new File([blob], fileName, { type: blob.type });
      
      formData.append('avatar', file);
      
      const result = await uploadAvatar(formData);
      
      if (result.status === 'success') {
        setAvatar(result.avatar_url);
        Alert.alert('Успех', 'Аватар успешно обновлен');
      } else {
        Alert.alert('Ошибка', result.message || 'Не удалось загрузить аватар');
      }
    } catch (error) {
      console.error('Ошибка загрузки аватара:', error);
      Alert.alert('Ошибка', error.message || 'Произошла ошибка при загрузке аватара');
    } finally {
      setUploading(false);
    }
  };

  const removeAvatar = async () => {
    try {
      setUploading(true);
      const token = await AsyncStorage.getItem('userToken');
      
      const formData = new FormData();
      formData.append('remove_avatar', 'true');
      
      const response = await fetch(`${API_URL}user/upload_avatar.php`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });
      
      const result = await response.json();
      
      if (result.status === 'success') {
        setAvatar(null);
        Alert.alert('Успех', 'Аватар удален');
      } else {
        Alert.alert('Ошибка', result.message || 'Не удалось удалить аватар');
      }
    } catch (error) {
      console.error('Ошибка удаления аватара:', error);
      Alert.alert('Ошибка', error.message || 'Произошла ошибка при удалении аватара');
    } finally {
      setUploading(false);
    }
  };

  const handleTogglePrivacy = () => {
    setShowPrivacyModal(true);
  };

  const handlePrivacyConfirm = () => {
    setIsPrivate(prev => !prev);
    setShowPrivacyModal(false);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const result = await updateProfile({
        username: username.trim(),
        is_private: isPrivate ? 1 : 0
      });

      if (result.status === 'success') {
        setShowSaveSuccess(true);
        setTimeout(() => {
          setShowSaveSuccess(false);
          navigation.goBack();
        }, 1500);
      } else {
        Alert.alert('Ошибка', result.message || 'Не удалось сохранить изменения');
      }
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      Alert.alert('Ошибка', 'Не удалось сохранить изменения');
    } finally {
      setSaving(false);
    }
  };

  const getAvatarSource = () => {
    if (avatar && avatar !== 'false' && avatar !== null) {
      if (avatar.startsWith('http')) {
        return { uri: avatar };
      }
      return { uri: `${API_URL}${avatar.replace(/^\//, '')}` };
    }
    return require('../../assets/default-avatar.png');
  };

  return (
    <>
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Редактирование профиля</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Аватар</Text>
          
          <View style={styles.avatarContainer}>
            <Image
              source={getAvatarSource()}
              style={styles.avatar}
            />
            
            <View style={styles.avatarButtons}>
              <TouchableOpacity 
                style={[styles.avatarButton, styles.changeButton]} 
                onPress={pickImage}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="camera" size={18} color="#fff" />
                    <Text style={styles.avatarButtonText}>Изменить</Text>
                  </>
                )}
              </TouchableOpacity>
              
              {avatar && avatar !== 'false' && avatar !== null && (
                <TouchableOpacity 
                  style={[styles.avatarButton, styles.removeButton]} 
                  onPress={removeAvatar}
                  disabled={uploading}
                >
                  <Ionicons name="trash-outline" size={18} color="#fff" />
                  <Text style={styles.avatarButtonText}>Удалить</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
          
          {uploading && (
            <Text style={styles.uploadingText}>Загрузка аватара...</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Информация</Text>
          <TextInput
            style={styles.input}
            value={username}
            onChangeText={setUsername}
            placeholder="Имя пользователя"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Приватность профиля</Text>

          <View style={styles.privacyStatus}>
            <Ionicons
              name={isPrivate ? "lock-closed" : "lock-open"}
              size={28}
              color={isPrivate ? "#ff6b6b" : "#4CAF50"}
            />
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.privacyLabel}>
                {isPrivate ? 'Закрытый профиль' : 'Открытый профиль'}
              </Text>
              <Text style={styles.privacyDesc}>
                {isPrivate
                  ? 'Только друзья видят ваши фотографии'
                  : 'Все пользователи видят ваши фотографии'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.mainButton,
              { backgroundColor: isPrivate ? '#4CAF50' : '#ff6b6b' }
            ]}
            onPress={handleTogglePrivacy}
          >
            <Ionicons
              name={isPrivate ? "lock-open-outline" : "lock-closed-outline"}
              size={20}
              color="#fff"
            />
            <Text style={styles.buttonText}>
              {isPrivate ? 'Открыть профиль' : 'Закрыть профиль'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
            <Text style={styles.cancelText}>Отмена</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.mainButton, saving && styles.disabledButton]} 
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={20} color="#fff" />
                <Text style={styles.buttonText}>Сохранить</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal visible={showSaveSuccess} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <LinearGradient
            colors={["#c6a3ffff", "#ffffff"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.modalContent}
          >
            <Ionicons name="checkmark-circle" size={60} color="#c6a3ffff" />
            <Text style={styles.modalTitle}>Успех!</Text>
            <Text style={styles.modalText}>Профиль успешно обновлен</Text>
            <TouchableOpacity
              style={[styles.modalButton, styles.successButton]}
              onPress={() => {
                setShowSaveSuccess(false);
                navigation.goBack();
              }}
            >
              <Text style={styles.modalButtonText}>OK</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      </Modal>

      <Modal visible={showPrivacyModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <LinearGradient
            colors={["#c6a3ffff", "#ffffff"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.modalContent}
          >
            <Text style={styles.modalTitle}>
              {isPrivate ? 'Открыть профиль?' : 'Закрыть профиль?'}
            </Text>

            <Text style={styles.modalText}>
              {isPrivate
                ? 'Все пользователи смогут видеть ваши фото'
                : 'Только друзья смогут видеть ваши фото'}
            </Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelModalButton]}
                onPress={() => setShowPrivacyModal(false)}
              >
                <Text style={styles.cancelButtonText}>Отмена</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handlePrivacyConfirm}
              >
                <Text style={styles.modalButtonText}>Подтвердить</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  header: { paddingTop: 60, paddingBottom: 20 },
  title: {
    fontSize: 24,
    fontFamily: 'Comfortaa',
    textAlign: 'center',
    color: '#121212ff'
  },
  section: {
    padding: 20 
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Comfortaa',
    color: '#4b4b4bff',
    marginBottom: 15
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 10
  },
  avatar: {
    width: 140,
    height: 140,
    borderRadius: 70,
    marginBottom: 15,
    backgroundColor: '#e0e0e0'
  },
  avatarButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    width: '100%'
  },
  avatarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
    gap: 5
  },
  changeButton: {
    backgroundColor: '#c6a3ffff'
  },
  removeButton: {
    backgroundColor: '#ff6b6b'
  },
  avatarButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600'
  },
  uploadingText: {
    textAlign: 'center',
    color: '#666',
    marginTop: 5,
    fontSize: 14
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 14,
    fontSize: 16
  },
  privacyStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15
  },
  privacyLabel: { fontSize: 16, fontWeight: '600' },
  privacyDesc: { fontSize: 13, color: '#666' },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20
  },
  mainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#c6a3ffff',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 40,
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
    gap: 8
  },
  disabledButton: {
    opacity: 0.7
  },
  cancelButton: {
    backgroundColor: '#fff',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 40,
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  cancelText: { color: '#121212ff', fontSize: 16, fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: MODAL_WIDTH,
    borderRadius: 15,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    alignItems: 'center',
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
    width: '100%',
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 40,
    marginHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  cancelModalButton: {
    backgroundColor: '#fff',
  },
  confirmButton: {
    backgroundColor: '#c6a3ffff',
  },
  successButton: {
    backgroundColor: '#c6a3ffff',
    width: '100%',
    marginHorizontal: 0,
  },
  cancelButtonText: {
    color: '#121212ff',
    fontWeight: '600',
    fontSize: 16,
  },
  modalButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});