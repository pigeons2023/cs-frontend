import { createRouter, createWebHistory } from 'vue-router';
import Login from '../components/Login.vue';
import Dashboard from '../components/Dashboard.vue';
import AdminDashboard from '../components/AdminDashboard.vue';

const routes = [
  {
    path: '/',
    name: 'Login',
    component: Login,
    meta: {
      title: '登录'
    }
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: Dashboard,
    // 可以在这里添加路由守卫，检查用户是否已登录
    meta: {
      requiresAuth: true,
      title: '玩家控制台'
    }
  },
  {
    path: '/admin_dashboard',
    name: 'AdminDashboard',
    component: AdminDashboard,
    // 可以在这里添加路由守卫，检查管理员是否已登录
    meta: {
      requiresAdminAuth: true,
      title: '管理员控制台'
    }
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

// 路由守卫，检查用户是否已登录
router.beforeEach((to, from, next) => {
  console.log('路由跳转:', from.path, '->', to.path);
  
  // 检查用户登录
  if (to.meta.requiresAuth) {
    const userInfo = localStorage.getItem('userInfo');
    if (userInfo) {
      try {
        const parsedUserInfo = JSON.parse(userInfo);
        if (parsedUserInfo.student_id && parsedUserInfo.secret_key) {
          next();
          return;
        }
      } catch (error) {
        console.error('用户信息解析失败:', error);
      }
      localStorage.removeItem('userInfo');
      next('/');
    } else {
      next('/');
    }
  }
  // 检查管理员登录
  else if (to.meta.requiresAdminAuth) {
    const adminInfo = localStorage.getItem('adminInfo');
    if (adminInfo) {
      try {
        const parsedAdminInfo = JSON.parse(adminInfo);
        if (parsedAdminInfo.id && parsedAdminInfo.secret_key) {
          next();
          return;
        }
      } catch (error) {
        console.error('管理员信息解析失败:', error);
      }
      localStorage.removeItem('adminInfo');
      next('/');
    } else {
      next('/');
    }
  }
  else {
    next();
  }
});

// 路由守卫，更新页面标题
router.afterEach((to) => {
  // 如果路由有标题设置，则更新页面标题
  if (to.meta.title) {
    document.title = to.meta.title;
  } else {
    document.title = 'CS控制台';
  }
});

export default router;
