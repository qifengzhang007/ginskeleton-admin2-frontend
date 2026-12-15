<template>
  <div>
    <div class="header-banner">
      <div class="header-banner-left">
        <span class="collapse">
          <el-icon>
            <component @click="layoutStore.collapseExpandLeftMenu" :is="layoutStore.layout.leftMenuIsShow ? 'ArrowLeft' : 'ArrowRight'" />
          </el-icon>
        </span>
        <span class="menu-nav">
          {{ aboutTitle }}
        </span>
      </div>

      <div class="header-banner-right">
        <div class="theme-switch">
          <span
              class="theme-block theme-block--black"
              :class="{ 'is-active': themeStore.getTheme === 'black' }"
              title="黑色主题"
              @click="themeStore.setTheme('black')"
          ></span>
          <span
              class="theme-block theme-block--blue"
              :class="{ 'is-active': themeStore.getTheme === 'blue' }"
              title="蓝色主题"
              @click="themeStore.setTheme('blue')"
          ></span>
        </div>
        <img :src="getFullScreenRelaIconPath()" alt="" @click="browserScreenFullEvent()">&nbsp;&nbsp;&nbsp;&nbsp;

        <template v-if="userIsMocStatus">
          <img src="@/assets/images/moc_user.png" width="30px" height="30px" alt="模拟用户头像" />
        </template>
        <template v-else>
          <el-avatar shape="square" fit="fill" style="background-color: white" :size="40" :src="userStore.user.info.fullAvatarUrl" />
        </template>

        <span :style="fMocUserStyle()">{{ userStore.user.info.real_name + userMocSufix }}</span>
        <el-dropdown size="small" @command="handleCommand">
          <span class="el-dropdown-link">
            <el-icon class="el-icon--right">
              <arrow-down id="arrow-down" />
            </el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="about">关于项目</el-dropdown-item>
              <el-dropdown-item divided command="edit">编辑信息</el-dropdown-item>
              <el-dropdown-item divided command="loginOut">退出登录</el-dropdown-item>
              <el-dropdown-item divided command="goOutMocUser" v-if="userIsMocStatus">退出模拟</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

      </div>
    </div>
    <!--引入个人资料编辑组件
        注意：必须放在 .header-banner 容器外，因为 .header-banner 的 line-height: 64px 会被继承到
        Profile 内部的抽屉以及 SelectUser 弹出框，导致弹窗内部(如关键词输入区域)行高变大、布局变形-->
    <Profile :propCreateEdit="curdCreateEdit" />
    <el-dialog v-model="aboutAlert" title="" width="500" :draggable="true" top="15vh" center>
      <div style="font-weight:bold;text-align: center;font-size:14px;margin-bottom: 6px;">
        {{ aboutTitle }}
      </div>
      <div class="about-style">
        {{ aboutContent }}
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { useLayoutStore } from "@/store/system-setting/layout";
import { useMenuStore } from '@/store/system-setting/menu'
import { useTabStore } from '@/store/system-setting/tabs'
import { useRouteStore } from '@/store/system-setting/route'
import { useUserStore } from '@/store/system-setting/user'
import { useThemeStore } from '@/store/system-setting/theme'
import screenfull from 'screenfull'
import { reactive, toRefs } from 'vue'
import { personalInfo } from '@/api/system-setting/user'
import Profile from '@/components/system-setting/user/profile.vue'
import commonFunc from '@/libs/common_func'
import config from '@/config/index'
import { setToken } from '@/libs/util'

export default {
  name: "HeaderBanner",
  components: {
    Profile
  },
  setup() {
    const layoutStore = useLayoutStore()
    const menuStore = useMenuStore()
    const tabsStore = useTabStore()
    const routerStore = useRouteStore()
    const userStore = useUserStore()
    const themeStore = useThemeStore()   // 颜色主题切换
    // console.log("登录后用户信息：", userStore.user)

    const stateData = reactive({
      aboutTitle: config.loginTitle,
      aboutContent: config.release,
      aboutAlert: false,
      fullScreen: {
        Status: 0,
      },
      userIsMocStatus: userStore.getUserMocStatus,
      userMocSufix: "",
      //  修改时，传递给子组件的属性变量，
      curdCreateEdit: {
        isShow: false,
        drawerTitle: '',
        curdFormData: {
          action: '',
          id: 0,
          real_name: '',
          user_name: '',
          pass: '',
          phone: '',
          avatar: '',
          status: 1,
          wf_pre_proxy_user_id: 0,
          wf_proxy_user_id: 0,
          remark: '',
        }
      },
    })

    //模拟用户时添加用户名动态样式
    const fMocUserStyle = () => {
      if (userStore.getUserMocStatus === 1) {
        stateData.userMocSufix = "(模拟中)"
        return {
          display: "inline-block",
          margin: " 10px",
          fontWeight: "bold",
          color: "red"
        }
      } else {
        stateData.userMocSufix = ""
        return {
          display: "inline-block",
          margin: " 10px",
        }
      }
    }


    const handleCommand = (command) => {
      switch (command) {
        case 'about':
          stateData.aboutAlert = true
          break
        case 'goOutMocUser':
          if (stateData.userIsMocStatus) {

            // console.log("退出模拟用户时- 还原 原始用户的token：", userStore.getUserMocUserResourceToken)
            setToken(userStore.getUserMocUserResourceToken)

            userStore.setUserMocStatus(0, "")  // 设置用户处于模拟状态
            window.location.href = config.defaultRoute.loginDefaultRouterName
          }

          break;
        case 'loginOut':
          menuStore.destroyMenuInfo()
          userStore.destroyUserInfo()
          routerStore.getRoute.push('/login')
          // window.location.reload()
          break
        case 'edit':
          personalInfo().then(res => {
            if (res.data.code === 200) {
              stateData.curdCreateEdit.isShow = true
              stateData.curdCreateEdit.drawerTitle = "编辑信息"
              stateData.curdCreateEdit.curdFormData.action = "update"
              stateData.curdCreateEdit.curdFormData = Object.assign({}, res.data.data)
              stateData.curdCreateEdit.curdFormData.pass = '####*****####'  // 密码使用功能掩码代替
              // 上次设置的代理人，使用首次从后台查询到的代理人id
              stateData.curdCreateEdit.curdFormData.wf_pre_proxy_user_id = stateData.curdCreateEdit.curdFormData.wf_proxy_user_id
              console.log("item：", stateData.curdCreateEdit.curdFormData)
            }
          }).catch(errRes => {
            commonFunc.Curd.FailTips("获取个人信息出错：" + errRes.response.data.msg)
          })
          break
      }
    }

    const browserScreenFullEvent = () => {
      if (!screenfull.isEnabled) return
      stateData.fullScreen.Status === 0 ? stateData.fullScreen.Status = 1 : stateData.fullScreen.Status = 0
      stateData.fullScreen.Status ? screenfull.toggle() : screenfull.exit()
    }
    const getFullScreenRelaIconPath = () => {
      return new URL(`../../../assets/images/full-icon-${stateData.fullScreen.Status}.png`, import.meta.url).href
    }

    return {
      ...toRefs(stateData),

      layoutStore,
      tabsStore,
      menuStore,
      userStore,
      themeStore,
      handleCommand,
      browserScreenFullEvent,
      getFullScreenRelaIconPath,
      fMocUserStyle
    }

  }

}
</script>

<style scoped>
.collapse {
  display: inline-block;
  width: 50px;
  padding-top: 4px;
  text-align: center;
  align-items: center;
}

i.el-icon:hover {
  color: #2d8cf0;
}

.header-banner {
  height: 64px;
  line-height: 64px;
  vertical-align: middle;
  border-bottom: #E8E8E8FF 1px solid;
}

.header-banner>div {
  color: #7a7a7c;
}

.header-banner-left {
  display: flex;
  align-items: center;
  float: left;
  width: 80%;
  padding-left: 4px;
}

.menu-nav {
  display: inline-block;
  font-size: 20px;
  color: #3a3a3a;
}

.header-banner-right {
  display: flex;
  float: right;
  width: 18%;
  height: 100%;
  padding-right: 15px;
  vertical-align: middle;
  align-items: center;
  justify-content: flex-end;
}

/* 主题色块切换区：黑色主题/蓝色主题 */
.theme-switch {
  display: inline-block;
  margin-right: 10px;
  flex-shrink: 0;      /* 窗口缩小时禁止被 flex 压缩，避免两个色块换行变形 */
  white-space: nowrap; /* 保证两个色块始终在一行 */
}

.theme-block {
  display: inline-block;
  width: 20px;
  height: 20px;
  vertical-align: middle;
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: 2px;
}

.theme-block--black {
  background-color: #000f2e;
}

.theme-block--blue {
  background-color: #055c96;
  margin-left: 5px;
}

/* 当前生效的主题色块加高亮边框 */
.theme-block.is-active {
  border-color: #409eff;
}

#arrow-down:hover {
  color: #409eff;
}

.el-dialog__header {
  height: 40px !important;
}

.about-style {
  margin-top: 10px;
  font-size: 13px;
  min-height: 100px;
}
</style>