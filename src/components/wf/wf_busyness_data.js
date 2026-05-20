export default {
    name: 'WfApproveDataState',
    // 1.注册允许审批的页面组件
    defineApproveFormPages: [
        // 依次注册其他需要审批的表单页面(组件)
        // {
        //     name: "预算填报",
        //     code: "budgetCreateEditForm",// 预算填报
        //     loadPage: () => import('@/components/budget/budget_fill_2/create_edit_form.vue'),
        // },
        {
            name: "开发测试-按钮",
            code: "buttonCreateEditForm",
            loadPage: () => import('@/components/system-setting/button/create_edit_drawer_form.vue'),
        },

    ],

}