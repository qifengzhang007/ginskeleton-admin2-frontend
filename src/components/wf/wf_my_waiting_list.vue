<template>
    <div>
        <div class="main-title">
            <el-badge :value="waitListNNum" class="my-badge">
                <span style="float: left;font-size: 15px;">>> 待办流程</span>
            </el-badge>
            <span class="to-wf-center" @click="fClickToCenter">
                更多, 进入流程中心 >>
            </span>
        </div>
        <div>
            <ul>
                <li v-for="(item, index) in waitList" :key="index">
                    <el-badge is-dot :offset="[10, 0]">
                        <span class="wait-item-title" @click="fClickTrace(item)">
                            {{ item.wf_name }} ：{{ item.wf_title }}</span> </el-badge>
                    <br />
                    <span class="wait-item-sub-title">
                        {{ item.wf_sub_title }}
                        &NonBreakingSpace;
                        <template v-if="item.wf_handler_flag === '4'"> <el-tag type="info" size="small">抄送/知会</el-tag></template>
                        <template v-else>
                            <el-tag type="primary" size="small">待处理</el-tag>
                        </template>
                    </span>
                </li>
            </ul>
        </div>
        <!--工作流组件做为子组件，用于控制(操作)表单界面的数据状态-->
        <WfDriverBusinessMain :propFormPage="curdCreateEditForBudget" @fCreateEditCallback="fCreateEditCallback" />
    </div>

</template>
<script>
import { reactive, toRefs, onMounted } from "vue";
import { myWaitList, getOne, setNoticeReaded } from '@/api/wf/manage'
// 导入工作流组件 - 开
import WfDriverBusinessMain from '@/components/wf/wf_driver_business_main.vue'
import { useRouteStore } from "@/store/system-setting/route";

export default {
    name: "MyWfWaitingList",
    components: {
        WfDriverBusinessMain
    },
    props: {
    },
    emits: [],
    setup(props, context) {
        let routerStore = useRouteStore()

        const stateData = reactive({
            waitListNNum: 0,
            waitList: [],
            // 被审批的业务表单数据
            curdCreateEditForBudget: {
                drawerTitle: '',
                isShowForWf: false,  // 表单审批时控制相关的工作流界面是否显示
                curdFormData: {}
            },
        })
        // 点击流程标题跳转流程详情页
        const fClickTrace = (item) => {
            // 单独写一个接口 - 根据业务formPageCode 、 id 查询被审批业务表单的单条数据
            let sendParams = {
                form_page_code: item.page_code,
                form_id_uuid: item.form_id_uuid,
            }
            getOne(sendParams).then(res => {
                if (res.data.code === 200) {
                    stateData.curdCreateEditForBudget.curdFormData = res.data.data.data
                    stateData.curdCreateEditForBudget.curdFormData.action = 'approve'
                    stateData.curdCreateEditForBudget.drawerTitle = '业务审批'
                    stateData.curdCreateEditForBudget.isShowForWf = true

                    // 知会消息设置为已读
                    setNoticeReaded(item.wf_approve_no).then(res => {
                        if (res.data.code === 200) {
                            console.log("知会消息设置为已读成功")
                        }
                    })

                }

            }).catch(errResp => {
                console.log("查询单条数据接口异常：", errResp)
            })
        }
        // 查询待办数据
        const fSearch = () => {
            myWaitList({ page: 1, limit: 50 }).then(res => {
                stateData.waitList = []
                stateData.waitListNNum = res.data.data.data.length
                let counts = 0
                res.data.data.data.forEach(item => {
                    if (item.wf_title !== '') {

                        counts++
                        if (counts <= 12) {
                            stateData.waitList.push(item)
                            // 首页只展示12条数据
                        } else {
                            return
                        }
                    }
                })

                // stateData.waitList = res.data.data.data
            }).catch(errResp => {
                console.log(errResp)
                stateData.waitList = []
                stateData.waitListNNum = 0
            })
        }
        const fCreateEditCallback = () => {
            console.log("首页数据刷新 - 回调")
            fSearch()
        }

        // 进入流程中心菜单
        const fClickToCenter = () => {
            routerStore.getRoute.push('/workflow/wf_center_manage')
        }

        onMounted(() => {
            fSearch()
        })
        return {
            ...toRefs(stateData),
            fClickTrace,
            fSearch,
            fCreateEditCallback,
            fClickToCenter,
        }
    }
}
</script>

<style scoped>
.main-title {
    font-size: 16px;
    color: #414040;
    margin: 22px 10px 4px 10px;
    display: block;
    height: 36px;
    border-bottom: 1px solid #e4e7ed;
}

ul {
    list-style: none;
    margin-left: 10px;
}

li {
    margin-bottom: 10px;
    border-bottom: 1px solid #ecedee;
}

.wait-item-title {
    font-size: 14px;
    color: #088af5;
    cursor: pointer;
    vertical-align: middle;
}

span.wait-item-title:hover {
    color: #27b0ff;
}

.wait-item-sub-title {
    font-size: 12px;
    color: #909399;
    vertical-align: bottom;
}

.to-wf-center {
    float: right;
    color: #088af5;
    text-decoration: underline;
    cursor: pointer;
    font-size: 15px;
}

span.to-wf-center:hover {
    color: #69c3f7;
}

/* 自定义 badge 位置调整 - 覆盖 el-badge 默认的绝对定位偏移 */
:deep(.el-badge__content.is-fixed) {
    top: -2px !important;
    right: 2px !important;
}
</style>
