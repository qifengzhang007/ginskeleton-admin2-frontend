import { defineStore } from 'pinia'
import commonFunc from '@/libs/common_func'
import { clearProjectCookie, clearProjectLocalStorage } from '@/libs/util'
import { useTabStore } from '@/store/system-setting/tabs'
import config from '@/config/index'

export const useUserStore = defineStore(
    {
        id: 'useUserStore',
        persist: {
            enabled: true,
            strategies: [
                {
                    key: config.dataStore.keyPre + 'useUserStore',
                    storage: localStorage,
                    paths: ['user'] // 设置需要持久存储的键名
                }
            ]
        },
        state: () => {
            return {
                user: {
                    info: {
                        id: 0,
                        user_name: '',
                        real_name: '',
                        avatar: '',
                        fullAvatarUrl: '',
                        login_times: 0,
                        phone: '',
                        fk_auth_organization_post_uuid: '',
                        fk_auth_organization_post_name: '',
                        is_moc_status: 0,  // 是否处于模拟状态
                        mocUserResourceToken: '',  // 模拟别的用户时，原始用户的token
                    },
                    token: {
                        isValid: false,
                        val: "",
                    }
                },
            }
        },
        getters: {
            getUserInfo() {
                return this.user.info
            },
            /*
            * 获取用户是否处于模拟状态
            * */
            getUserMocStatus() {
                return this.user.info.is_moc_status
            },
            /*
             * 获取用户是否处于模拟状态
             * */
            getUserMocUserResourceToken() {
                return this.user.info.mocUserResourceToken
            },
        },
        actions: {
            /*
            登陆成功初始化一下用户最基本信息
             */
            setUserBaseInfo(userId, token) {
                this.user.info.id = userId
                this.user.token.val = token
                this.user.token.isValid = true
            },

            /**
             * 设置用户的完整信息
             * @param userInfo
             */
            setUserInfo(userInfo) {
                this.user.info.id = userInfo.id
                this.user.info.user_name = userInfo.user_name
                this.user.info.real_name = userInfo.real_name
                this.user.info.fk_auth_organization_post_uuid = userInfo.fr_auth_organization_post_id
                this.user.info.fk_auth_organization_post_name = userInfo.organization_post_name
                this.user.info.avatar = userInfo.avatar
                this.user.info.fullAvatarUrl = commonFunc.getServerIp() + userInfo.avatar
                this.user.info.phone = userInfo.phone
                this.user.info.login_times = userInfo.login_times
                this.user.token.isValid = true
                this.user.token.val = userInfo.token
            },

            /*
            退出登陆时需要销毁的对象，可以全部集群在这里调用去销毁
             */
            destroyUserInfo() {
                clearProjectCookie()
                clearProjectLocalStorage()
                commonFunc.objInit(this.user)
                useTabStore().destroy()
            },
            /*
            * 设置主动模拟者的状态：模拟中，记录原始用户的token
            * 只有模拟用户时需要设置，普通用户不需要设置 
            * */
            setUserMocStatus(status, resourceToken) {
                this.user.info.is_moc_status = status
                this.user.info.mocUserResourceToken = resourceToken
            }
        }
    }
)