import React, { useEffect, useState } from "react";
import { 
  View, 
  Image, 
  FlatList, 
  Pressable, 
  ActivityIndicator, 
  Modal, 
  StyleSheet, 
  Text,
  Dimensions,
  TextInput,
  TouchableOpacity,
  ScrollView
} from "react-native";
import { useFonts } from "expo-font";
import { Ionicons, MaterialIcons, FontAwesome, Feather } from "@expo/vector-icons";
import { getUserPhotos, getPhotoComments, addComment, reportComment, reportPhoto, deletePhoto, deleteCommentUser } from "../api/user";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from "expo-linear-gradient";

const API_URL = "http://localhost/photo_api";
const { width, height } = Dimensions.get('window');

const PHONE_WIDTH = 390;
const PHONE_HEIGHT = 844;
const MODAL_WIDTH = Math.min(width * 0.85, PHONE_WIDTH * 0.9, 340);
const MODAL_HEIGHT = Math.min(height * 0.75, PHONE_HEIGHT * 0.8, 600);
const PHOTO_SIZE = (MODAL_WIDTH - 40) / 3;

export default function UserGallery({ userId, token, isOwnProfile = true, onReportPhoto, onReportComment }) {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [commentsVisible, setCommentsVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [selectedCommentForReport, setSelectedCommentForReport] = useState(null);
  const [reportingPhoto, setReportingPhoto] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [showPhotoOptions, setShowPhotoOptions] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [appModalVisible, setAppModalVisible] = useState(false);
  const [appModalData, setAppModalData] = useState({
    title: "",
    message: "",
  });


  const [commentsCount, setCommentsCount] = useState({});
  const [isOwnProfileState, setIsOwnProfileState] = useState(false);

  useEffect(() => {
    const loadCurrentUserId = async () => {
      const id = await AsyncStorage.getItem("userId");
      const parsedId = id ? parseInt(id) : null;
      setCurrentUserId(parsedId);
      setIsOwnProfileState(parsedId === userId);
    };
    loadCurrentUserId();
  }, [userId]);
  const [fontsLoaded] = useFonts({
    Comfortaa: require("../../assets/fonts/Comfortaa-Bold.ttf")
  });

  useEffect(() => {
    const loadCurrentUserId = async () => {
      const id = await AsyncStorage.getItem("userId");
      setCurrentUserId(id ? parseInt(id) : null);
    };
    loadCurrentUserId();
  }, []);

  useEffect(() => {
    loadPhotos();
  }, [token, userId]);

  const loadPhotos = async () => {
    try {
      if (!token || !userId) {
        setLoading(false);
        return;
      }
      
      const data = await getUserPhotos(userId, token);
      
      if (data.status === "success") {
        console.log("Photos from API:", data.photos);

        const photosWithComments = data.photos.map(photo => ({
          ...photo,

          comments_count: photo.comments_count || 0
        }));
        setPhotos(photosWithComments);
        
        const initialCounts = {};
        photosWithComments.forEach(photo => {
          initialCounts[photo.id] = photo.comments_count || 0;
        });
        setCommentsCount(initialCounts);
      }
    } catch (err) {
      console.error("Error loading photos:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadComments = async (photoId) => {
    try {
      setCommentsLoading(true);
      const data = await getPhotoComments(photoId, token);
      
      if (data.status === "success") {
        setComments(data.comments || []);

        const count = data.comments?.length || 0;
        setCommentsCount(prev => ({
          ...prev,
          [photoId]: count
        }));

        setPhotos(prevPhotos => 
          prevPhotos.map(photo => 
            photo.id === photoId 
              ? { ...photo, comments_count: count }
              : photo
          )
        );

        if (selectedPhoto && selectedPhoto.id === photoId) {
          setSelectedPhoto(prev => ({
            ...prev,
            comments_count: count
          }));
        }
      } else {

        setComments([
          { id: 1, user_id: 1, username: "user1", text: "Отличное фото!", created_at: "2024-01-15 14:30" },
          { id: 2, user_id: 2, username: "user2", text: "Где это снято?", created_at: "2024-01-15 15:45" },
        ]);
        

        const demoCount = 2;
        setCommentsCount(prev => ({
          ...prev,
          [photoId]: demoCount
        }));
      }
    } catch (err) {
      console.error("Error loading comments:", err);
      setComments([]);
    } finally {
      setCommentsLoading(false);
    }
  };

  const openPhoto = (photo) => {
    setSelectedPhoto({
      ...photo,
      comments_count: commentsCount[photo.id] || 0
    });
    setModalVisible(true);
  };

  const closePhoto = () => {
    setModalVisible(false);
    setSelectedPhoto(null);
    setCommentsVisible(false);
    setComments([]);
    setShowPhotoOptions(false);
  };

  const openComments = async (photo) => {
    const photoWithCount = {
      ...photo,
      comments_count: commentsCount[photo.id] || 0
    };
    setSelectedPhoto(photoWithCount);
    await loadComments(photo.id);
    setCommentsVisible(true);
    setModalVisible(false);
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !selectedPhoto) return;
    
    try {
      setSendingComment(true);
      
      const result = await addComment(selectedPhoto.id, newComment.trim(), token);
      
      if (result.status === "success") {
        const newCommentObj = {
          id: result.comment_id || Date.now(),
          user_id: userId,
          username: "Вы",
          text: newComment.trim(),
          created_at: new Date().toISOString(),
        };
        
        setComments([...comments, newCommentObj]);
        setNewComment("");
        
      
        const newCount = (commentsCount[selectedPhoto.id] || 0) + 1;

        setCommentsCount(prev => ({
          ...prev,
          [selectedPhoto.id]: newCount
        }));
       
        setPhotos(prevPhotos => 
          prevPhotos.map(photo => 
            photo.id === selectedPhoto.id 
              ? { ...photo, comments_count: newCount }
              : photo
          )
        );
 
        setSelectedPhoto(prev => ({
          ...prev,
          comments_count: newCount
        }));
        
        showMessage("Успех", "Комментарий добавлен");
      } else {
        showMessage("Ошибка", result.message || "Не удалось добавить комментарий");
      }
      
    } catch (err) {
      console.error("Error adding comment:", err);
      showMessage("Ошибка", "Не удалось добавить комментарий");
    } finally {
      setSendingComment(false);
    }
  };

 const showMessage = (title, message) => {
  setAppModalData({ title, message });
  setAppModalVisible(true);
};


  const handleReportClick = (comment) => {
    setSelectedCommentForReport(comment);
    setReportingPhoto(false);
    setReportModalVisible(true);
  };

  const handleReportPhotoClick = () => {
    setSelectedCommentForReport(null);
    setReportingPhoto(true);
    setReportModalVisible(true);
    setShowPhotoOptions(false);
  };

  const handleReportSubmit = async (reason) => {
    try {
      let result;
      
      if (reportingPhoto && selectedPhoto) {

        result = await reportPhoto(selectedPhoto.id, reason, token);
        
        if (result.status === "success") {
          showMessage("Спасибо", "Жалоба на фото отправлена модераторам");
        } else {
          showMessage("Ошибка", result.message || "Не удалось отправить жалобу");
        }
      } else if (selectedCommentForReport) {

        result = await reportComment(
          selectedCommentForReport.id, 
          reason, 
          token
        );
        
        if (result.status === "success") {
          showMessage("Спасибо", "Жалоба на комментарий отправлена модераторам");
        } else {
          showMessage("Ошибка", result.message || "Не удалось отправить жалобу");
        }
      }
      
    } catch (err) {
      console.error("Error reporting:", err);
      showMessage("Ошибка", "Не удалось отправить жалобу");
    } finally {
      setReportModalVisible(false);
      setSelectedCommentForReport(null);
      setReportingPhoto(false);
    }
  };

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (e) {
      return dateString;
    }
  };

 
  const getCommentCountForPhoto = (photoId) => {
    return commentsCount[photoId] || 0;
  };


  const handleDeletePhoto = async () => {
  if (!selectedPhoto || !isOwnProfile) return;

  try {
    const result = await deletePhoto(selectedPhoto.id);
    if (result.status === "success") {
      setPhotos(prev => prev.filter(photo => photo.id !== selectedPhoto.id));
      closePhoto();
      showMessage("Успех", "Фото удалено");
    } else {
      showMessage("Ошибка", result.message || "Не удалось удалить фото");
    }
  } catch (err) {
    console.error("Error deleting photo:", err);
    showMessage("Ошибка", "Не удалось удалить фото");
  }
};


  const handleDeleteComment = async (comment) => {
  try {
    const result = await deleteCommentUser(comment.id);
    if (result.status === "success") {
      setComments(prev => prev.filter(c => c.id !== comment.id));

      const newCount = Math.max(
        0,
        (commentsCount[selectedPhoto.id] || 0) - 1
      );

      setCommentsCount(prev => ({
        ...prev,
        [selectedPhoto.id]: newCount
      }));

      showMessage("Успех", "Комментарий удален");
    } else {
      showMessage("Ошибка", result.message || "Не удалось удалить комментарий");
    }
  } catch (err) {
    console.error("Error deleting comment:", err);
    showMessage("Ошибка", "Не удалось удалить комментарий");
  }
};


  if (!fontsLoaded || loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color="#c6a3ffff" />
        <Text style={styles.loadingText}>Загрузка фотографий...</Text>
      </View>
    );
  }

  if (photos.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="images-outline" size={50} color="#ccc" />
        <Text style={styles.emptyText}>Нет фотографий</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Фотографии ({photos.length})</Text>
      
      <FlatList
        data={photos}
        numColumns={3}
        keyExtractor={(item) => item.id.toString()}
        scrollEnabled={false}
        contentContainerStyle={styles.galleryContainer}
        renderItem={({ item }) => {
          const photoUrl = `${API_URL}/uploads/photos/${item.filename}`;
          const commentCount = getCommentCountForPhoto(item.id);
          
          return (
            <Pressable 
              onPress={() => openPhoto(item)} 
              style={styles.photoItem}
            >
              <Image
                source={{ uri: photoUrl }}
                style={styles.photo}
                onError={(e) => console.log(`Error loading ${item.filename}`)}
              />
              
              {commentCount > 0 && (
                <View style={styles.commentBadge}>
                  <Ionicons name="chatbubble-outline" size={10} color="#fff" />
                  <Text style={styles.commentCount}>{commentCount}</Text>
                </View>
              )}
            </Pressable>
          );
        }}
      />

      <Modal 
  visible={modalVisible} 
  transparent 
  animationType="fade"
  onRequestClose={closePhoto}
>
  <View style={styles.modalOverlay}>
    <View style={styles.modalContainer}>
      {selectedPhoto && (
        <>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={closePhoto} style={styles.backButton}>
              <Ionicons name="close" size={22} color="#333" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Фото</Text>
            <TouchableOpacity 
              onPress={() => setShowPhotoOptions(!showPhotoOptions)}
              style={styles.menuButton}
            >
              <Feather name="more-vertical" size={22} color="#333" />
            </TouchableOpacity>
          </View>
          
          {showPhotoOptions && (
  <View style={styles.photoOptions}>
    {setIsOwnProfileState ? (
      <TouchableOpacity 
        style={styles.photoOption}
        onPress={handleDeletePhoto}
      >
        <MaterialIcons name="delete" size={18} color="#ff3b30" />
        <Text style={[styles.photoOptionText, {color: '#ff3b30'}]}>Удалить фото</Text>
      </TouchableOpacity>
    ) : (
      <TouchableOpacity 
        style={styles.photoOption}
        onPress={handleReportPhotoClick}
      >
        <MaterialIcons name="report" size={18} color="#ff3b30" />
        <Text style={[styles.photoOptionText, {color: '#ff3b30'}]}>Пожаловаться</Text>
      </TouchableOpacity>
    )}
  </View>
)}

          
          <Image
            source={{ uri: `${API_URL}/uploads/photos/${selectedPhoto.filename}` }}
            style={styles.modalPhoto}
            resizeMode="cover"
          />

          {selectedPhoto.description && (
            <View style={styles.descriptionContainer}>
              <Text style={styles.descriptionText}>{selectedPhoto.description}</Text>
            </View>
          )}
          
          <View style={styles.actionPanel}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => openComments(selectedPhoto)}
            >
              <Ionicons name="chatbubble-outline" size={20} color="#666" />
              <Text style={styles.actionText}>
                {getCommentCountForPhoto(selectedPhoto.id) || 0}
              </Text>
            </TouchableOpacity>

            {!isOwnProfile && (
              <TouchableOpacity 
                style={styles.reportPhotoButton}
                onPress={() => {
                  setModalVisible(false);
                  setTimeout(() => {
                    onReportPhoto && onReportPhoto(selectedPhoto);
                  }, 100);
                }}
              >
                <MaterialIcons name="report-problem" size={20} color="#666" />
                <Text style={styles.reportPhotoText}>Пожаловаться</Text>
              </TouchableOpacity>
            )}
          </View>

          {!isOwnProfile && (
            <View style={styles.reportCommentForm}>
              <Text style={styles.reportCommentTitle}>Оставить комментарий</Text>
              <TextInput
                style={styles.reportCommentInput}
                placeholder="Ваш комментарий..."
                value={newComment}
                onChangeText={setNewComment}
                multiline
                maxLength={500}
                placeholderTextColor="#999"
              />
              <TouchableOpacity 
                style={[styles.reportCommentButton, (!newComment.trim() || sendingComment) && styles.reportCommentButtonDisabled]}
                onPress={handleAddComment}
                disabled={!newComment.trim() || sendingComment}
              >
                {sendingComment ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.reportCommentButtonText}>Отправить</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
    </View>
  </View>
</Modal>


<Modal 
  visible={commentsVisible} 
  transparent 
  animationType="slide"
  onRequestClose={() => setCommentsVisible(false)}
>
  <View style={styles.modalOverlay}>
    <View style={styles.modalContainer}>
      <View style={styles.commentsHeader}>
        <TouchableOpacity 
          onPress={() => setCommentsVisible(false)}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={22} color="#333" />
        </TouchableOpacity>
        <Text style={styles.commentsTitle}>Комментарии</Text>
        <View style={styles.headerSpacer} />
      </View>
      
      <ScrollView style={styles.commentsList}>
        {commentsLoading ? (
          <ActivityIndicator size="small" color="#c6a3ffff" style={styles.loadingComments} />
        ) : comments.length === 0 ? (
          <Text style={styles.noCommentsText}>Пока нет комментариев. Будьте первым!</Text>
        ) : (
          comments.map(comment => {
            const isOwnComment = currentUserId && comment.user_id && parseInt(comment.user_id) === parseInt(currentUserId);
            return (
              <View key={comment.id} style={styles.commentItem}>
                <View style={styles.commentHeader}>
                  <Text style={styles.commentAuthor}>{comment.username}</Text>
                  {isOwnComment ? (
                    <TouchableOpacity 
                      onPress={() => handleDeleteComment(comment)}
                      style={styles.commentMenuButton}
                    >
                      <MaterialIcons name="delete" size={16} color="#ff6b6b" />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity 
                      onPress={() => handleReportClick(comment)}
                      style={styles.commentMenuButton}
                    >
                      <Feather name="more-vertical" size={16} color="#999" />
                    </TouchableOpacity>
                  )}

                </View>
                <Text style={styles.commentDate}>{formatDate(comment.created_at)}</Text>
                <Text style={styles.commentText}>{comment.text}</Text>
              </View>
            );
          })
        )}
      </ScrollView>
      
      <View style={styles.newCommentContainer}>
        <TextInput
          style={styles.commentInput}
          placeholder="Добавить комментарий..."
          value={newComment}
          onChangeText={setNewComment}
          multiline
          maxLength={500}
          placeholderTextColor="#999"
        />
        <TouchableOpacity 
          style={[styles.sendButton, (!newComment.trim() || sendingComment) && styles.sendButtonDisabled]}
          onPress={handleAddComment}
          disabled={!newComment.trim() || sendingComment}
        >
          {sendingComment ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <FontAwesome name="send" size={16} color="#fff" />
          )}
        </TouchableOpacity>
      </View>
    </View>
  </View>
</Modal>

<Modal
  visible={reportModalVisible}
  transparent
  animationType="fade"
  onRequestClose={() => setReportModalVisible(false)}
>
  <View style={styles.modalOverlay}>
    <View style={styles.reportModalContainer}>
      <View style={styles.reportModalHeader}>
        <Text style={styles.reportModalTitle}>
          {reportingPhoto ? "Пожаловаться на фото" : "Пожаловаться на комментарий"}
        </Text>
        <TouchableOpacity 
          onPress={() => setReportModalVisible(false)}
          style={styles.closeReportButton}
        >
          <Ionicons name="close" size={22} color="#333" />
        </TouchableOpacity>
      </View>
      
      <ScrollView style={styles.reportScrollView}>
        <Text style={styles.reportModalSubtitle}>Выберите причину:</Text>
        
        <View style={styles.reportOptions}>
          <TouchableOpacity 
            style={styles.reportOption}
            onPress={() => handleReportSubmit("Спам")}
          >
            <MaterialIcons name="block" size={18} color="#666" />
            <Text style={styles.reportOptionText}>Спам</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.reportOption}
            onPress={() => handleReportSubmit("Оскорбление")}
          >
            <MaterialIcons name="warning" size={18} color="#666" />
            <Text style={styles.reportOptionText}>Оскорбление</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.reportOption}
            onPress={() => handleReportSubmit("Неуместный контент")}
          >
            <MaterialIcons name="no-adult-content" size={18} color="#666" />
            <Text style={styles.reportOptionText}>Неуместный контент</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.reportOption}
            onPress={() => handleReportSubmit("Другое")}
          >
            <MaterialIcons name="more-horiz" size={18} color="#666" />
            <Text style={styles.reportOptionText}>Другое</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      
      <View style={styles.reportModalButtons}>
        <TouchableOpacity 
          style={[styles.reportButtonModal, styles.cancelButton]}
          onPress={() => setReportModalVisible(false)}
        >
          <Text style={styles.cancelButtonText}>Отмена</Text>
        </TouchableOpacity>
      </View>
    </View>
  </View>
</Modal>

<Modal
  visible={appModalVisible}
  transparent
  animationType="fade"
  onRequestClose={() => setAppModalVisible(false)}
>
  <View style={styles.modalOverlay}>
    <LinearGradient
      colors={["#c6a3ffff", "#ffffff"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={styles.modalContainer}
    >
      <Text style={styles.modalTitle}>
        {appModalData.title}
      </Text>

      <Text style={{ 
        textAlign: "center", 
        marginVertical: 12, 
        color: "#121212ff",
        fontSize: 14
      }}>
        {appModalData.message}
      </Text>

      <TouchableOpacity
        style={[styles.reportCommentButton, { marginTop: 10 }]}
        onPress={() => setAppModalVisible(false)}
      >
        <Text style={styles.reportCommentButtonText}>ОК</Text>
      </TouchableOpacity>
    </LinearGradient>
  </View>
</Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
    width: '100%',
    paddingHorizontal: 8,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Comfortaa',
    marginBottom: 12,
    textAlign: 'center',
    color: '#121212ff',
  },
  galleryContainer: {

  },
  photoItem: {
    width: PHOTO_SIZE,
    height: PHOTO_SIZE,
    margin: 3,
    position: 'relative',
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: 6,
    backgroundColor: '#f0f0f0',
  },
  commentBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 8,
    minWidth: 24,
    justifyContent: 'center',
  },
  commentCount: {
    color: '#fff',
    fontSize: 9,
    marginLeft: 2,
    fontWeight: '600',
  },
  loadingContainer: {
    marginTop: 30,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#666',
  },
  emptyContainer: {
    marginTop: 30,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 10,
    fontSize: 16,
    color: '#999',
  },
  
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 15,
  },
  modalContainer: {
    padding:20,
    width: MODAL_WIDTH,
    maxHeight: MODAL_HEIGHT,
    backgroundColor: '#fff',
    borderRadius: 15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 4,
  },
  menuButton: {
    padding: 4,
  },
  modalTitle: {
    textAlign: "center",
    fontSize: 20,
    fontFamily: 'Comfortaa',
    color: '#121212ff',
  },
  photoOptions: {
    backgroundColor: '#f8f8f8',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  photoOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  photoOptionText: {
    fontSize: 13,
    marginLeft: 8,
    fontWeight: '500',
  },
  modalPhoto: {
    width: '100%',
    height: MODAL_HEIGHT * 0.55,
  },
  descriptionContainer: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  descriptionText: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
  },
  actionText: {
    color: '#666',
    marginLeft: 6,
    fontSize: 13,
  },
  
  // Окно комментариев
  commentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  commentsTitle: {
    fontSize: 20,
    fontFamily: 'Comfortaa',
    color: '#4b4b4bff',
    flex: 1,
    textAlign: 'center',
    marginLeft: -22,
  },
  headerSpacer: {
    width: 22,
  },
  commentsList: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxHeight: MODAL_HEIGHT * 0.6,
  },
  loadingComments: {
    marginTop: 20,
  },
  noCommentsText: {
    textAlign: 'center',
    color: '#999',
    fontSize: 13,
    marginTop: 20,
    padding: 20,
  },
  commentItem: {
    backgroundColor: '#f9f9f9',
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  commentAuthor: {
    fontWeight: '600',
    color: '#333',
    fontSize: 12,
  },
  commentMenuButton: {
    padding: 2,
  },
  commentDate: {
    color: '#999',
    fontSize: 10,
    marginBottom: 6,
  },
  commentText: {
    color: '#333',
    fontSize: 12,
    lineHeight: 16,
  },
  newCommentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    backgroundColor: '#fff',
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
    maxHeight: 60,
    minHeight: 32,
    color: '#333',
  },
  sendButton: {
    backgroundColor: '#c6a3ffff',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 3,
    borderBottomWidth: 4,
    borderLeftWidth: 2,
  },
  sendButtonDisabled: {
    backgroundColor: '#ddd',
  },
  

  reportModalContainer: {
    width: MODAL_WIDTH * 0.9,
    maxHeight: MODAL_HEIGHT * 0.7,
    backgroundColor: '#fff',
    borderRadius: 15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  reportScrollView: {
    maxHeight: MODAL_HEIGHT * 0.5,
  },
  reportModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  reportModalTitle: {
    fontSize: 20,
    fontFamily: 'Comfortaa',
    color: '#4b4b4bff',
    flex: 1,
  },
  closeReportButton: {
    padding: 4,
  },
  reportModalSubtitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 12,
  },
  reportOptions: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  reportOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  reportOptionText: {
    fontSize: 13,
    color: '#333',
    marginLeft: 8,
    flex: 1,
  },
  reportModalButtons: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  reportButtonModal: {
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#f0f0f0',
    borderRadius: 40,
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  cancelButtonText: {
    color: '#4b4b4bff',
    fontSize: 16,
    fontWeight: '600',
  },
  reportPhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 15,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f8f8f8',
    borderRadius: 15,
  },
  reportPhotoText: {
    color: '#666',
    fontSize: 12,
    marginLeft: 5,
    fontWeight: '500',
  },
  
  reportCommentForm: {
    paddingHorizontal: 12,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    backgroundColor: '#fff',
  },
  reportCommentTitle: {
    fontSize: 18,
    fontFamily: 'Comfortaa',
    color: '#4b4b4bff',
    marginBottom: 10,
  },
  reportCommentInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    maxHeight: 80,
    minHeight: 40,
    color: '#333',
    marginBottom: 10,
  },
  reportCommentButton: {
    backgroundColor: '#fff',
    paddingVertical: 14,
    borderRadius: 40,
    alignItems: 'center',
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  reportCommentButtonDisabled: {
    backgroundColor: '#ddd',
  },
  reportCommentButtonText: {
    color: '#121212ff',
    fontSize: 14,
    fontWeight: '600',
  },
  
  actionPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});