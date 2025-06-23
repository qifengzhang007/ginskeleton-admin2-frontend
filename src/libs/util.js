import config from '@/config/index'
import {debounce} from 'lodash-es'; // 对象变化监听防抖
/*
这里主要封装一些框架使用的基础功能函数
 */


/*
设置 token
 */
export const setToken = (token) => {
    localStorage.setItem(config.dataStore.keyPre + config.dataStore.userTokenKey, token)
}

/*
获取 token
 */
export const getToken = () => {
    const token = localStorage.getItem(config.dataStore.keyPre + config.dataStore.userTokenKey);
    if (token) return token
    else return false
}


/*
清除所有 localStorage
 */
export const clearLocalStorageAll = () => {
    window.localStorage.clear()
}

/*
清除所有cookies
 */
export const clearCookie = () => {
    const keys = document.cookie.match(/[^ =;]+(?==)/g);
    if (keys) {
        for (let i = keys.length; i--;) {
            document.cookie = keys[i] + '=0;path=/;expires=' + new Date(0).toUTCString();
            document.cookie = keys[i] + '=0;path=/;domain=' + document.domain + ';expires=' + new Date(0).toUTCString();
        }
    }
}

/*
* 对象防抖函数： 一个大对象修改属性后，对于watch函数的深度监听模式来说，会触发多次监听事件，使用该函数可以减少监听函数的触发次数
* @obj 监听的对象
* @fnCallBack 监听函数
* @delay 延迟时间，默认 250 ms
* */
export const fDebounce = (relaObj,fnCallBack,delay = 250) => {
    return debounce(() => {
        fnCallBack(relaObj);
    }, delay);
}