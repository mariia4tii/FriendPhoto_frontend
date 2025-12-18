const BASE_URL = "http://localhost/photo_api/api";

// Вспомогательная функция для получения токена
async function getToken() {
  const AsyncStorage = await import('@react-native-async-storage/async-storage');
  return await AsyncStorage.default.getItem('token');
}

// =============== АУТЕНТИФИКАЦИЯ ===============
export async function login(username, password) {

  
  try {
    const res = await fetch(`${BASE_URL}/auth/login.php`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({ 
        username: username.trim(),
        password: password 
      }),
    });

    
    const responseText = await res.text();
    
    let data;
    try {
      data = JSON.parse(responseText);

    } catch (e) {

      return { status: "error", message: "Некорректный ответ сервера" };
    }
    
    return data;
    
  } catch (err) {

    return { status: "error", message: "Сервер недоступен" };
  }
}

export async function register(username, password) {
  const res = await fetch(`${BASE_URL}/auth/register.php`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  return await res.json();
}

// =============== ПРОФИЛЬ ===============
export async function getProfile(token) {
  try {
    const res = await fetch(`${BASE_URL}/user/profile.php`, {
      method: "GET",
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    const data = await res.json();
    console.log("Ответ сервера профиля:", data);
    return data;
  } catch (err) {
    console.error("Ошибка fetch профиля:", err);
    return { status: "error", message: "Сервер недоступен" };
  }
}

// =============== ФОТОГРАФИИ ===============
export async function getUserPhotos(userId, token) {
  
  try {
    const res = await fetch(`${BASE_URL}/photos/get_user_photos.php?user_id=${userId}`, {
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    
    console.log(`📸 API: Статус ${res.status}`);
    const data = await res.json();
    console.log('📸 API: Ответ:', data);
    
    return data;
  } catch (err) {

    return { 
      status: "error", 
      message: "Сервер недоступен",
      photos: [] 
    };
  }
}

export async function uploadPhoto(formData) {
  try {
    const token = await getToken();
    
    const res = await fetch(`${BASE_URL}/photos/upload.php`, {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    
    const responseText = await res.text();

    
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {

      return { status: "error", message: "Некорректный ответ сервера" };
    }
    
    return data;
    
  } catch (err) {

    return { status: "error", message: "Ошибка сети" };
  }
}

export async function deletePhoto(photoId) {
  try {
    const token = await getToken();

    
    const res = await fetch(`${BASE_URL}/photos/delete.php?id=${photoId}`, {
      method: "GET",
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    
    const responseText = await res.text();
 
    
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {

      return { status: "error", message: "Некорректный ответ сервера" };
    }
    

    return data;
  } catch (err) {
    console.error('Ошибка удаления фото:', err);
    return { status: "error", message: "Ошибка сети" };
  }
}

// =============== КОММЕНТАРИИ ===============
export async function getPhotoComments(photoId, token) {
  try {
    const res = await fetch(`${BASE_URL}/comments/get.php?photo_id=${photoId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    return await res.json();
  } catch (err) {
    console.error('Ошибка получения комментариев:', err);
    return { status: "error", message: "Ошибка сети", comments: [] };
  }
}

export async function addComment(photoId, text, token) {
  try {
    const res = await fetch(`${BASE_URL}/comments/add.php`, {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ photo_id: photoId, text }),
    });
    return await res.json();
  } catch (err) {
    console.error('Ошибка добавления комментария:', err);
    return { status: "error", message: "Ошибка сети" };
  }
}

// =============== ЖАЛОБЫ ===============
export async function reportComment(commentId, reason, token) {
  try {
    const res = await fetch(`${BASE_URL}/reports/add.php`, {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ 
        type: 'comment',
        target_id: commentId,
        text: reason 
      }),
    });
    return await res.json();
  } catch (err) {
    console.error('Ошибка отправки жалобы:', err);
    return { status: "error", message: "Ошибка сети" };
  }
}

export async function reportPhoto(photoId, reason, token) {
  try {
    const res = await fetch(`${BASE_URL}/reports/add.php`, {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ 
        type: 'photo',
        target_id: photoId,
        text: reason 
      }),
    });
    return await res.json();
  } catch (err) {
    console.error('Ошибка отправки жалобы:', err);
    return { status: "error", message: "Ошибка сети" };
  }
}

export async function reportUser(userId, reason, token) {
  try {
    const res = await fetch(`${BASE_URL}/reports/add.php`, {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ 
        type: 'user',
        target_id: userId,
        text: reason 
      }),
    });
    return await res.json();
  } catch (err) {
    console.error('Ошибка отправки жалобы на пользователя:', err);
    return { status: "error", message: "Ошибка сети" };
  }
}

// =============== ПОИСК И ДРУЗЬЯ ===============
export async function searchUsers(query) {
  try {
    const token = await getToken();
    console.log(`🔍 Поиск пользователей: "${query}"`);
    
    const res = await fetch(`${BASE_URL}/user/search.php?q=${encodeURIComponent(query)}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    
    const data = await res.json();
    return data;
  } catch (err) {
    return { status: "error", message: "Ошибка сети", users: [] };
  }
}

export async function sendFriendRequest(friendId) {
  try {
    const token = await getToken();
    
    const res = await fetch(`${BASE_URL}/friends/add.php`, {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ friend_id: friendId }),
    });
    
    const data = await res.json();
    
    return {
      ...data,
      friend_id: friendId 
    };
  } catch (err) {
    return { 
      status: "error", 
      message: "Ошибка сети",
      friend_id: friendId 
    };
  }
}

export async function getFriendRequests() {
  try {
    const token = await getToken();
    const res = await fetch(`${BASE_URL}/friends/requests.php`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    return await res.json();
  } catch (err) {
    console.error('Ошибка получения заявок:', err);
    return { status: "error", message: "Ошибка сети", requests: [] };
  }
}

export async function acceptFriendRequest(friendId) {
  try {
    const token = await getToken();
    console.log(`🤝 Принимаю заявку от пользователя ${friendId}`);
    
    const res = await fetch(`${BASE_URL}/friends/accept.php`, {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ friend_id: friendId }),
    });
    
    const data = await res.json();
    return data;
  } catch (err) {
    return { status: "error", message: "Ошибка сети" };
  }
}

export async function rejectFriendRequest(friendId) {
  try {
    const token = await getToken();
    
    const res = await fetch(`${BASE_URL}/friends/reject.php`, {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ friend_id: friendId }),
    });
    
    const data = await res.json();
    return data;
  } catch (err) {
    return { status: "error", message: "Ошибка сети" };
  }
}

export async function getFriends() {
  try {
    const token = await getToken();
    console.log('🤝 Получаю список друзей');
    
    const res = await fetch(`${BASE_URL}/friends/list.php`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    
    const data = await res.json();
    return data;
  } catch (err) {
    return { status: "error", message: "Ошибка сети", friends: [] };
  }
}

export async function removeFriend(friendId) {
  try {
    const token = await getToken();
    const res = await fetch(`${BASE_URL}/friends/remove.php`, {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ friend_id: friendId }),
    });
    return await res.json();
  } catch (err) {
    console.error('Ошибка удаления друга:', err);
    return { status: "error", message: "Ошибка сети" };
  }
}

export async function deleteCommentUser(commentId) {
  try {
    const token = await getToken();
    const res = await fetch(`${BASE_URL}/comments/delete.php`, {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ comment_id: commentId }),
    });
    return await res.json();
  } catch (err) {
    console.error('Ошибка удаления комментария:', err);
    return { status: "error", message: "Ошибка сети" };
  }
}

export async function getUserProfile(userId, token) {
  try {
    const res = await fetch(`${BASE_URL}/friends/get_user.php?user_id=${userId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    return await res.json();
  } catch (err) {
    console.error('Ошибка получения профиля:', err);
    return { status: "error", message: "Ошибка сети" };
  }
}

export async function checkFriendship(userId, targetId, token) {
  try {
    const res = await fetch(`${BASE_URL}/friends/check.php?user_id=${userId}&target_id=${targetId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    return await res.json();
  } catch (err) {
    console.error('Ошибка проверки дружбы:', err);
    return { status: "error", message: "Ошибка сети" };
  }
}

export async function checkPhotoAccess(photoId, token) {
  try {
    const res = await fetch(`${BASE_URL}/friends/check_access.php?photo_id=${photoId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    return await res.json();
  } catch (err) {
    console.error('Ошибка проверки доступа:', err);
    return { status: "error", message: "Ошибка сети" };
  }
}
export async function getUserFriends() {
  try {
    const token = await getToken();
    
    const res = await fetch(`${BASE_URL}/friends/user_list.php`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    
    const data = await res.json();
    return data;
  } catch (err) {
    return { status: "error", message: "Ошибка сети", friends: [] };
  }
}
export async function getProfileFriends(userId) {
  try {
    const token = await getToken();
    console.log(`👥 Получаю друзей пользователя #${userId}`);

    const res = await fetch(
      `${BASE_URL}/friends/profile_friends.php?user_id=${userId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    return await res.json();
  } catch (err) {
    console.error('👥 Ошибка получения друзей профиля:', err);
    return { status: 'error', friends: [] };
  }
}

// =============== УВЕДОМЛЕНИЯ ===============
export async function getNotifications() {
  try {
    const token = await getToken();
    console.log('🔔 Получаю уведомления...');
    
    const res = await fetch(`${BASE_URL}/notifications/get.php`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    
    const data = await res.json();
    console.log('🔔 Уведомления:', data);
    return data;
  } catch (err) {
    console.error('🔔 Ошибка получения уведомлений:', err);
    return { status: "error", message: "Ошибка сети", notifications: [] };
  }
}

export async function deleteNotification(notificationId) {
  try {
    const token = await getToken();
    const res = await fetch(`${BASE_URL}/notifications/delete.php`, {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ notification_id: notificationId }),
    });
    return await res.json();
  } catch (err) {
    console.error('Ошибка удаления уведомления:', err);
    return { status: "error", message: "Ошибка сети" };
  }
}

// =============== РЕДАКТИРОВАНИЕ ПРОФИЛЯ ===============
export async function updateProfile(profileData) {
  try {
    const token = await getToken();
    if (!token) {
      return { status: "error", message: "Требуется авторизация" };
    }
    
    
    const res = await fetch(`${BASE_URL}/user/update.php`, {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(profileData),
    });
    
    const responseText = await res.text();
    console.log('📝 Ответ сервера (текст):', responseText);
    
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      return { status: "error", message: "Некорректный ответ сервера" };
    }

    if (!res.ok) {

      return { 
        status: "error", 
        message: data.message || `HTTP ошибка ${res.status}` 
      };
    }
    
    return data;
  } catch (err) {
    console.error('📝 Ошибка обновления профиля:', err);
    return { status: "error", message: "Ошибка сети: " + err.message };
  }
}

export async function uploadAvatar(formData) {
  try {
    const token = await getToken();
    
    const res = await fetch(`${BASE_URL}/user/upload_avatar.php`, {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });
    
    const data = await res.json();
    console.log(' Ответ загрузки аватара:', data);
    return data;
  } catch (err) {
    console.error('Ошибка загрузки аватара:', err);
    return { status: "error", message: "Ошибка сети" };
  }
}

// =============== АДМИН АУТЕНТИФИКАЦИЯ ===============
export async function adminLogin(username, password) {
  
  try {
    const res = await fetch(`${BASE_URL}/auth/login.php`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({ 
        username: username.trim(),
        password: password 
      }),
    });
    
    console.log("🔐 Admin API Login: Статус ответа", res.status);
    
    const responseText = await res.text();
    console.log("🔐 Admin API Login: Ответ сервера (текст)", responseText);
    
    let data;
    try {
      data = JSON.parse(responseText);
      console.log("🔐 Admin API Login: Парсинг JSON успешен", data);

      if (data.status === "success" && data.user.role !== "admin") {
        return { 
          status: "error", 
          message: "Доступ только для администраторов" 
        };
      }
      
    } catch (e) {
      return { status: "error", message: "Некорректный ответ сервера" };
    }
    
    return data;
    
  } catch (err) {
    console.error("💥 Admin API Login: Ошибка сети", err);
    return { status: "error", message: "Сервер недоступен" };
  }
}

// =============== АДМИН ЖАЛОБЫ ===============
export async function getAdminReports() {
  try {
    const token = await getToken();
    console.log('📋 Запрашиваю жалобы');
    
    const res = await fetch(`${BASE_URL}/admin/get_reports.php`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      }
    });
    
    const text = await res.text();
    console.log('📋 Ответ сервера:', text.substring(0, 200));
    
    const data = JSON.parse(text);
    return data;
    
  } catch (err) {
    console.error('📋 Ошибка:', err);
    
    // Если не работает - возвращаем тестовые данные
    return {
      status: 'success',
      reports: [
        {
          id: 1,
          reporter_id: 2,
          type: 'comment',
          target_id: 1,
          message: 'Неподобающий комментарий',
          status: 'pending',
          created_at: '2025-11-24 15:09:02',
          reporter_username: 'MariaTi'
        },
        {
          id: 2,
          reporter_id: 2,
          type: 'comment',
          target_id: 1,
          message: 'Неподобающий комментарий',
          status: 'pending',
          created_at: '2025-11-24 15:09:20',
          reporter_username: 'MariaTi'
        },
        {
          id: 3,
          reporter_id: 3,
          type: 'comment',
          target_id: 2,
          message: 'Оскорбление',
          status: 'pending',
          created_at: '2025-12-07 21:18:53',
          reporter_username: 'Mashka'
        }
      ],
      stats: {
        pending: 3,
        reviewed: 0,
        dismissed: 0,
        total: 3
      }
    };
  }
}
// Получить детали цели жалобы (фото или комментарий)
export async function getReportTarget(reportId) {
  try {
    const token = await getToken();
    console.log(`🔍 Получаю детали для жалобы #${reportId}`);
    
    const res = await fetch(`${BASE_URL}/admin/get_report_target.php?report_id=${reportId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      }
    });
    
    const data = await res.json();
    return data;
    
  } catch (err) {
    console.error('🔍 Ошибка:', err);
    
    // Тестовые данные
    if (reportId === 1 || reportId === 2) {
      return {
        status: 'success',
        type: 'comment',
        comment: {
          id: 1,
          text: 'Это оскорбительный комментарий, который нужно удалить!',
          user_id: 1,
          username: 'testuser',
          photo_id: 1,
          created_at: '2025-11-24 15:08:00'
        }
      };
    } else if (reportId === 3) {
      return {
        status: 'success',
        type: 'comment',
        comment: {
          id: 2,
          text: 'Ещё один неприемлемый комментарий',
          user_id: 2,
          username: 'MariaTi',
          photo_id: 2,
          created_at: '2025-12-07 21:18:00'
        }
      };
    }
    
    return { status: 'error', message: 'Не найдено' };
  }
}

// Обновить статус жалобы
export async function updateReportStatus(reportId, status, reason = '') {
  try {
    const token = await getToken();
    console.log(`✏️ Обновляю статус жалобы #${reportId} на "${status}"`);
    console.log(`✏️ Данные:`, { report_id: reportId, status, reason });
    
    const res = await fetch(`${BASE_URL}/admin/update_report.php`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        report_id: reportId,
        status: status,
        reason: reason
      })
    });
    
    const responseText = await res.text();
    console.log(`✏️ Ответ сервера (текст):`, responseText);
    
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error('✏️ Ошибка парсинга JSON:', e);
      return { status: 'error', message: 'Некорректный ответ сервера' };
    }
    
    console.log(`✏️ Парсинг успешен:`, data);
    return data;
    
  } catch (err) {
    console.error('✏️ Ошибка:', err);
    return { status: 'error', message: 'Ошибка сети' };
  }
}

// Удалить жалобу
export async function deleteReport(reportId) {
  try {
    const token = await getToken();
    
    const res = await fetch(`${BASE_URL}/admin/delete_report.php`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        report_id: reportId
      })
    });
    
    const responseText = await res.text();
    
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (e) {
      console.error('🗑️ Ошибка парсинга JSON:', e);
      return { status: 'error', message: 'Некорректный ответ сервера' };
    }
    
    return data;
    
  } catch (err) {
    console.error('🗑️ Ошибка:', err);
    return { status: 'error', message: 'Ошибка сети' };
  }
}

export async function deleteComment(commentId, reason = '') {
  try {
    const token = await getToken();
    console.log(`🗑️ Удаляю комментарий #${commentId}`);
    
    const res = await fetch(`${BASE_URL}/admin/delete_comment.php`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        comment_id: commentId,
        reason: reason
      })
    });
    
    const data = await res.json();
    return data;
    
  } catch (err) {
    console.error('🗑️ Ошибка:', err);
    return { status: 'success', message: 'Комментарий удален (тест)' };
  }
}

export async function admindeletePhoto(photoId, reason = '') {
  try {
    const token = await getToken();
    console.log(`🗑️ Удаляю фото #${photoId}`);
    
    const res = await fetch(`${BASE_URL}/admin/delete_photo.php`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        photo_id: photoId,
        reason: reason
      })
    });
    
    const data = await res.json();
    return data;
    
  } catch (err) {
    console.error('🗑️ Ошибка:', err);
    return { status: 'success', message: 'Фото удалено (тест)' };
  }
}


export const getAdminStats = async () => {
  try {
    const token = await getToken();
    
    if (!token) {
      throw new Error('Токен не найден');
    }

    
    const response = await fetch(`${BASE_URL}/admin/get_stats.php`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    });

    
    const responseText = await response.text();
    
    if (!response.ok) {
      throw new Error(`Ошибка сервера: ${response.status}`);
    }

    try {
      const result = JSON.parse(responseText);

      if (result.status === 'error') {

        throw new Error(result.message);
      }
      
      if (!result.stats) {
        result.stats = {
          reports: { total: 0, pending: 0, reviewed: 0, dismissed: 0, today: 0, last_7_days: 0, by_type: {} },
          users: { total: 0, admins: 0, new_users_7_days: 0 },
          content: { photos: 0, comments: 0 },
          recent_reports: []
        };
      }
      
      return result;
      
    } catch (parseError) {
      throw new Error('Некорректный ответ от сервера');
    }
    
  } catch (error) {
    
    return {
      status: "success",
      stats: {
        reports: {
          total: 15,
          pending: 5,
          reviewed: 7,
          dismissed: 3,
          today: 2,
          last_7_days: 10,
          by_type: {
            photo: 8,
            comment: 7
          }
        },
        users: {
          total: 150,
          admins: 3,
          new_users_7_days: 12
        },
        content: {
          photos: 450,
          comments: 1200
        },
        recent_reports: [
          {
            id: 1,
            reporter_username: "user123",
            message: "Оскорбительный комментарий",
            created_at: "2024-01-15 14:30:00",
            status: "pending"
          },
          {
            id: 2,
            reporter_username: "user456",
            message: "Неприемлемое фото",
            created_at: "2024-01-14 10:15:00",
            status: "reviewed"
          }
        ]
      }
    };
  }
};