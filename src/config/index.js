export default {

    /**
     * 后端接口服务MCP 配置项
     * McpNameForApi: gs2-admin-mcp-api
     * 注意：前端必须设置正确的后端接口mcp名称，否则多个项目同时开发，会出现走错项目查询接口的情况。
     */
    Entry: "web",  // 对应后端项目的入口参数，例如：web、api等。
    McpNameForApi: 'gs2-admin-mcp-api',   // 用于ai识别后端接口mcp名称。

    /*
     * @description 配置显示在浏览器标签的title
     */
    loginTitle: '企业项目开发骨架',  // 登陆背景显示的标题
    cmsTitle: '后台管理系统', // 登录后显示的标题
    release: '版本及发布日期: v2.3.00 2026-12-15', // 版本与发布日期
    copyRight: 'Copyright © 2022 www.ginskeleton.com, All rights reserved.',
    loginParams: {
        userName: 'admin',
        pass: 'ginskeleton'
    },

    /*
    *  npm run dev ;
    * npm  run  build:dev   开发调试、以及打包开发环境时有效
    */
    dev: {
        serverIp: 'http://127.0.0.1:22001',   // 服务器ip
        apiPre: 'http://127.0.0.1:22001/admin',   // 接口前缀
        reportServerIp: 'http://127.0.0.1:8049',  //报表系统的ip地址
    },
    /*
    *  npm run build:test  测试环境有效
    */
    test: {
        serverIp: 'http://111.229.104.115:22005',
        apiPre: 'http://111.229.104.115:22005/admin',
        reportServerIp: 'http://127.0.0.1:8049',  //省略表示与前端在同一ip地址
    },
    /*
    *  npm run build  生产环境有效
    */
    pro: {
        serverIp: 'http://111.229.104.115:22001',
        apiPre: 'http://111.229.104.115:22001/admin',
        reportServerIp: 'http://111.229.104.115:22004',  //报表系统的ip地址
    },

    //  ==============↓↓↓   后面的设置基本上无需改动   ↓↓↓======

    /*
    所有的api接口请求超时时间，单位：毫秒
    */
    requestTimeout: 5000,

    /*
     * @description 本地数据存储相关的设置
     */
    dataStore: {
        // 存储cookie、localStorage 时，key 的前缀，
        // 【重要】不同项目必须使用不同的前缀（例如 K1_、K2_...），否则退出登录时按前缀清理本地数据会互相误删，
        // 尤其 cookie 的作用域只到主机(host)、不区分端口，同 IP 不同端口的项目共用同一 cookie 集合。
        keyPre: "K1_",  // 建议不同的项目使用项目编号作为前缀
        userTokenKey: "UserToken",   // 用户登录后token存储在cookie的键
    },

    /*
     * @description 出错设置
     */
    errorSetting: {
        serverNotStartTips: '可能是服务端未启动，请联系管理员',
        noAuthTips: 'Casbin 鉴权未通过，请在后台检查 casbin 设置参数',  // 接口没有授权时的错误提示，需要和后台casbin未通过时的提示一致，否则会显示2条信息，
        tokenExpiredTips: '页面token授权已过期，请重新登陆.',
    },

    /*
     * @description 默认路由设置
     */
    defaultRoute: {
        notLoginDefaultRouterName: 'login',
        loginDefaultRouterName: '/',
    }

}
