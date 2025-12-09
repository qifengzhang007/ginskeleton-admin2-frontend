export default {
    name: 'WfApproveDataState',
    // 设计一套工作流引擎需要的数据结构，包含有个工作流所需要的全部必要元素，
    // 工作流设计器只需要不断给数据库进行赋值操作即可
    // 【核心：流程设计器的核心是生成数据的描述结构】 + 定义数据的不同的节点处理函数
    // 1.注册允许审批的页面组件
    // registerComponents: [
    //     {
    //         label:"开发测试工作流审批模拟页面",
    //         value:"button_create_edit",
    //     },
    //     {
    //         label:"空页面请勿选择",
    //         value:"blankPage",
    //     }
    // ],
    // 定义需要审批的表单页面
    defineApproveFormPages:[
        {
            // 业务审批相关都得全部数据状态信息
            // 1.基本信息
            name:"开发测试(按钮-新增页面的审批)",
            code:"button_create_edit",   // 建议指定页面的路径
            loadPage:() => import('@/components/system-setting/button/create_edit.vue'),
            // version:"1.0",  //就工作流版本
            // remark:"用于开发调试",
            // created_at:"",
            // updated_at:"",

            // approveStateData:{},
            // 每个表单在不同的审批节点，根据审批需求，动态处理数据
            // formPageCallFn:(nodeId,handlerData)=>{
            //     // nodeId:当前节点的ID
            //     // handlerData:当前节点的处理数据
            //     console.log("nodeId:",nodeId)
            //     console.log("handlerData:",handlerData)
            // }
        }
    ],

}