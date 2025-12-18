import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Dimensions,
  TouchableOpacity
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import { getAdminStats } from "../api/user";

const { width } = Dimensions.get('window');

export default function AdminStatsScreen({ navigation }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const result = await getAdminStats();
      
      if (result.status === "success") {
        setStats(result.stats);
      } else {
        Alert.alert("Ошибка", result.message || "Не удалось загрузить статистику");
      }
    } catch (error) {
      Alert.alert("Ошибка", "Не удалось загрузить статистику");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  const renderStatCard = (title, value, icon, color = "#c6a3ff", subtitle = "") => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={styles.statHeader}>
        <Ionicons name={icon} size={24} color={color} />
        <Text style={styles.statTitle}>{title}</Text>
      </View>
      <Text style={styles.statValue}>{value}</Text>
      {subtitle ? <Text style={styles.statSubtitle}>{subtitle}</Text> : null}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#c6a3ff" />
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
          colors={['#c6a3ff']}
        />
      }
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Статистика</Text>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <Ionicons name="refresh" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {stats && (
        <>
          <View style={styles.statsGrid}>
            {renderStatCard(
              "Всего жалоб",
              stats.reports?.total || 0,
              "warning",
              "#f59e0b",
              `Сегодня: ${stats.reports?.today || 0}`
            )}
            
            {renderStatCard(
              "Ожидают",
              stats.reports?.pending || 0,
              "time",
              "#f59e0b"
            )}
            
            {renderStatCard(
              "Всего пользователей",
              stats.users?.total || 0,
              "people",
              "#3b82f6",
              `Админов: ${stats.users?.admins || 0}`
            )}
            
            {renderStatCard(
              "Всего фото",
              stats.content?.photos || 0,
              "image",
              "#8b5cf6"
            )}
            
            {renderStatCard(
              "Всего комментариев",
              stats.content?.comments || 0,
              "chatbubble",
              "#ec4899"
            )}
            
            {renderStatCard(
              "За 7 дней",
              stats.reports?.last_7_days || 0,
              "calendar",
              "#10b981"
            )}
          </View>

          {stats.reports?.by_type && (
            <View style={styles.chartContainer}>
              <Text style={styles.chartTitle}>Распределение по типам</Text>
              <View style={styles.typeStats}>
                <View style={styles.typeStat}>
                  <Text style={styles.typeStatLabel}>Фото</Text>
                  <Text style={styles.typeStatValue}>{stats.reports.by_type.photo || 0}</Text>
                </View>
                <View style={styles.typeStat}>
                  <Text style={styles.typeStatLabel}>Комментарии</Text>
                  <Text style={styles.typeStatValue}>{stats.reports.by_type.comment || 0}</Text>
                </View>
              </View>
            </View>
          )}

          {stats.recent_reports && stats.recent_reports.length > 0 && (
            <View style={styles.recentSection}>
              <Text style={styles.sectionTitle}>Недавние жалобы</Text>
              {stats.recent_reports.slice(0, 5).map((report, index) => (
                <View key={index} style={styles.recentItem}>
                  <View style={styles.recentItemHeader}>
                    <Text style={styles.recentReporter}>
                      {report.reporter_username}
                    </Text>
                    <Text style={styles.recentDate}>
                      {new Date(report.created_at).toLocaleDateString('ru-RU')}
                    </Text>
                  </View>
                  <Text style={styles.recentMessage} numberOfLines={2}>
                    {report.message || 'Без описания'}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </ScrollView>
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
  headerTitle: {
    fontSize: 20,
    color: '#fff',
    fontWeight: '600',
  },
  placeholder: {
    width: 34,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 10,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#fff',
    margin: '1%',
    padding: 15,
    borderRadius: 10,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  statTitle: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  chartContainer: {
    backgroundColor: '#fff',
    margin: 10,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  chart: {
    marginTop: 10,
  },
  chartLegend: {
    marginBottom: 15,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  legendText: {
    fontSize: 14,
    color: '#666',
  },
  simpleChart: {
    flexDirection: 'row',
    height: 20,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#f0f0f0',
  },
  chartBar: {
    height: '100%',
  },
  recentSection: {
    backgroundColor: '#fff',
    margin: 10,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  recentItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
    paddingVertical: 10,
  },
  recentItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  recentReporter: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  recentDate: {
    fontSize: 12,
    color: '#666',
  },
  recentMessage: {
    fontSize: 14,
    color: '#666',
  },
});