<script setup>
import { ref, onMounted, onUnmounted, provide } from 'vue';
import axios from 'axios';

// 创建共享的击杀消息列表
const killMessages = ref([]);
// 创建共享的队伍状态数据
const teamStatus = ref([]);
// 创建定时器引用
let eventSource = null;
let statusTimer = null;

// 提供数据给所有子组件
provide('killMessages', killMessages);
provide('teamStatus', teamStatus);

// 初始化SSE连接和定时获取状态
onMounted(() => {
  startSSE();
  startStatusTimer();
  // 立即获取一次状态，不需要等待30秒
  fetchTeamStatus();
});

// 清理资源
onUnmounted(() => {
  if (eventSource) {
    eventSource.close();
  }
  if (statusTimer) {
    clearInterval(statusTimer);
  }
});

// 开始SSE连接
const startSSE = () => {
  try {
    eventSource = new EventSource('/api/public/sse');
    
    eventSource.onopen = () => {
      console.log('SSE连接已建立');
    };
    
    eventSource.onmessage = (event) => {
      try {
        // 解析JSON格式的消息
        const parsedData = JSON.parse(event.data);
        // 提取message字段，忽略timestamp
        const message = parsedData.message;
        // 添加到消息列表开头
        killMessages.value.unshift({
          id: Date.now(),
          content: message,
          timestamp: new Date()
        });
        // 限制消息数量，只保留最新的20条
        if (killMessages.value.length > 20) {
          killMessages.value.pop();
        }
      } catch (error) {
        console.error('处理SSE消息失败:', error);
        console.error('原始消息:', event.data);
      }
    };
    
    eventSource.onerror = (error) => {
      console.error('SSE连接错误:', error);
      eventSource.close();
      // 尝试重新连接
      setTimeout(startSSE, 5000);
    };
  } catch (error) {
    console.error('建立SSE连接失败:', error);
    // 尝试重新连接
    setTimeout(startSSE, 5000);
  }
};

// 开始定时获取队伍状态
const startStatusTimer = () => {
  // 每30秒获取一次队伍状态
  statusTimer = setInterval(() => {
    fetchTeamStatus();
  }, 30000);
};

// 获取队伍状态
const fetchTeamStatus = async () => {
  try {
    const response = await axios.get('/api/public/status');
    // 处理获取到的数据
    const statusData = response.data;
    // 按队伍分类
    const teams = {};
    
    statusData.forEach(user => {
      const team = user.team || '未分配';
      if (!teams[team]) {
        teams[team] = [];
      }
      teams[team].push(user);
    });
    
    // 将每个队伍的成员按存活状态优先排序
    for (const team in teams) {
      teams[team].sort((a, b) => {
        // 存活的排在前面
        if (a.is_alive && !b.is_alive) return -1;
        if (!a.is_alive && b.is_alive) return 1;
        // 存活状态相同则按学号排序
        return a.student_id - b.student_id;
      });
    }
    
    // 将处理后的数据保存到teamStatus中
    teamStatus.value = Object.entries(teams).map(([teamName, members]) => ({
      teamName,
      members,
      isExpanded: true // 默认展开所有队伍
    }));
    
    console.log('队伍状态更新:', teamStatus.value);
  } catch (error) {
    console.error('获取队伍状态失败:', error);
  }
};
</script>

<template>
  <div class="app-container">
    <router-view />
  </div>
</template>

<style scoped>
.app-container {
  width: 100vw;
  height: 100vh;
  margin: 0;
  padding: 0;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
