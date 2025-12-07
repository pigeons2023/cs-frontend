<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { authAPI } from '../services/api';

const router = useRouter();
// 登录类型：user 或 admin
const loginType = ref('user');
// 用户登录表单
const studentId = ref('');
const password = ref('');
// 管理员登录表单
const adminUser = ref('');
const adminPassword = ref('');

const errorMessage = ref('');
const successMessage = ref('');
const loading = ref(false);

const handleLogin = async () => {
  errorMessage.value = '';
  successMessage.value = '';
  loading.value = true;

  try {
    if (loginType.value === 'user') {
      // 用户登录
      const response = await authAPI.login(Number(studentId.value), password.value);
      console.log('用户登录成功响应:', response);
      // 存储用户信息
      localStorage.setItem('userInfo', JSON.stringify(response));
      // 跳转到user dashboard页面
      router.push('/dashboard');
    } else {
      // 管理员登录
      const response = await authAPI.adminLogin(adminUser.value, adminPassword.value);
      console.log('管理员登录成功响应:', response);
      // 存储管理员信息
      localStorage.setItem('adminInfo', JSON.stringify(response));
      // 跳转到admin dashboard页面
      router.push('/admin_dashboard');
    }
  } catch (error) {
    console.error('登录失败:', error);
    if (error.detail) {
      errorMessage.value = error.detail[0]?.msg || '登录失败，请检查输入';
    } else {
      errorMessage.value = '登录失败，请稍后重试';
    }
  } finally {
    loading.value = false;
  }
};
</script>

<template>
  <div class="login-container">
    <h2>{{ loginType === 'user' ? '玩家登录' : '管理员登录' }}</h2>
    
    <!-- 登录类型切换 -->
    <div class="login-type-tabs">
      <div 
        class="login-type-tab"
        :class="{ active: loginType === 'user' }"
        @click="loginType = 'user'"
      >
        玩家登录
      </div>
      <div 
        class="login-type-tab"
        :class="{ active: loginType === 'admin' }"
        @click="loginType = 'admin'"
      >
        管理员登录
      </div>
    </div>
    
    <!-- 登录表单 -->
    <form @submit.prevent="handleLogin" class="login-form">
      <!-- 玩家登录表单 -->
      <div v-if="loginType === 'user'">
        <div class="form-group">
          <label for="studentId">学号</label>
          <input
            type="number"
            id="studentId"
            v-model="studentId"
            placeholder="请输入学号"
            required
          />
        </div>
        <div class="form-group">
          <label for="password">密码</label>
          <input
            type="password"
            id="password"
            v-model="password"
            placeholder="请输入密码"
            required
          />
        </div>
      </div>
      
      <!-- 管理员登录表单 -->
      <div v-else>
        <div class="form-group">
          <label for="adminUser">用户名</label>
          <input
            type="text"
            id="adminUser"
            v-model="adminUser"
            placeholder="请输入管理员用户名"
            required
          />
        </div>
        <div class="form-group">
          <label for="adminPassword">密码</label>
          <input
            type="password"
            id="adminPassword"
            v-model="adminPassword"
            placeholder="请输入管理员密码"
            required
          />
        </div>
      </div>
      
      <button type="submit" class="login-button" :disabled="loading">
        {{ loading ? '登录中...' : '登录' }}
      </button>
    </form>
    
    <!-- 消息提示 -->
    <div v-if="successMessage" class="success-message">{{ successMessage }}</div>
    <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
  </div>
</template>

<style scoped>
.login-container {
  max-width: 400px;
  width: 100%;
  padding: 2rem;
  background: #1a1a1a;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
}

h2 {
  text-align: center;
  color: #ffffff;
  margin-bottom: 1.5rem;
  font-size: 1.5rem;
}

/* 登录类型切换标签样式 */
.login-type-tabs {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 2rem;
  background: #2d2d2d;
  border-radius: 8px;
  padding: 0.25rem;
}

.login-type-tab {
  flex: 1;
  padding: 0.75rem 1rem;
  text-align: center;
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.3s;
  font-weight: 500;
  color: #ffffff;
  background: transparent;
}

.login-type-tab:hover {
  background: #333333;
}

.login-type-tab.active {
  background: #42b883;
  color: #ffffff;
  font-weight: bold;
  box-shadow: 0 2px 8px rgba(66, 184, 131, 0.4);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

label {
  font-weight: bold;
  color: #ffffff;
  font-size: 1rem;
}

input {
  padding: 1rem;
  border: 1px solid #444444;
  border-radius: 8px;
  font-size: 1rem;
  background: #2d2d2d;
  color: #ffffff;
  transition: all 0.3s;
  font-size: 1.1rem;
}

input:focus {
  outline: none;
  border-color: #42b883;
  box-shadow: 0 0 0 3px rgba(66, 184, 131, 0.3);
  background: #333333;
}

.login-button {
  padding: 1rem;
  background-color: #42b883;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 1.1rem;
  cursor: pointer;
  transition: all 0.3s;
  font-weight: bold;
  min-height: 50px;
}

.login-button:hover:not(:disabled) {
  background-color: #359d6e;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(66, 184, 131, 0.4);
}

.login-button:active:not(:disabled) {
  transform: translateY(0);
}

.login-button:disabled {
  background-color: #2d5a43;
  cursor: not-allowed;
  opacity: 0.7;
}

.success-message {
  margin-top: 1.5rem;
  padding: 1rem;
  background-color: #28a745;
  color: #ffffff;
  border-radius: 8px;
  text-align: center;
  font-weight: bold;
}

.error-message {
  margin-top: 1.5rem;
  padding: 1rem;
  background-color: #dc3545;
  color: #ffffff;
  border-radius: 8px;
  text-align: center;
  font-weight: bold;
}
</style>
