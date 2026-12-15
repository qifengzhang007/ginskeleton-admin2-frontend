export default {
    name: 'WfApproveDataState',
    // 1.注册允许审批的页面组件
    defineApproveFormPages: [
        {
            name: "请假审批-开发测试",
            // code值与业务表单(src/components/business_rela_wf/leave_request_wf/index.vue)中的form_page_code必须一致
            code: "LeaveRequestForm",
            // 加载的组件必须是表单组件/新增界面,用于被审批
            loadPage: () => import('@/components/business_rela_wf/leave_request_wf/create_edit_form.vue'),
        },
        {
            name: "采购合同审批",
            // code值与业务表单(src/components/business_rela_wf/purchase_contract_wf/index.vue)中的form_page_code必须一致
            code: "PurchaseContractForm",
            // 加载的组件必须是表单组件/新增界面,用于被审批
            loadPage: () => import('@/components/business_rela_wf/purchase_contract_wf/create_edit_form.vue'),
        },

    ],

}