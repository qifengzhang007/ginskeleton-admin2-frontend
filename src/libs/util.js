import config from '@/config/index'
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
清除本项目写入的 localStorage（按 keyPre 前缀）
说明：不能使用 window.localStorage.clear()，它会把同源下的所有数据全部清空。
同源判定包含端口，不同端口之间本互不影响，但同一端口下可能部署了其他项目，
按前缀清除可以保证只影响本项目，避免误伤同源下的其他数据。
 */
export const clearProjectLocalStorage = () => {
    const keyPre = config.dataStore.keyPre
    Object.keys(window.localStorage)
        .filter(key => key.startsWith(keyPre))
        .forEach(key => window.localStorage.removeItem(key))
}

/*
清除本项目专属命名的 cookie（按 keyPre 前缀）
说明：cookie 的作用域只到主机(host)、不区分端口，同 IP 不同端口的多个项目
共享同一个 cookie 集合。若像以前那样遍历删除所有 cookie，会把其他端口的
项目登录态一并清除，导致其他项目被动退出登录，因此这里只删除本项目专属
命名的 cookie，不触碰其他项目的 cookie。
 */
export const clearProjectCookie = () => {
    const cookieName = config.dataStore.keyPre + config.dataStore.userTokenKey
    document.cookie = `${cookieName}=;path=/;expires=${new Date(0).toUTCString()}`
    document.cookie = `${cookieName}=;path=/;domain=${document.domain};expires=${new Date(0).toUTCString()}`
}