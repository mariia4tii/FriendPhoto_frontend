import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  ScrollView,
  Image,
  TextInput,
  Dimensions
} from "react-native";
import { useFonts } from "expo-font";
import { Ionicons } from '@expo/vector-icons';
import { 
  getAdminReports, 
  getReportTarget, 
  updateReportStatus,
  deleteComment,
  admindeletePhoto,
  deleteReport
} from "../api/user";
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');
const MODAL_WIDTH = Math.min(width * 0.9, 360);
const MODAL_MAX_HEIGHT = Math.min(height * 0.85, 700);
const ACTION_MODAL_WIDTH = Math.min(width * 0.8, 320);

export default function AdminReportsScreen({ navigation }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [targetContent, setTargetContent] = useState(null);
  const [targetLoading, setTargetLoading] = useState(false);
  const [actionReason, setActionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [deleteContentModal, setDeleteContentModal] = useState(false);
  const [deleteReportModal, setDeleteReportModal] = useState(false);
  const [statusModal, setStatusModal] = useState(false);
  const [statusAction, setStatusAction] = useState(null);
  const [messageModal, setMessageModal] = useState(false);
  const [message, setMessage] = useState({ title: '', text: '' });

  const [fontsLoaded] = useFonts({
    Comfortaa: require("../../assets/fonts/Comfortaa-Bold.ttf")
  });

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = useCallback(async () => {
    try {
      setLoading(true);
      const result = await getAdminReports();
      
      if (result.status === "success") {
        setReports(result.reports || []);
      } else {
        showMessage("Ошибка", result.message || "Не удалось загрузить");
      }
    } catch (error) {
      console.error(error);
      showMessage("Ошибка", "Не удалось загрузить жалобы");
    } finally {
      setLoading(false);
    }
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadReports().finally(() => setRefreshing(false));
  }, [loadReports]);

  const showMessage = (title, text) => {
    setMessage({ title, text });
    setMessageModal(true);
  };

  const handleReportPress = async (report) => {
    setSelectedReport(report);
    setTargetContent(null);
    setActionReason('');
    setModalVisible(true);

    await loadTargetContent(report.id);
  };

  const loadTargetContent = async (reportId) => {
    try {
      setTargetLoading(true);
      const result = await getReportTarget(reportId);
      
      if (result.status === "success") {
        setTargetContent(result);
      } else {
        showMessage("Ошибка", "Не удалось загрузить содержимое");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setTargetLoading(false);
    }
  };

  const showStatusConfirmation = (newStatus) => {
    setStatusAction(newStatus);
    setStatusModal(true);
  };

  const handleUpdateStatus = async () => {
    if (!selectedReport || actionLoading) return;
    
    try {
      setActionLoading(true);
      setStatusModal(false);
      
      const result = await updateReportStatus(
        selectedReport.id, 
        statusAction, 
        actionReason
      );
      
      if (result.status === "success") {
        showMessage("Успех", `Жалоба #${selectedReport.id} ${getStatusActionText(statusAction)}`);

        setReports(prev => prev.map(report => 
          report.id === selectedReport.id 
            ? { ...report, status: statusAction }
            : report
        ));
        
        setModalVisible(false);
      } else {
        showMessage("Ошибка", result.message || "Не удалось обновить статус");
      }
    } catch (error) {
      console.error(error);
      showMessage("Ошибка", "Ошибка сети");
    } finally {
      setActionLoading(false);
      setStatusAction(null);
    }
  };

  const showDeleteContentConfirmation = () => {
    if (!selectedReport || !targetContent) return;
    setDeleteContentModal(true);
  };

  const handleDeleteContent = async () => {
    if (!selectedReport || !targetContent || actionLoading) return;
    
    try {
      setActionLoading(true);
      setDeleteContentModal(false);
      
      let result;
      if (selectedReport.type === 'comment' && targetContent.comment) {
        result = await deleteComment(targetContent.comment.id, actionReason);
      } else if (selectedReport.type === 'photo' && targetContent.photo) {
        result = await admindeletePhoto(targetContent.photo.id, actionReason);
      }
      
      if (result && result.status === "success") {
        showMessage("Успех", "Контент удален");
        setReports(prev => prev.filter(report => report.id !== selectedReport.id));
        setModalVisible(false);
      } else {
        showMessage("Ошибка", result?.message || "Не удалось удалить");
      }
    } catch (error) {
      console.error(error);
      showMessage("Ошибка", "Ошибка сети");
    } finally {
      setActionLoading(false);
    }
  };

  const showDeleteReportConfirmation = () => {
    setDeleteReportModal(true);
  };

  const handleDeleteReport = async () => {
    if (!selectedReport || actionLoading) return;
    
    try {
      setActionLoading(true);
      setDeleteReportModal(false);
      
      const result = await deleteReport(selectedReport.id);
      
      if (result && result.status === "success") {
        showMessage("Успех", "Жалоба удалена");
        
        setReports(prev => prev.filter(report => report.id !== selectedReport.id));
        setModalVisible(false);
      } else {
        showMessage("Ошибка", result?.message || "Не удалось удалить жалобу");
      }
    } catch (error) {
      console.error(error);
      showMessage("Ошибка", "Ошибка сети");
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('ru-RU');
  };

  const getStatusColor = (status) => {
    return status === 'pending' ? '#f59e0b' : 
           status === 'reviewed' ? '#3b82f6' : '#6b7280';
  };

  const getStatusText = (status) => {
    return status === 'pending' ? 'Ожидает' :
           status === 'reviewed' ? 'Рассмотрено' : 'Отклонено';
  };

  const getStatusActionText = (status) => {
    return status === 'reviewed' ? 'отмечена как рассмотренная' : 'отклонена';
  };

  const getTypeText = (type) => {
    return type === 'photo' ? 'Фото' : 'Комментарий';
  };

  const renderReportItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.reportItem}
      onPress={() => handleReportPress(item)}
    >
      <View style={styles.reportHeader}>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
        </View>
        <Text style={styles.reportDate}>{formatDate(item.created_at)}</Text>
      </View>
      
      <View style={styles.reportContent}>
        <Text style={styles.reportType}>{getTypeText(item.type)} #{item.target_id}</Text>
        <Text style={styles.reporterText}>От: {item.reporter_username}</Text>
        <Text style={styles.messageText} numberOfLines={2}>
          {item.message}
        </Text>
      </View>
    </TouchableOpacity>
  );

  const renderTargetContent = () => {
    if (targetLoading) {
      return (
        <View style={styles.loadingContent}>
          <ActivityIndicator size="small" color="#c6a3ff" />
          <Text style={styles.loadingText}>Загрузка содержимого...</Text>
        </View>
      );
    }

    if (!targetContent) {
      return <Text style={styles.noContentText}>Содержимое не найдено</Text>;
    }

    if (targetContent.type === 'comment' && targetContent.comment) {
      const comment = targetContent.comment;
      return (
        <View style={styles.commentContainer}>
          <Text style={styles.contentTitle}>Комментарий #{comment.id}</Text>
          <Text style={styles.commentAuthor}>Автор: {comment.username}</Text>
          <Text style={styles.commentText}>{comment.text}</Text>
          <Text style={styles.commentDate}>
            Оставлен: {formatDate(comment.created_at)}
          </Text>
        </View>
      );
    }

    if (targetContent.type === 'photo' && targetContent.photo) {
      const photo = targetContent.photo;
      return (
        <View style={styles.photoContainer}>
          <Text style={styles.contentTitle}>Фото #{photo.id}</Text>
          <Text style={styles.photoAuthor}>Автор: {photo.username}</Text>
          {photo.description && (
            <Text style={styles.photoDescription}>Описание: {photo.description}</Text>
          )}
          {photo.image_url && (
            <Image 
              source={{ uri: photo.image_url }}
              style={styles.photoImage}
              resizeMode="cover"
            />
          )}
          <Text style={styles.photoDate}>
            Загружено: {formatDate(photo.created_at)}
          </Text>
        </View>
      );
    }

    return <Text style={styles.noContentText}>Неизвестный тип контента</Text>;
  };

  if (!fontsLoaded) {
    return null;
  }

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#c6a3ff" />
        <Text>Загрузка жалоб...</Text>
      </View>
    );
  }

  const ConfirmationModal = ({ visible, title, message, onConfirm, onCancel, confirmText, cancelText, confirmColor }) => (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.modalOverlay}>
        <LinearGradient
          colors={["#c6a3ffff", "#ffffff"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.confirmationModalContent}
        >
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalText}>{message}</Text>
          
          <View style={styles.modalButtons}>
            <TouchableOpacity 
              style={[styles.modalButton, styles.cancelButton]}
              onPress={onCancel}
              disabled={actionLoading}
            >
              <Text style={styles.cancelButtonText}>{cancelText || 'Отмена'}</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.modalButton, { backgroundColor: confirmColor || '#ff6b6b' }]}
              onPress={onConfirm}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.confirmButtonText}>{confirmText || 'Подтвердить'}</Text>
              )}
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>
    </Modal>
  );

  const MessageModal = ({ visible, title, message, onClose }) => (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <LinearGradient
          colors={["#c6a3ffff", "#ffffff"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.confirmationModalContent}
        >
          <Text style={styles.modalTitle}>{title}</Text>
          <Text style={styles.modalText}>{message}</Text>
          
          <TouchableOpacity 
            style={[styles.modalButton, styles.okButton]}
            onPress={onClose}
          >
            <Text style={styles.okButtonText}>OK</Text>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Жалобы ({reports.length})</Text>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <Ionicons name="refresh" size={24} color="#fff" />
        </TouchableOpacity>
      </View>
      
      <FlatList
        data={reports}
        renderItem={renderReportItem}
        keyExtractor={item => item.id.toString()}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#c6a3ff']}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="checkmark-done-circle" size={64} color="#ddd" />
            <Text style={styles.emptyText}>Жалоб нет</Text>
          </View>
        }
      />

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => !actionLoading && setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <ScrollView>
              {selectedReport && (
                <>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>
                      Жалоба #{selectedReport.id}
                    </Text>
                    <TouchableOpacity 
                      onPress={() => setModalVisible(false)}
                      disabled={actionLoading}
                    >
                      <Ionicons name="close" size={24} color="#666" />
                    </TouchableOpacity>
                  </View>


                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Информация о жалобе</Text>
                    
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Тип:</Text>
                      <Text style={styles.detailValue}>
                        {getTypeText(selectedReport.type)} #{selectedReport.target_id}
                      </Text>
                    </View>
                    
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>От пользователя:</Text>
                      <Text style={styles.detailValue}>
                        {selectedReport.reporter_username}
                      </Text>
                    </View>
                    
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Сообщение:</Text>
                      <Text style={styles.detailValue}>
                        {selectedReport.message}
                      </Text>
                    </View>
                    
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Дата:</Text>
                      <Text style={styles.detailValue}>
                        {formatDate(selectedReport.created_at)}
                      </Text>
                    </View>
                    
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Статус:</Text>
                      <View style={[
                        styles.statusBadge, 
                        { backgroundColor: getStatusColor(selectedReport.status) }
                      ]}>
                        <Text style={styles.statusText}>
                          {getStatusText(selectedReport.status)}
                        </Text>
                      </View>
                    </View>
                  </View>


                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>
                      {selectedReport.type === 'photo' ? 'Фото' : 'Комментарий'} на который пожаловались:
                    </Text>
                    {renderTargetContent()}
                  </View>

                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Причина действия (опционально):</Text>
                    <TextInput
                      style={styles.reasonInput}
                      placeholder="Введите причину действия..."
                      value={actionReason}
                      onChangeText={setActionReason}
                      multiline
                      numberOfLines={3}
                      editable={!actionLoading}
                    />
                  </View>

                  <View style={styles.actionsContainer}>
                    {selectedReport.status === 'pending' && (
                      <>
                        <TouchableOpacity
                          style={[styles.actionButton, styles.reviewButton]}
                          onPress={() => showStatusConfirmation('reviewed')}
                          disabled={actionLoading}
                        >
                          <Ionicons name="checkmark" size={20} color="#fff" />
                          <Text style={styles.actionButtonText}>
                            {actionLoading ? 'Обработка...' : 'Одобрить'}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.actionButton, styles.dismissButton]}
                          onPress={() => showStatusConfirmation('dismissed')}
                          disabled={actionLoading}
                        >
                          <Ionicons name="close" size={20} color="#fff" />
                          <Text style={styles.actionButtonText}>
                            {actionLoading ? 'Обработка...' : 'Отклонить'}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.actionButton, styles.deleteButton]}
                          onPress={showDeleteContentConfirmation}
                          disabled={actionLoading}
                        >
                          <Ionicons name="trash" size={20} color="#fff" />
                          <Text style={styles.actionButtonText}>
                            Удалить {selectedReport.type === 'photo' ? 'фото' : 'комментарий'}
                          </Text>
                        </TouchableOpacity>
                      </>
                    )}

                    {selectedReport.status !== 'pending' && (
                      <Text style={styles.alreadyProcessed}>
                        Эта жалоба уже обработана
                      </Text>
                    )}

                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <ConfirmationModal
        visible={statusModal}
        title="Изменение статуса"
        message={`Вы уверены, что хотите ${statusAction === 'reviewed' ? 'одобрить' : 'отклонить'} жалобу #${selectedReport?.id}?`}
        onConfirm={handleUpdateStatus}
        onCancel={() => setStatusModal(false)}
        confirmText={statusAction === 'reviewed' ? 'Одобрить' : 'Отклонить'}
        confirmColor={statusAction === 'reviewed' ? '#a8d5baff' : '#d4c5e8ff'}
      />

      <ConfirmationModal
        visible={deleteContentModal}
        title="Удаление контента"
        message={`Вы уверены, что хотите удалить этот ${selectedReport?.type === 'photo' ? 'фото' : 'комментарий'}?`}
        onConfirm={handleDeleteContent}
        onCancel={() => setDeleteContentModal(false)}
        confirmText="Удалить"
        confirmColor="#ffb3baff"
      />

      <MessageModal
        visible={messageModal}
        title={message.title}
        message={message.text}
        onClose={() => setMessageModal(false)}
      />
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
  backButton: {
    padding: 5,
  },
  refreshButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: 'Comfortaa',
    color: '#fff',
  },
  reportItem: {
    backgroundColor: '#fff',
    marginHorizontal: 10,
    marginVertical: 5,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  reportDate: {
    fontSize: 12,
    color: '#666',
  },
  reportContent: {
    gap: 5,
  },
  reportType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  reporterText: {
    fontSize: 14,
    color: '#333',
  },
  messageText: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 10,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 15,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 15,
    width: MODAL_WIDTH,
    maxHeight: MODAL_MAX_HEIGHT,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 28,
    fontFamily: 'Comfortaa',
    color: '#4b4b4bff',
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: 'Comfortaa',
    color: '#4b4b4bff',
    marginBottom: 15,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
  loadingContent: {
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  noContentText: {
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
    padding: 20,
  },
  commentContainer: {
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  contentTitle: {
    fontSize: 18,
    fontFamily: 'Comfortaa',
    color: '#4b4b4bff',
    marginBottom: 10,
  },
  commentAuthor: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  commentText: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
    marginBottom: 10,
  },
  commentDate: {
    fontSize: 12,
    color: '#999',
  },
  photoContainer: {
    backgroundColor: '#f9f9f9',
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },
  photoAuthor: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  photoDescription: {
    fontSize: 14,
    color: '#333',
    marginBottom: 10,
  },
  photoImage: {
    width: '100%',
    height: 200,
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: '#f0f0f0',
  },
  photoDate: {
    fontSize: 12,
    color: '#999',
  },
  reasonInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 15,
    padding: 15,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
    color: '#4b4b4bff',
  },
  actionsContainer: {
    padding: 20,
    gap: 10,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 40,
    gap: 10,
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  reviewButton: {
    backgroundColor: '#a8d5baff',
  },
  dismissButton: {
    backgroundColor: '#d4c5e8ff',
  },
  deleteButton: {
    backgroundColor: '#ffb3baff',
  },
  deleteReportButton: {
    backgroundColor: '#ffb3baff',
    marginTop: 10,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  alreadyProcessed: {
    textAlign: 'center',
    color: '#666',
    fontStyle: 'italic',
    padding: 20,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  confirmationModalContent: {
    borderRadius: 15,
    padding: 24,
    width: ACTION_MODAL_WIDTH,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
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
    borderRadius: 30,
    marginHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  cancelButton: {
    backgroundColor: '#fff',
    borderRadius: 40,
  },
  cancelButtonText: {
    color: '#121212ff',
    fontWeight: '600',
    fontSize: 16,
  },
  confirmButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  okButton: {
    backgroundColor: '#c6a3ffff',
    borderRadius: 40,
    alignSelf: 'center',
    minWidth: 120,
    borderColor: "#121212ff",
    borderTopWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 5,
    borderLeftWidth: 2,
  },
  okButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});