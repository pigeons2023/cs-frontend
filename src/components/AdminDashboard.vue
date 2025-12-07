<script setup>
import { ref, onMounted, inject, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useTeamStatus } from '../composables/team';
import { authAPI } from '../services/api';
import axios from 'axios';

const router = useRouter();

// 从App.vue注入共享的数据
const killMessages = inject('killMessages');
const teamStatus = inject('teamStatus');

// 使用composable管理队伍状态
const { activeTeam, currentTeamMembers } = useTeamStatus(teamStatus);

// 复活功能相关状态
const adminInfo = ref(JSON.parse(localStorage.getItem('adminInfo')));
const studentId = ref('');
const resurrectMessage = ref('');
const resurrectSuccess = ref(false);
const isResurrecting = ref(false);

// SSE发送功能相关状态
const sseMessage = ref('');
const sseSendMessage = ref('');
const sseSendSuccess = ref(false);
const isSendingSse = ref(false);

// MVP相关状态
const mvp = ref(null);

// 复活功能
const handleResurrect = async () => {
  if (!studentId.value.trim() || isResurrecting.value) return;
  
  const studentIdNum = parseInt(studentId.value);
  if (isNaN(studentIdNum)) {
    resurrectMessage.value = '请输入有效的学号';
    resurrectSuccess.value = false;
    return;
  }
  
  isResurrecting.value = true;
  resurrectMessage.value = '正在处理复活请求...';
  resurrectSuccess.value = false;
  
  try {
    const response = await authAPI.resurrect(
      adminInfo.value.id,
      adminInfo.value.secret_key,
      studentIdNum
    );
    resurrectMessage.value = '复活成功！';
    resurrectSuccess.value = true;
    // 清空输入框
    studentId.value = '';
    console.log('复活成功响应:', response);
  } catch (error) {
    console.error('复活失败:', error);
    if (error.detail) {
      resurrectMessage.value = error.detail[0]?.msg || '复活失败，请检查输入';
    } else {
      resurrectMessage.value = '复活失败，请稍后重试';
    }
    resurrectSuccess.value = false;
  } finally {
    isResurrecting.value = false;
  }
};

// SSE发送功能
const handleSseSend = async () => {
  if (!sseMessage.value.trim() || isSendingSse.value) return;
  
  isSendingSse.value = true;
  sseSendMessage.value = '正在发送消息...';
  sseSendSuccess.value = false;
  
  try {
    const response = await authAPI.sseSend(
      adminInfo.value.id,
      adminInfo.value.secret_key,
      sseMessage.value
    );
    sseSendMessage.value = '消息发送成功！';
    sseSendSuccess.value = true;
    // 清空输入框
    sseMessage.value = '';
    console.log('SSE消息发送成功响应:', response);
  } catch (error) {
    console.error('SSE消息发送失败:', error);
    if (error.detail) {
      sseSendMessage.value = error.detail[0]?.msg || '消息发送失败，请检查输入';
    } else {
      sseSendMessage.value = '消息发送失败，请稍后重试';
    }
    sseSendSuccess.value = false;
  } finally {
    isSendingSse.value = false;
  }
};

// 导出队伍名单功能
const exportTeamList = () => {
  // 使用html2canvas生成PDF，确保中文显示正常，竖向布局
  const generatePDF = async () => {
    try {
      const { default: html2canvas } = await import('html2canvas');
      
      // 创建一个临时的表格元素
      const tableContainer = document.createElement('div');
      tableContainer.style.width = '600px'; // 适合竖向A4的宽度
      tableContainer.style.padding = '20px';
      tableContainer.style.backgroundColor = '#ffffff';
      tableContainer.style.color = '#000000';
      tableContainer.style.position = 'fixed';
      tableContainer.style.top = '-9999px';
      tableContainer.style.left = '-9999px';
      document.body.appendChild(tableContainer);
      
      // 获取所有队伍名称
      const teamNames = teamStatus.value.map(team => team.teamName);
      
      // 获取每个队伍的成员列表
      const teamMembers = teamStatus.value.map(team => team.members.map(member => member.name));
      
      // 计算最大成员数量，用于确定表格行数
      const maxMembers = Math.max(...teamMembers.map(members => members.length));
      
      // 创建表格HTML
      let tableHTML = '<h1 style="text-align: center; margin-bottom: 20px;">队伍名单</h1>';
      tableHTML += '<table style="width: 100%; border-collapse: collapse; font-size: 16px;">';
      
      // 表头行
      tableHTML += '<tr style="border-bottom: 2px solid #000000; background-color: #f0f0f0;">';
      teamNames.forEach(name => {
        tableHTML += `<th style="padding: 10px; text-align: center; border-right: 1px solid #dddddd;">${name}</th>`;
      });
      tableHTML += '<th style="padding: 10px; text-align: center;"></th>';
      tableHTML += '</tr>';
      
      // 数据行
      for (let i = 0; i < maxMembers; i++) {
        tableHTML += '<tr>';
        teamMembers.forEach(members => {
          const member = members[i] || '';
          tableHTML += `<td style="padding: 10px; text-align: center; border-right: 1px solid #dddddd; border-bottom: 1px solid #dddddd;">${member}</td>`;
        });
        tableHTML += '<td style="padding: 10px; border-bottom: 1px solid #dddddd;"></td>';
        tableHTML += '</tr>';
      }
      
      tableHTML += '</table>';
      
      // 将HTML添加到临时容器
      tableContainer.innerHTML = tableHTML;
      
      // 将表格转换为canvas
      const canvas = await html2canvas(tableContainer, {
        scale: 2, // 提高清晰度
        useCORS: true,
        allowTaint: true
      });
      
      // 创建竖向PDF实例
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF('p', 'mm', 'a4');
      
      // 将canvas转换为PDF
      const imgData = canvas.toDataURL('image/png');
      const pageWidth = 210; // A4竖向宽度
      const pageHeight = 297; // A4高度
      
      // 计算Canvas的宽高比
      const canvasRatio = canvas.width / canvas.height;
      
      // 计算合适的图片尺寸，确保等比例缩放且完全在页面内
      let imgWidth = pageWidth - 20; // 左右各留10mm边距
      let imgHeight = imgWidth / canvasRatio;
      
      // 如果高度超过页面高度，分段显示
      if (imgHeight <= pageHeight - 20) {
        // 单页显示
        const x = (pageWidth - imgWidth) / 2;
        const y = 10; // 上对齐，上边距10mm
        doc.addImage(imgData, 'PNG', x, y, imgWidth, imgHeight);
      } else {
        // 多页显示
        let remainingHeight = imgHeight;
        let currentY = 10; // 起始Y坐标，上对齐
        
        while (remainingHeight > 0) {
          // 计算当前页可以显示的高度
          const currentPageHeight = Math.min(remainingHeight, pageHeight - 20); // 底部留10mm边距
          
          // 添加图片到当前页
          doc.addImage(imgData, 'PNG', 10, currentY, imgWidth, currentPageHeight, undefined, 'FAST', 0, {height: currentPageHeight});
          
          // 更新剩余高度和当前Y坐标
          remainingHeight -= currentPageHeight;
          
          if (remainingHeight > 0) {
            // 添加新页
            doc.addPage('p', 'mm', 'a4');
            currentY = 10; // 新页起始Y坐标
          }
        }
      }
      
      // 保存PDF
      doc.save('队伍名单.pdf');
      
      // 移除临时元素
      document.body.removeChild(tableContainer);
    } catch (error) {
      console.error('生成PDF失败:', error);
      // 如果html2canvas失败，回退到简单的文本导出
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF('p', 'mm', 'a4');
      
      // 设置标题
      doc.setFontSize(18);
      doc.text('队伍名单', 105, 20, { align: 'center' });
      
      // 保存PDF
      doc.save('队伍名单.pdf');
    }
  };
  
  generatePDF();
};

// 计算MVP
const calculateMVP = (users) => {
  if (!users || users.length === 0) {
    return null;
  }
  
  // 计算每个用户的击杀数
  let maxKills = 0;
  let mvpUser = null;
  
  users.forEach(user => {
    const killCount = user.kill ? user.kill.length : 0;
    if (killCount > maxKills) {
      maxKills = killCount;
      mvpUser = {
        name: user.name,
        team: user.team,
        killCount: killCount
      };
    }
  });
  
  return mvpUser;
};

// 获取MVP数据
const fetchMVP = async () => {
  try {
    const response = await axios.get('/api/public/status');
    const users = response.data;
    mvp.value = calculateMVP(users);
  } catch (error) {
    console.error('获取MVP数据失败:', error);
  }
};

// 监听teamStatus变化，重新计算MVP
const unwatchTeamStatus = inject('watchTeamStatus', null);
if (unwatchTeamStatus) {
  unwatchTeamStatus(fetchMVP);
}

onMounted(() => {
  // 检查管理员信息是否存在
  if (!adminInfo.value) {
    router.push('/');
  }
  
  // 初始获取MVP数据
  fetchMVP();
});</script>

<template>
  <div class="dashboard-container">
    <div class="user-info">
      <p><b>管理员控制台</b></p>
    </div>
    
    <div class="dashboard-main">
      <!-- 左侧区域：三行布局 -->
      <div class="dashboard-left">
        <!-- 第一行：SSE消息发送 -->
        <div class="left-column">
          <!-- SSE发送功能区域 -->
          <div class="sse-send-section">
            <h2>SSE消息发送</h2>
            <div class="sse-send-form">
              <div class="form-group">
                <label for="sseMessage">消息内容</label>
                <input
                  type="text"
                  id="sseMessage"
                  v-model="sseMessage"
                  placeholder="请输入要发送的消息"
                  :disabled="isSendingSse"
                />
              </div>
              <button
                class="sse-send-btn"
                @click="handleSseSend"
                :disabled="isSendingSse"
              >
                {{ isSendingSse ? '发送中...' : '发送' }}
              </button>
            </div>
            <div 
              v-if="sseSendMessage" 
              class="sse-send-message"
              :class="{ 'success': sseSendSuccess, 'error': !sseSendSuccess }"
            >
              {{ sseSendMessage }}
            </div>
          </div>
        </div>
        
        <!-- 第二栏：重要信息 -->
        <div class="left-column">
          <!-- 重要信息 -->
          <div class="kill-info-section">
            <h2>重要信息</h2>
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
        </div>
        
        <!-- 第三栏：MVP显示 -->
        <div class="left-column">
          <!-- MVP显示卡片 -->
          <div class="mvp-section">
            <h2>最佳玩家</h2>
            <div class="mvp-card">
              <div v-if="mvp" class="mvp-content">
                <!-- 圆形头像 -->
                <div class="mvp-avatar">
                  <span class="avatar-text">{{ mvp.name.charAt(0) }}</span>
                </div>
                <!-- MVP信息 -->
                <div class="mvp-info">
                  <h3 class="mvp-name">{{ mvp.name }}</h3>
                  <p class="mvp-team">队伍: {{ mvp.team }}</p>
                  <p class="mvp-kills">击杀数: {{ mvp.killCount }}</p>
                </div>
              </div>
              <div v-else class="no-mvp">
                <p>暂无MVP数据</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 右侧区域：复活功能 + 队伍状态 -->
      <div class="dashboard-right">
        <!-- 复活功能区域 -->
        <div class="resurrect-section">
          <h2>复活功能</h2>
          <div class="resurrect-form">
            <div class="form-group">
              <label for="studentId">学号</label>
              <input
                type="text"
                id="studentId"
                v-model="studentId"
                placeholder="请输入要复活的学生学号"
                :disabled="isResurrecting"
              />
            </div>
            <button
              class="resurrect-btn"
              @click="handleResurrect"
              :disabled="isResurrecting"
            >
              {{ isResurrecting ? '复活中...' : '复活' }}
            </button>
          </div>
          <div 
            v-if="resurrectMessage" 
            class="resurrect-message"
            :class="{ 'success': resurrectSuccess, 'error': !resurrectSuccess }"
          >
            {{ resurrectMessage }}
          </div>
        </div>
        
        <!-- 队伍状态 -->
        <div class="team-status-section">
          <div class="section-header">
            <h2>队伍状态</h2>
            <button 
              class="export-btn"
              @click="exportTeamList"
            >
              导出队伍名单
            </button>
          </div>
          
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

.user-info {
  background: #1a1a1a;
  padding: 0.75rem 1.25rem;
  border-radius: 8px;
  margin-bottom: 1rem;
  display: flex;
  gap: 2rem;
  flex-wrap: wrap;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.5);
}

.user-info p {
  color: #ffffff;
  margin: 0;
  font-size: 0.9rem;
  font-weight: 500;
  line-height: 1.4;
}

/* 主布局：两栏布局 */
.dashboard-main {
  display: flex;
  gap: 1rem;
  height: calc(100vh - 130px);
  overflow: hidden;
}

/* 左侧区域 - 三行布局 */
.dashboard-left {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2.4rem;
  overflow: hidden;
}

/* 左侧每一行 */
.left-column {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  overflow: hidden;
}

/* 右侧区域 */
.dashboard-right {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  overflow: hidden;
}

/* SSE发送功能样式 */
.sse-send-section {
  background: #1a1a1a;
  padding: 1.25rem;
  border-radius: 10px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6);
}

.sse-send-section h2 {
  color: #ffffff;
  margin-bottom: 1.25rem;
  font-size: 1.1rem;
  font-weight: bold;
}

.sse-send-form {
  display: flex;
  gap: 1rem;
  align-items: end;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.form-group {
  flex: 1;
  min-width: 250px;
  margin-bottom: 0;
}

.form-group label {
  display: block;
  color: #ffffff;
  margin-bottom: 0.6rem;
  font-size: 0.8rem;
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 0.6rem 0.9rem;
  background: #2d2d2d;
  border: 2px solid #444444;
  border-radius: 6px;
  color: #ffffff;
  font-size: 0.85rem;
  transition: all 0.3s;
  min-height: 36px;
  box-sizing: border-box;
}

.form-group input:focus {
  outline: none;
  border-color: #42b883;
  box-shadow: 0 0 0 3px rgba(66, 184, 131, 0.1);
  background: #333333;
}

.form-group input:disabled {
  opacity: 0.7;
  cursor: not-allowed;
  background: #252525;
  border-color: #555555;
}

.sse-send-btn {
  padding: 0.6rem 1.25rem;
  background: #17a2b8;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s;
  min-height: 36px;
  white-space: nowrap;
  min-width: 90px;
  margin-top: auto;
}

.sse-send-btn:hover:not(:disabled) {
  background: #138496;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(23, 162, 184, 0.3);
}

.sse-send-btn:disabled {
  background: #a8d8e0;
  cursor: not-allowed;
  opacity: 0.7;
  transform: none;
  box-shadow: none;
}

.sse-send-message {
  margin-top: 0.8rem;
  padding: 0.8rem 1rem;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 500;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
}

.sse-send-message.success {
  background: #28a745;
  color: #ffffff;
  border-left: 4px solid #218838;
}

.sse-send-message.error {
  background: #dc3545;
  color: #ffffff;
  border-left: 4px solid #c82333;
}

/* MVP显示样式 */
.mvp-section {
  background: #1a1a1a;
  padding: 1.25rem;
  border-radius: 10px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  height: fit-content;
}

.mvp-section h2 {
  color: #ffffff;
  margin-bottom: 1.25rem;
  font-size: 1.1rem;
  font-weight: bold;
}

.mvp-card {
  background: #252525;
  border-radius: 10px;
  padding: 1.5rem;
  text-align: center;
  box-shadow: 0 0 15px rgba(255, 165, 0, 0.6); /* 橙色外阴影 */
  transition: transform 0.3s ease;
}

.mvp-card:hover {
  transform: translateY(-2px);
}

.mvp-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

/* 圆形头像 */
.mvp-avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: linear-gradient(135deg, #ff6b35, #f7931e);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto;
  box-shadow: 0 4px 12px rgba(255, 165, 0, 0.4);
}

.avatar-text {
  font-size: 2.5rem;
  font-weight: bold;
  color: white;
}

.mvp-info {
  text-align: center;
}

.mvp-name {
  margin: 0 0 0.5rem 0;
  font-size: 1.2rem;
  font-weight: bold;
  color: #ffffff;
}

.mvp-team {
  margin: 0 0 0.25rem 0;
  font-size: 0.9rem;
  color: #888888;
}

.mvp-kills {
  margin: 0;
  font-size: 1rem;
  font-weight: bold;
  color: #ff6b35;
}

.no-mvp {
  color: #888888;
  font-size: 0.9rem;
  padding: 1rem;
}

/* 重要信息样式 - 缩短高度 */
.kill-info-section {
  background: #1a1a1a;
  padding: 1.25rem;
  border-radius: 10px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6);
  max-height: calc(50vh - 2rem); /* 缩短高度 */
}

.kill-info-section h2 {
  color: #ffffff;
  margin-bottom: 1.25rem;
  font-size: 1.1rem;
  font-weight: bold;
}

.kill-messages {
  flex: 1;
  overflow-y: auto;
  margin-top: 1rem;
  border: 1px solid #333333;
  border-radius: 10px;
  padding: 1rem;
  background: #252525;
  box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.6);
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

.kill-message-item {
  background: #2d2d2d;
  padding: 0.5rem 0.75rem;
  border-radius: 6px;
  margin-bottom: 0.5rem;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
  transition: all 0.3s;
  border-left: 4px solid #42b883;
}

.kill-message-item:hover {
  background: #333333;
  transform: translateX(2px);
}

.no-messages {
  text-align: center;
  color: #888888;
  padding: 1.5rem;
  font-size: 0.9rem;
}

.message-content {
  margin: 0 0 0.25rem 0;
  font-weight: 500;
  color: #ffffff;
  font-size: 0.9rem;
}

.message-time {
  margin: 0;
  font-size: 0.7rem;
  color: #888888;
  text-align: right;
}

/* 复活功能样式 */
.resurrect-section {
  background: #1a1a1a;
  padding: 1.25rem;
  border-radius: 10px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6);
}

.resurrect-section h2 {
  color: #ffffff;
  margin-bottom: 1.25rem;
  font-size: 1.1rem;
  font-weight: bold;
}

.resurrect-form {
  display: flex;
  gap: 1rem;
  align-items: end;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.resurrect-btn {
  padding: 0.6rem 1.25rem;
  background: #42b883;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s;
  min-height: 36px;
  white-space: nowrap;
  min-width: 90px;
  margin-top: auto;
}

.resurrect-btn:hover:not(:disabled) {
  background: #359d6e;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(66, 184, 131, 0.3);
}

.resurrect-btn:disabled {
  background: #a0d6b4;
  cursor: not-allowed;
  opacity: 0.7;
  transform: none;
  box-shadow: none;
}

.resurrect-message {
  margin-top: 0.8rem;
  padding: 0.8rem 1rem;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 500;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
}

.resurrect-message.success {
  background: #28a745;
  color: #ffffff;
  border-left: 4px solid #218838;
}

.resurrect-message.error {
  background: #dc3545;
  color: #ffffff;
  border-left: 4px solid #c82333;
}

/* 队伍状态样式 */
.team-status-section {
  flex: 1;
  background: #1a1a1a;
  padding: 1.25rem;
  border-radius: 10px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.25rem;
}

.section-header h2 {
  color: #ffffff;
  font-size: 1.1rem;
  font-weight: bold;
  margin: 0;
}

.export-btn {
  padding: 0.4rem 0.8rem;
  background: #6f42c1;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 0.8rem;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.3s;
  white-space: nowrap;
  min-height: 32px;
}

.export-btn:hover {
  background: #5a32a3;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(111, 66, 193, 0.3);
}

.export-btn:active {
  transform: translateY(0);
  box-shadow: 0 1px 4px rgba(111, 66, 193, 0.3);
}

.team-tabs {
  display: flex;
  gap: 0.75rem;
  overflow-x: auto;
  padding-bottom: 0.75rem;
  margin-bottom: 1.5rem;
  border-bottom: 2px solid #333333;
  padding-left: 0.25rem;
}

.team-tabs::-webkit-scrollbar {
  height: 6px;
}

.team-tabs::-webkit-scrollbar-track {
  background: #333333;
  border-radius: 3px;
}

.team-tabs::-webkit-scrollbar-thumb {
  background: #555555;
  border-radius: 3px;
}

.team-tab {
  padding: 0.45rem 1rem;
  background: #2d2d2d;
  border: 1px solid #444444;
  border-radius: 6px 6px 0 0;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.3s;
  font-size: 0.85rem;
  color: #ffffff;
  font-weight: 500;
  min-height: 32px;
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
  box-shadow: 0 2px 6px rgba(66, 184, 131, 0.2);
}

.team-members-list {
  flex: 1;
  overflow-y: auto;
}

.team-info h3 {
  margin: 0 0 0.5rem 0;
  color: #ffffff;
  font-size: 1.1rem;
  font-weight: bold;
}

.team-stats {
  margin: 0;
  color: #888888;
  font-size: 0.8rem;
}

.members-list {
  background: #252525;
  border-radius: 8px;
  padding: 0.75rem;
  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.6);
}

.team-member {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0.8rem;
  margin-bottom: 0.4rem;
  background: #2d2d2d;
  border-radius: 6px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
  transition: all 0.3s;
  border-left: 4px solid transparent;
  min-height: 30px;
}

.team-member:hover {
  background: #333333;
  transform: translateX(2px);
}

.team-member.alive {
  border-left: 4px solid #28a745;
  background: #2a3a31;
}

.team-member.dead {
  border-left: 4px solid #dc3545;
  opacity: 0.7;
  background: #3a2a2a;
}

.member-name {
  font-weight: 500;
  color: #ffffff;
  font-size: 0.9rem;
}

.member-status {
  font-size: 0.7rem;
  padding: 0.25rem 0.65rem;
  border-radius: 12px;
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 0.2px;
  min-width: 65px;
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
  padding: 3rem;
  background: #252525;
  border-radius: 10px;
  font-size: 1.1rem;
  box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.6);
}
</style>