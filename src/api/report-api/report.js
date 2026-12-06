import commonFunc from '@/libs/common_func'


// 集成的地方三方报表对应的接口可以全部设置在这里
// 一个系统的报表数量总体来讲是有限可控的，因此可以集中、一次性管理
// 关于报表连接安全性问题，提供以下两种方式供参考
// 1.前端可以访问本系统后端的路由地址(加载token校验中间件)，然后代理访问对应的报表真实地址
// 2.直接访问报表系统，token鉴权认证等都通过报表系统和前端对接完成

export default {
    name: 'ReportSet',

    // 列车时刻表
    trainTimetable: {
        reportId: "reportTrainTrainTimetable",   //每个需要使用iframe渲染的报表必须设置唯一的报表id
        reportUrl: commonFunc.getReportServerIp() + "/luck-report/preview?reportPath=db:387150855062818816"
    },

    // 销售样例-数据
    salesSample: {
        reportId: "reportSalesSample",  //每个需要使用iframe渲染的报表必须设置唯一的报表id
        reportUrl: commonFunc.getReportServerIp() + "/luck-report/preview?reportPath=db:387915247639465984"
    }

}
