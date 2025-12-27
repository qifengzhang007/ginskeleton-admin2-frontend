<template>
    <div class="wf-driver-business-main">
        <el-drawer v-model="propFormPage.isShowForWf" :close-on-click-modal="false" direction="rtl"
            :title="propFormPage.drawerTitle" size="89%" resizable>
            <template #default>
                <!-- 主页面只需要引入相关子组件即可 -->
                <el-tabs v-model="tabsActiveName" @tab-click="fTabsClick">
                    <el-tab-pane label="流程表单" class="tabs-style" name="formPage">
                        <div class="approve-formpage">
                            <ButtonCreateEdit :propCreateEdit="propFormPage" />
                        </div>

                        <GroupPanel title="审批操作" :collapse="true" :groupIsShow="true">
                            <template v-slot:groupContent>
                                <div>
                                    <el-row justify="space-between">
                                        <el-col :span="24">
                                            <el-form-item label="签字意见">
                                                <span style="color: red">*</span>
                                                <el-input clearable type="textarea" v-model="wfApproveIdeas" :rows="5"
                                                    maxlength="512" show-word-limit />
                                            </el-form-item>
                                        </el-col>
                                    </el-row>
                                </div>
                            </template>
                        </GroupPanel>

                    </el-tab-pane>
                    <el-tab-pane label="流程图" class="tabs-style" name="wfGraph">
                        <WfDriverBusinessGraph :propFormPage="propFormPage" />
                    </el-tab-pane>
                    <el-tab-pane label="步骤明细" class="tabs-style" name="wfStepDetail">
                        1.起草
                        2.审批
                        3.完成
                    </el-tab-pane>
                </el-tabs>
            </template>



            <template #footer>
                <div class="drawer-footer">
                    <el-button type="primary" @click="propFormPage.isShow = !propFormPage.isShow"> 工作流操作按钮</el-button>
                </div>
            </template>

        </el-drawer>
    </div>
</template>

<script>
import { reactive, toRefs } from 'vue'
import WfDriverBusinessGraph from './wf_driver_business_graph.vue'
import GroupPanel from '@/components/common/group_panel.vue'
import ButtonCreateEdit from '@/components/system-setting/button/create_edit.vue'

export default {
    name: "WfDriverBusinessMain",
    components: {
        WfDriverBusinessGraph,
        GroupPanel,
        ButtonCreateEdit,
    },
    props: {
        // 流程设计器绑定的表单对象，被每个页面引用以后，相关值是动态的
        propFormPage: Object,
    },
    setup(props, context) {
        const { propFormPage } = toRefs(props)
        propFormPage.value.isShow = propFormPage.value.isShowForWf
        const stateData = reactive({
            tabsActiveName: 'formPage',
            wfApproveIdeas: '',
        })

        const fTabsClick = (tabName, event) => {
            console.log(tabName, event)
        }

        return {
            ...stateData,
            propFormPage,
            fTabsClick
        }
    }
}
</script>

<style scoped>
.wf-driver-business-main {
    display: block;
    margin: 5px 10px;
}

.approve-formpage {
    margin: 0 4px 10px 4px;
    display: block;
    color: #ff0000;
}

:deep(.el-tab-pane) {
    height: 100%;
}

:deep(.el-tab-pane[name="wfGraph"]) {
    height: 100%;
    display: block;
}

.tabs-style>.el-tabs__content {
    display: block;
    border: 1px solid #0d57eb;
    min-height: 600px !important;
}
</style>
