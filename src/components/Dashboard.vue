<script setup>
import { ref, onBeforeMount, inject } from 'vue';
import { useRouter } from 'vue-router';
import { QrcodeStream } from 'vue-qrcode-reader';
import { authAPI } from '../services/api';
import { useTeamStatus } from '../composables/team';

const router = useRouter();
const userInfo = ref(JSON.parse(localStorage.getItem('userInfo')));
const scanResult = ref('');
const scanMessage = ref('');
const scanSuccess = ref(false);
const isScanning = ref(false);
// 切换重要信息和队伍状态的视图
const activeView = ref('kill-info');

// 从App.vue注入共享的数据
const killMessages = inject('killMessages');
const teamStatus = inject('teamStatus');

// 使用composable管理队伍状态
const { activeTeam, currentTeamMembers } = useTeamStatus(teamStatus);

// 切换视图
const toggleView = () => {
  activeView.value = activeView.value === 'kill-info' ? 'team-status' : 'kill-info';
};

// 检查用户信息是否存在，不存在则跳回登录页
onBeforeMount(() => {
  if (!userInfo.value || !userInfo.value.student_id || !userInfo.value.secret_key) {
    localStorage.removeItem('userInfo');
    router.push('/');
  }
});

const handleScanResult = async (decodedResult) => {
  if (!decodedResult || isScanning.value) return;
  
  const killedStudentId = parseInt(decodedResult);
  if (isNaN(killedStudentId)) {
    scanMessage.value = '扫描结果不是有效的学号';
    scanSuccess.value = false;
    return;
  }
  
  isScanning.value = true;
  scanResult.value = decodedResult;
  scanMessage.value = '正在处理扫描结果...';
  scanSuccess.value = false;
  
  try {
    const response = await authAPI.scan(
      userInfo.value.student_id,
      userInfo.value.secret_key,
      killedStudentId
    );
    scanMessage.value = '扫描成功！';
    scanSuccess.value = true;
    console.log('扫描成功响应:', response);
  } catch (error) {
    console.error('扫描失败:', error);
    if (error.detail) {
      scanMessage.value = error.detail[0]?.msg || '扫描失败，请检查输入';
    } else {
      scanMessage.value = '扫描失败，请稍后重试';
    }
    scanSuccess.value = false;
  } finally {
    isScanning.value = false;
  }
};
</script>

<template>
  <div class="dashboard-container">
    <div class="user-info">
      <p>欢迎, {{ userInfo.name }} (学号: {{ userInfo.student_id }})</p>
      <p>队伍: {{ userInfo.team }}</p>
      <p>状态: {{ userInfo.is_alive ? '存活' : '已阵亡' }}</p>
    </div>
    
    <div class="dashboard-content">
      <!-- 左侧摄像头区域 (3/4屏幕) -->
      <div class="camera-section">
        <div class="camera-container">
          <QrcodeStream
            @detect="(detectedCodes) => {
              if (detectedCodes.length > 0) {
                handleScanResult(detectedCodes[0].rawValue);
              }
            }"
            class="camera"
          >
          </QrcodeStream>
        </div>
      </div>
      
      <!-- 右侧信息区域 (1/4屏幕) -->
      <div class="info-section">
        <!-- 切换按钮 -->
        <div class="info-tabs">
          <button 
            class="info-tab-btn"
            :class="{ 'active': activeView === 'kill-info' }"
            @click="activeView = 'kill-info'"
          >
            重要信息
          </button>
          <button 
            class="info-tab-btn"
            :class="{ 'active': activeView === 'team-status' }"
            @click="activeView = 'team-status'"
          >
            队伍状态
          </button>
        </div>
        
        <!-- 重要信息 -->
        <div v-if="activeView === 'kill-info'" class="kill-info-section">
          <div class="kill-messages">
            <div v-if="killMessages.length === 0" class="no-messages">
              <p>暂无重要信息</p>
            </div>
            <div 
              v-for="message in killMessages" 
              :key="message.id" 
              class="kill-message-item"
            >
              <p class="message-content">{{ message.content }}</p>
              <p class="message-time">{{ message.timestamp.toLocaleTimeString() }}</p>
            </div>
          </div>
        </div>
        
        <!-- 队伍状态 -->
        <div v-else class="team-status-section">
          <!-- 队伍切换标签 -->
          <div class="team-tabs">
            <div 
              v-for="team in teamStatus" 
              :key="team.teamName" 
              class="team-tab"
              :class="{ 'active': activeTeam === team.teamName }"
              @click="activeTeam = team.teamName"
            >
              {{ team.teamName }}
            </div>
          </div>
          
          <!-- 当前选中队伍的成员列表 -->
          <div class="team-members-list">
            <div v-if="activeTeam">
              <div class="team-info">
                <h3>{{ activeTeam }}</h3>
                <p class="team-stats">
                  存活: {{ currentTeamMembers.filter(member => member.is_alive).length }} / {{ currentTeamMembers.length }}
                </p>
              </div>
              <div class="members-list">
                <div 
                  v-for="(member, index) in currentTeamMembers" 
                  :key="index" 
                  class="team-member"
                  :class="{ 'alive': member.is_alive, 'dead': !member.is_alive }"
                >
                  <span class="member-name">{{ member.name }}</span>
                  <span class="member-status">{{ member.is_alive ? '存活' : '已阵亡' }}</span>
                </div>
              </div>
            </div>
            <div v-else class="no-team-selected">
              <p>请选择一个队伍查看成员</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dashboard-container {
  width: 100vw;
  height: 100vh;
  padding: 1rem;
  box-sizing: border-box;
  margin: 0;
  overflow: hidden;
  background-color: #000000;
  color: #ffffff;
}

h1 {
  text-align: center;
  color: #333;
  margin-bottom: 1rem;
}

.user-info {
  background: #1a1a1a;
  padding: 0.35rem 0.6rem;
  border-radius: 5px;
  margin-bottom: 0.6rem;
  display: flex;
  gap: 0.8rem;
  flex-wrap: wrap;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.5);
}

.user-info p {
  color: #ffffff;
  margin: 0;
  font-size: 0.5rem;
  font-weight: 500;
  line-height: 1;
}

.dashboard-content {
  display: flex;
  gap: 0.75rem;
  height: calc(100vh - 90px);
}

.camera-section {
  flex: 3;
  background: #000000;
  padding: 0;
  border-radius: 12px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6);
}

.camera-container {
  flex: 1;
  position: relative;
  background: #000000;
  border-radius: 12px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.camera {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.info-section {
  flex: 1;
  background: #1a1a1a;
  padding: 1rem;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.6);
}

.info-section h2 {
  color: #ffffff;
  margin-bottom: 1rem;
  font-size: 1.1rem;
  font-weight: bold;
}

.scan-controls button {
  padding: 0.35rem 0.75rem;
  border: none;
  border-radius: 4px;
  background-color: #42b883;
  color: white;
  cursor: pointer;
  transition: background-color 0.3s;
  font-size: 0.8rem;
  min-height: 35px;
}

.scan-controls button:hover:not(:disabled) {
  background-color: #359d6e;
}

.scan-controls button:disabled {
  background-color: #a0d6b4;
  cursor: not-allowed;
}

.kill-info-section {
  flex: 1;
  margin-bottom: 1rem;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.kill-messages {
  flex: 1;
  overflow-y: auto;
  margin-top: 0.75rem;
  border: 1px solid #333333;
  border-radius: 6px;
  padding: 0.75rem;
  background: #252525;
  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.6);
}

.kill-messages::-webkit-scrollbar {
  width: 8px;
}

.kill-messages::-webkit-scrollbar-track {
  background: #333333;
  border-radius: 4px;
}

.kill-messages::-webkit-scrollbar-thumb {
  background: #555555;
  border-radius: 4px;
}

.kill-messages::-webkit-scrollbar-thumb:hover {
  background: #666666;
}

.info-tabs {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.info-tab-btn {
  flex: 1;
  padding: 0.25rem 0;
  background: #2d2d2d;
  border: 1px solid #444444;
  border-radius: 4px;
  color: #ffffff;
  font-size: 0.5rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
  min-height: 20px;
}

.info-tab-btn:hover {
  background: #333333;
}

.info-tab-btn.active {
  background: #42b883;
  border-color: #42b883;
  color: #ffffff;
}

.kill-message-item {
  background: #2d2d2d;
  padding: 0.45rem;
  border-radius: 4px;
  margin-bottom: 0.45rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
  transition: all 0.3s;
  border-left: 3px solid #42b883;
}

.kill-message-item:hover {
  background: #333333;
  transform: translateX(2px);
}

.no-messages {
  text-align: center;
  color: #888888;
  padding: 1.25rem;
  font-size: 0.75rem;
}

.message-content {
  margin: 0 0 0.25rem 0;
  font-weight: 500;
  color: #ffffff;
  font-size: 0.75rem;
}

.message-time {
  margin: 0;
  font-size: 0.65rem;
  color: #888888;
  text-align: right;
}

.team-status-section {
  flex: 1;
  overflow-y: auto;
  border-top: 1px solid #333333;
  padding-top: 0.75rem;
  display: flex;
  flex-direction: column;
}

.team-status-section::-webkit-scrollbar {
  width: 8px;
}

.team-status-section::-webkit-scrollbar-track {
  background: #333333;
  border-radius: 4px;
}

.team-status-section::-webkit-scrollbar-thumb {
  background: #555555;
  border-radius: 4px;
}

.team-status-section::-webkit-scrollbar-thumb:hover {
  background: #666666;
}

/* 队伍切换标签样式 */
.team-tabs {
  display: flex;
  gap: 0.1rem;
  overflow-x: auto;
  padding-bottom: 0.1rem;
  margin-bottom: 0.1rem;
  border-bottom: 1px solid #333333;
  padding-left: 0.1rem;
}

.team-tabs::-webkit-scrollbar {
  height: 4px;
}

.team-tabs::-webkit-scrollbar-track {
  background: #333333;
  border-radius: 2px;
}

.team-tabs::-webkit-scrollbar-thumb {
  background: #555555;
  border-radius: 2px;
}

.team-tab {
  padding: 0.25rem 0.65rem;
  background: #2d2d2d;
  border: 1px solid #444444;
  border-radius: 4px 4px 0 0;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.3s;
  font-size: 0.5rem;
  color: #ffffff;
  font-weight: 500;
  min-height: 20px;
  display: flex;
  align-items: center;
}

.team-tab:hover {
  background: #333333;
  transform: translateY(-1px);
  border-color: #555555;
}

.team-tab.active {
  background: #252525;
  border-bottom-color: #252525;
  font-weight: bold;
  color: #42b883;
  border-color: #42b883;
  box-shadow: 0 2px 4px rgba(66, 184, 131, 0.2);
}

/* 队伍成员列表样式 */
.team-members-list {
  flex: 1;
  overflow-y: auto;
}

.team-info {
  margin-bottom: 0.75rem;
}

.team-info h3 {
  margin: 0 0 0.4rem 0;
  color: #ffffff;
  font-size: 0.5rem;
  font-weight: bold;
}

.team-stats {
  margin: 0;
  color: #888888;
  font-size: 0.5rem;
}

.members-list {
  background: #252525;
  border-radius: 6px;
  padding: 0.25rem;
  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.6);
}

.team-member {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.25rem 0.5rem;
  margin-bottom: 0.4rem;
  background: #2d2d2d;
  border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
  transition: all 0.3s;
  border-left: 3px solid transparent;
  min-height: 20px;
}

.team-member:hover {
  background: #333333;
  transform: translateX(2px);
}

.team-member.alive {
  border-left: 3px solid #28a745;
  background: #2a3a31;
}

.team-member.dead {
  border-left: 3px solid #dc3545;
  opacity: 0.7;
  background: #3a2a2a;
}

.member-name {
  font-weight: 500;
  color: #ffffff;
  font-size: 0.5rem;
}

.member-status {
  font-size: 0.65rem;
  padding: 0.2rem 0.65rem;
  border-radius: 10px;
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 0.2px;
  min-width: 55px;
  text-align: center;
}

.team-member.alive .member-status {
  background: #28a745;
  color: #ffffff;
}

.team-member.dead .member-status {
  background: #dc3545;
  color: #ffffff;
}

.no-team-selected {
  text-align: center;
  color: #888888;
  padding: 1.5rem;
  background: #252525;
  border-radius: 6px;
  font-size: 0.8rem;
  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.6);
}

.info-section h2 {
  color: #ffffff;
  margin-bottom: 1rem;
}

.scan-result {
  background: #333333;
  padding: 1rem;
  border-radius: 8px;
  margin-bottom: 1rem;
  color: #000000;
}

.scan-result.success {
  background: #28a745;
  color: #000000;
  border: 1px solid #28a745;
}

.scan-result.error {
  background: #dc3545;
  color: #000000;
  border: 1px solid #dc3545;
}

.scan-result .message {
  margin-top: 0.5rem;
  font-weight: bold;
}

.instructions {
  margin-top: 2rem;
}

.instructions h3 {
  color: #000000;
  margin-bottom: 0.5rem;
}

.instructions ol {
  padding-left: 1.5rem;
}

.instructions li {
  margin-bottom: 0.5rem;
  color: #000000;
}
</style>
