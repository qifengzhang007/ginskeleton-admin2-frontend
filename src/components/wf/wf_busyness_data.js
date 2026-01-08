export default {
    name: 'WfApproveDataState',
    // 1.注册允许审批的页面组件
    defineApproveFormPages: [
        // 依次注册其他需要审批的表单页面(组件)
        {
            name: "开发测试(按钮-新增页面的审批)",
            code: "buttonCreateEdit", // 使用有意义的页面编码即可
            loadPage: () => import('@/components/system-setting/button/create_edit_form.vue'),
        },
        {
            name: "开发测试-002",
            code: "userCreateEdit2",
            loadPage: () => import('@/components/system-setting/user/create_edit.vue'),
        },

    ],

}