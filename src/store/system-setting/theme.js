import {defineStore} from 'pinia'
import config from '@/config/index'

export const useThemeStore = defineStore(
    {
        id: 'useThemeStore',
        persist: {
            enabled: true,
            strategies: [
                {
                    key: config.dataStore.keyPre + 'useThemeStore',
                    storage: localStorage,
                    paths: ['theme']
                }
            ]
        },
        state: () => {
            return {
                // 当前主题名称，对应 src/styles/theme.css 中 html[data-theme="xxx"] 的 xxx
                theme: 'black',
            }
        },
        getters: {
            getTheme() {
                return this.theme
            },
        },
        actions: {
            /*
            设置主题
            @theme 主题名称：black(黑色主题) | blue(蓝色主题) | 自定义主题名称
             */
            setTheme(theme) {
                this.theme = theme
                this.applyTheme()
            },

            /*
            将当前主题应用到 html 根节点（<html data-theme="xxx">），
            CSS 变量会随之自动切换，页面无需刷新即可生效
             */
            applyTheme() {
                document.documentElement.setAttribute('data-theme', this.theme)
            },
        }
    }
)