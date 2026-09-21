###  项目概述
- 1、项目名称：gin-skeleton-admin2-frontend ，属于 gin-skeleton-admin2 企业项目开发骨架的前端部分。
- 2、项目描述：本项目开发技术组合为 vue3.x + vite8.x+ javascript + elementPlus + pinia + vue-router4.x + axios  + yarn(管理项目依赖包)。
- 3、项目结构介绍：
```code
/
|── index.html    // 单页面应用渲染内容的的根 html ，请勿修改。
|── package.json   // 所有依赖包的清单目录
|── vite.config.mjs    //  vite 配置目录
|── src
|       |── api    //  api 开头的目录内存储的都是后端接口相关的文件
|                └── .....
|       |── assets   // 静态资源目录
|                └── .....
|       |── components    // 页面需要的组件开发、存储目录
|                └── .....
|       |── config   // 配置文件目录
|               └──  index.js
|       |── libs   // 系统基础逻辑需要的函数封装
|                └── .....
|       |── router   // 路由定义目录
|                └── ..... // 默认只集成静态登录路由
|       |── store    // 轻量级全局状态管理，基于pinia。
|                └── .....
|       |── views   // 各种业务视图页面目录
|       |        └── .....// 大部分视图页面直接对应到 /src/components 目录下的组件文件,比较复杂的视图页面会组合  /src/components 目录下的多个组件文件 。
|       |── App.vue   //  vue入口文件
|       |──auto-imports.d.ts    // 自动导入的组件目录清单
|       |──components.d.ts    //  按需导入的组件目录清单

```
-4、本项目已经集成的企业项目开发通用功能，这些功能会支撑起整个项目的运行所需要的底层通用功能支撑：
```code
/
|── src
|       |── api    //  api 开头的目录内存储的都是后端接口相关的文件
|           └── business_rela_wf
|                └── .....  // 存放被流程审批的业务接口文件
|           └── common    // 通用功能接口目录
|                └── .....  // 例如：文件上传接口 
|           └── data-dictionary    // 通用的数据字典目录，必须是与业务无关。
|                └── .....  //  例如省份城市表接口
|           └── report-api    // 业务需要统计数据时相关的报表接口目录
|                └── .....  //
|           └── system-setting    // 系统设置接口目录，该目录存储整套系统最基础、通用的功能接口文件
|                └── auth.js  //权限分配、分析等接口
|                └── button.js  //按钮操作相关的 CURD 接口
|                └── captcha.js  //验证码接口
|       |── components    // 页面需要的组件开发、存储目录
|                └── .....  // 存放被流程审批的业务接口文件
```

 
