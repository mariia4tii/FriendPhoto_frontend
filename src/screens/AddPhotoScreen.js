import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  Image, 
  StyleSheet, 
  ScrollView,
  ActivityIndicator,
  Modal
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { uploadPhoto } from '../api/user';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';

export default function AddPhotoScreen() {
  const [photo, setPhoto] = useState(null);
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);

  const [successModal, setSuccessModal] = useState(false);
  const [errorModal, setErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [fontsLoaded] = useFonts({
    Comfortaa: require('../../assets/fonts/Comfortaa-Bold.ttf'),
  });

  if (!fontsLoaded) {
    return null;
  }

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') return;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        setPhoto(result.assets[0]);
      }
    } catch (error) {
      setErrorMessage('Не удалось выбрать фото');
      setErrorModal(true);
    }
  };

  const handleUpload = async () => {
    if (!photo) return;

    setUploading(true);

    try {
      const response = await fetch(photo.uri);
      const blob = await response.blob();

      let fileExtension = 'jpg';
      const uriParts = photo.uri.split('.');
      if (uriParts.length > 1) {
        fileExtension = uriParts.pop().toLowerCase();
      }
      if (fileExtension === 'jpeg') fileExtension = 'jpg';

      const formData = new FormData();
      const fileName = `photo_${Date.now()}.${fileExtension}`;
      const file = new File([blob], fileName, { type: blob.type });

      formData.append('photo', file);

      if (description.trim()) {
        formData.append('description', description.trim());
      }

      const result = await uploadPhoto(formData);

      if (result.status === 'success') {
        setSuccessModal(true);
      } else {
        setErrorMessage(result.message || 'Не удалось загрузить фото');
        setErrorModal(true);
      }
    } catch (error) {
      setErrorMessage(error.message || 'Не удалось загрузить фото');
      setErrorModal(true);
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.title}>Добавить новое фото</Text>

        <TouchableOpacity style={styles.photoPicker} onPress={pickImage}>
          {photo ? (
            <Image source={{ uri: photo.uri }} style={styles.preview} />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.placeholderIcon}>📷</Text>
              <Text style={styles.placeholderText}>Нажмите чтобы выбрать фото</Text>
              <Text style={styles.placeholderSubtext}>Рекомендуется квадратное фото</Text>
            </View>
          )}
        </TouchableOpacity>

        <Text style={styles.label}>Описание (необязательно)</Text>
        <TextInput
          style={styles.input}
          placeholder="Расскажите о вашем фото..."
          value={description}
          onChangeText={setDescription}
          multiline
          maxLength={500}
        />

        <TouchableOpacity
          style={[styles.button, (!photo || uploading) && styles.buttonDisabled]}
          onPress={handleUpload}
          disabled={!photo || uploading}
        >
          {uploading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Опубликовать фото</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* МОДАЛКА УСПЕХА */}
      <Modal visible={successModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <LinearGradient colors={['#c6a3ffff', '#ffffff']} style={styles.modal}>
            <Text style={styles.modalTitle}>Успех!</Text>
            <Text style={styles.modalText}>Фото загружено успешно</Text>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => {
                setSuccessModal(false);
                setPhoto(null);
                setDescription('');
              }}
            >
              <Text style={styles.modalButtonText}>OK</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      </Modal>

      {/* МОДАЛКА ОШИБКИ */}
      <Modal visible={errorModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalError}>
            <Text style={styles.modalTitle}>Ошибка</Text>
            <Text style={styles.modalText}>{errorMessage}</Text>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={() => setErrorModal(false)}
            >
              <Text style={styles.modalButtonText}>Закрыть</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  content: { padding: 20, paddingBottom: 40 },

  title: {
    fontSize: 24,
    fontFamily: 'Comfortaa',
    textAlign: 'center',
    marginBottom: 25,
    color: '#4b4b4bff',
  },

  photoPicker: {
    height: 300,
    borderRadius: 20,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#c6a3ffff',
    overflow: 'hidden',
  },

  preview: { width: '100%', height: '100%' },

  placeholder: { alignItems: 'center' },
  placeholderIcon: { fontSize: 60 },
  placeholderText: { fontSize: 18 },
  placeholderSubtext: { fontSize: 14, color: '#666' },

  label: { fontSize: 16, marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 15,
    padding: 15,
    minHeight: 120,
    marginBottom: 25,
    backgroundColor: '#fff',
  },

  button: {
    backgroundColor: '#c6a3ffff',
    paddingVertical: 16,
    borderRadius: 40,
    alignItems: 'center',
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: '600' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
  width: '85%',        // вместо 80%
  maxWidth: 340,       // 🔥 важно, чтобы не расползалась
  paddingVertical: 24,
  paddingHorizontal: 20,
  borderRadius: 20,
  alignItems: 'center',
},
  modalError: {
    width: '80%',
    padding: 25,
    borderRadius: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 22,
    fontFamily: 'Comfortaa',
    marginBottom: 10,
    color: '#4b4b4bff',
  },
  modalText: { fontSize: 16, textAlign: 'center', marginBottom: 20 },
  modalButton: {
  backgroundColor: '#fff',      
  paddingVertical: 12,
  paddingHorizontal: 32,
  borderRadius: 30,

  borderColor: '#121212ff',     
  borderTopWidth: 2,
  borderRightWidth: 4,
  borderBottomWidth: 5,
  borderLeftWidth: 2,
},

modalButtonText: {
  color: '#121212ff',          
  fontSize: 16,
  fontWeight: '600',
},
});
