<template>
  <div id="login-form">
    <el-form ref="loginFormRef" :model="form" :rules="rules" @keydown.enter.native="submitForm(loginFormRef)">
      <el-form-item prop="user_name">
        <el-input v-model="form.user_name" placeholder="请输入用户名">
          <template #prefix>
            <el-icon class="el-input__icon">
              <avatar />
            </el-icon>
          </template>
        </el-input>
      </el-form-item>

      <el-form-item prop="pass">
        <el-input type="password" v-model="form.pass" placeholder="请输入密码" show-password>
          <template #prefix>
            <el-icon class="el-input__icon">
              <key />
            </el-icon>
          </template>
        </el-input>
      </el-form-item>

      <el-form-item prop="captcha_value">
        <el-input v-model="form.captcha_value" placeholder="输入验证码" style="width: 230px">
          <template #prefix>
            <el-icon class="el-input__icon">
              <grid />
            </el-icon>
          </template>
        </el-input>

        <img v-if="captcha.captchaFullUrl && captcha.captchaFullUrl.length > 0" @click="getCaptcha()" @error="handleCaptchaImgError" style="width:130px;height:30px;float:left;margin-left:20px" :src="captcha.captchaFullUrl" alt="获取验证码出错">
      </el-form-item>

      <el-form-item>
        <el-button type="primary" style="width: calc(100%)" @click="submitForm(loginFormRef)">登录</el-button>
      </el-form-item>
      <el-form-item>
        <div id="loginErrTips"> {{ loginErr }}</div>
      </el-form-item>
    </el-form>

  </div>
</template>

<script>
import { login } from '@/api/system-setting/user'
import { getCaptchaInfo } from "@/api/system-setting/captcha"
import config from '@/config/index'
import { reactive, ref, toRefs } from "vue";
import { useRouteStore } from "@/store/system-setting/route";
import { useUserStore } from "@/store/system-setting/user";
import { setToken } from '@/libs/util'
import commonFunc from '@/libs/common_func'
import { useReloadStore } from "@/store/system-setting/reload";

export default {
  name: 'Form',
  components: {},
  setup() {
    let routerStore = useRouteStore()
    let userStore = useUserStore()

    const loginFormRef = ref(null)
    const stateData = reactive({
      captcha: {
        captchaId: "",
        captchaShortUrl: "",
        captchaFullUrl: "",
        captchaRefreshUrl: "",
        captchaTmpRefreshUrl: "",
      },
      form: {
        user_name: config.loginParams.userName,
        pass: config.loginParams.pass,
        captcha_id: "",
        captcha_value: ""
      },
      rules: {
        user_name: [
          { type: 'string', required: true, message: '账户不能为空', trigger: 'blur' }
        ],
        pass: [
          { type: 'string', required: true, message: '密码不能为空', trigger: 'blur' }
        ],
        captcha_value: [
          { type: 'string', required: true, len: 4, message: '验证码不能为空', trigger: 'blur' }
        ]
      },
      loginErr: "",
      captchaLoadFailed: false   // 验证码是否加载失败（失败时显示可点击的重试提示）
    });

    // 延时5秒将错误提示信息消除
    const clearErrTipsMsg = (delaySecond = 5) => {
      setTimeout(() => {
        stateData.loginErr = ""
      }, delaySecond * 2000)
    }

    // 验证码重试状态（指数退避）：第 1 次失败 2s 后重试，第 2 次 4s，第 3 次 8s…… 避免触发后端 60 次/分钟的限流
    const captchaRetry = {
      count: 0,
      max: 5,
      timer: null
    }

    //  获取验证码（isRetry 表示本次是否为自动重试）
    const getCaptcha = (isRetry = false) => {
      // 非重试调用（手动点击、登录失败等主动触发）时，重置退避计数并取消待执行的重试
      if (!isRetry) {
        captchaRetry.count = 0
        if (captchaRetry.timer) {
          clearTimeout(captchaRetry.timer)
          captchaRetry.timer = null
        }
      }
      stateData.captchaLoadFailed = false
      getCaptchaInfo().then(res => {
        if (res.status === 200) {
          stateData.captcha.captchaId = res.data.data.id
          stateData.captcha.captchaShortUrl = res.data.data.img_url
          stateData.captcha.captchaFullUrl = commonFunc.getServerIp() + res.data.data.img_url
          stateData.captcha.captchaRefreshUrl = commonFunc.getServerIp() + res.data.data.refresh
          stateData.form.captcha_id = stateData.captcha.captchaId
          captchaRetry.count = 0   // 获取成功后重置重试计数
        }
      }).catch(errResponse => {
        // 网络层错误（跨域被拦截、后端未启动等）时 errResponse.response 不存在，需判空，否则会抛 TypeError 导致错误提示无法显示
        if (errResponse && errResponse.response && errResponse.response.data && errResponse.response.data.msg) {
          stateData.loginErr = '获取验证码出错：' + errResponse.response.data.msg
        } else if (isRetry) {
          stateData.loginErr = '网络延时,重新获取验证码...'
        }
        stateData.captchaLoadFailed = true
        // 指数退避重试：delay = 2s * 2^count（2s、4s、8s、16s、32s），超过最大次数后停止，等待用户手动点击重试
        if (captchaRetry.count < captchaRetry.max) {
          const delay = 2000 * Math.pow(2, captchaRetry.count)
          captchaRetry.count++
          captchaRetry.timer = setTimeout(() => {
            getCaptcha(true)
          }, delay)
        } else {
          stateData.loginErr = '验证码获取失败，请稍后点击验证码图片重试'
        }
      })
      clearErrTipsMsg()
    }

    // 验证码图片加载失败时（如后端重启导致验证码失效或触发429限流），清空并交给退避重试调度
    // 注意：不能立即调用 getCaptcha()，否则图片持续加载失败会形成无节流的快速循环，把限流越撞越死
    const handleCaptchaImgError = () => {
      stateData.captcha.captchaFullUrl = ""
      stateData.captchaLoadFailed = true
      if (captchaRetry.count < captchaRetry.max && !captchaRetry.timer) {
        const delay = 2000 * Math.pow(2, captchaRetry.count)
        captchaRetry.count++
        captchaRetry.timer = setTimeout(() => {
          captchaRetry.timer = null
          getCaptcha(true)
        }, delay)
      } else if (captchaRetry.count >= captchaRetry.max) {
        stateData.loginErr = '验证码获取失败，请稍后点击验证码图片重试'
        clearErrTipsMsg()
      }
    }

    // 登陆参数、验证码参数一起提交
    const submitForm = (formRef) => {
      formRef.validate((valid) => {
        if (valid) {
          login(stateData.form).then(res => {
            if (res.status === 200 && res.data.code === 200) {
              // 先初始化用户的id和token
              userStore.setUserBaseInfo(res.data.data.id, res.data.data.token)
              setToken(res.data.data.token)
              const reloadStore = useReloadStore()     // 实例化
              reloadStore.reloadRouterMenu(res.data.data.id).then(res => {
                routerStore.getRoute.push(config.defaultRoute.loginDefaultRouterName)
              }).catch(err => {
                console.log(err)
              })
            }
          }).catch(errResponse => {
            console.log(errResponse.response)
            if (errResponse.response.status === 0) {
              stateData.loginErr = '网络错误' + errResponse.message
            } else {
              stateData.loginErr = '登录失败：' + errResponse.response.data.msg
            }
            clearErrTipsMsg()
            getCaptcha()
          })
        } else {
          stateData.loginErr = '账号、密码、验证码 校验失败'
          clearErrTipsMsg()
        }
      })

    }
    getCaptcha()
    return {
      ...toRefs(stateData),
      loginFormRef,
      getCaptcha,
      handleCaptchaImgError,
      submitForm
    }
  }
}
</script>

<style scoped>
#login-form {
  display: inline-block;
  padding: 30px 20px;
  text-align: center;
  width: 420px;
  height: 310px;
  line-height: 310px;
  vertical-align: middle;
  background: #F9F9F9;
  border-radius: 6px;
}

#loginErrTips {
  color: #f13a3a;
}

/* 验证码加载失败时的重试提示，尺寸与原验证码图片保持一致 */
.captcha-load-failed {
  width: 130px;
  height: 30px;
  float: left;
  margin-left: 20px;
  line-height: 30px;
  font-size: 12px;
  color: #f13a3a;
  text-align: center;
  cursor: pointer;
  border: 1px dashed #f13a3a;
  border-radius: 4px;
  box-sizing: border-box;
}
</style>
