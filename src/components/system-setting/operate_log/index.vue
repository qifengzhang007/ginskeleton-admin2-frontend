<template>
    <div ref="rootRef" :style="{ height: bodyHeight }">

        <div class="tableList-area">
            <div class="toolBanner">
                用户名:
                <el-input clearable v-model="tableList.searchKeyWords.user_name" placeholder="关键词" class="keyWordsInput" />
                URL:
                <el-input clearable v-model="tableList.searchKeyWords.url" placeholder="关键词" class="keyWordsInput" />
                操作参数:
                <el-input clearable v-model="tableList.searchKeyWords.params" placeholder="关键词" class="keyWordsInput" />
                响应状态码:
                <el-select v-model="tableList.searchKeyWords.http_status" placeholder="请选择" class="keyWordsInput">
                    <el-option v-for="item in httpStatusList" :key="item.value" :label="item.label" :value="item.value" />
                </el-select>

                <el-button-group v-if="tableList.buttonGroupIsShow">
                    <el-button type="primary" @click="fSearch" icon="Search" v-if="tableList.buttonList.select">查询</el-button>
                </el-button-group>
            </div>

            <el-table border :highlight-current-row="true" :style="tableList.style" :height="tableList.style.height" :data="tableList.data">
                <TableHeader1 />
                <!--    ↓↓↓↓   业务字段  ↓↓↓↓   -->

                <!-- <el-table-column prop="user_id" label="userId" show-overflow-tooltip /> -->
                <el-table-column prop="user_name" label="操作人账号" show-overflow-tooltip width="120" />
                <el-table-column prop="method" label="请求方式" show-overflow-tooltip width="100" />
                <el-table-column prop="path" label="请求路由" show-overflow-tooltip width="180" />
                <el-table-column prop="query_params" label="uri查询参数" show-overflow-tooltip />
                <el-table-column prop="body_params" label="请求体参数" show-overflow-tooltip />
                <el-table-column prop="ip" label="客户端IP" show-overflow-tooltip width="120" />
                <el-table-column prop="user_agent" label="UserAgent" show-overflow-tooltip />
                <el-table-column prop="http_status" label="响应状态码" width="90" show-overflow-tooltip />

                <!--     ↑↑↑↑   业务字段  ↑↑↑↑   -->
                <TableHeader2 />
            </el-table>
        </div>
        <div class="paging-area">
            <Paging :propPage="tableList" @fPageCallback="fPageCallback" />
        </div>

    </div>
</template>

<script>
import commonFunc from '@/libs/common_func'
import { useRouter } from 'vue-router'
import { reactive, toRefs } from 'vue'
import useTableLayout from '@/libs/use_table_layout'
import { list } from '@/api/system-setting/operate_log'
import { show_button, view_button_list } from '@/api/system-setting/auth'
import TableHeader1 from '@/components/common/table_header1.vue'
import TableHeader2 from '@/components/common/table_header2.vue'
import Paging from '@/components/common/paging.vue'

export default {
    name: "OperateLogIndex",
    components: {
        TableHeader1,
        TableHeader2,
        Paging
    },
    setup() {
        const router = useRouter()
        const stateData = reactive({
            bodyHeight: commonFunc.BodyHeight(),
            tableList: {
                // 查询相关的关键词
                searchKeyWords: {
                    real_name: '',
                    url: '',
                    params: '',
                    http_status: '-1',
                    page: 1,
                    limit: 20
                },
                total: 0, // 数据总条数
                data: [],
                buttonGroupIsShow: false,
                // 本页面可展示的按钮列表全部先定义
                buttonList: {
                    select: 'select',
                },
                style: {
                    width: '100%',
                    height: commonFunc.TableHeight(),
                }
            },
            httpStatusList: [
                {
                    label: '全部',
                    value: '-1'
                },
                {
                    label: '200',
                    value: '200'
                },
                {
                    label: '400',
                    value: '400'
                },
                {
                    label: '405',
                    value: '405'
                },
                {
                    label: '404',
                    value: '404'
                }
            ]
        })

        // 页面布局自适应：工具栏小屏换行、表格高度按剩余区域自动重算
        const { rootRef } = useTableLayout(stateData)

        //界面元素鉴权后显示
        const btnElementAuth = () => {
            view_button_list(router.currentRoute.value.meta.id).then(res => {
                show_button(res.data.data, stateData.tableList.buttonList)
                stateData.tableList.buttonGroupIsShow = true
                fSearch()
            }).catch(res => {
            })
        }
        btnElementAuth()

        // 查询相关======================
        const fSearch = () => {
            list(stateData.tableList.searchKeyWords).then(res => {
                stateData.tableList.data = res.data.data.data
                stateData.tableList.total = res.data.data.count
            }).catch(res => {
                stateData.tableList.data = []
                stateData.tableList.total = 0
            })
        }

        // 分页组件回调函数
        const fPageCallback = () => {
            fSearch()
        }

        // 导出变量、函数
        return {
            ...toRefs(stateData),
            rootRef,

            fSearch,
            fPageCallback
        }
    }
}
</script>

<style scoped>
.keyWordsInput {
    width: 150px;
    margin-left: 4px;
    margin-right: 10px;
}
</style>