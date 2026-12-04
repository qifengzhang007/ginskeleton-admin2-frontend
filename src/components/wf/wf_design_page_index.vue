<template>
  <div ref="rootRef" :style="{ height: bodyHeight }">
    <div class="tableList-area">
      <div class="toolBanner">
        工作流编号/名称:
        <el-input clearable v-model="tableList.searchKeyWords.wf_no_or_name" placeholder="工作流编号或名称"
          class="keyWordsInput" />
        页面名称/编码:
        <el-input clearable v-model="tableList.searchKeyWords.page_name_or_code" placeholder="页面名称或编码"
          class="keyWordsInput" />
        工作流版本:
        <el-input clearable v-model="tableList.searchKeyWords.wf_version" placeholder="工作流版本" class="keyWordsInput" />
        <el-button-group v-if="tableList.buttonGroupIsShow">
          <el-button type="primary" @click="fSearch" icon="Search" v-if="tableList.buttonList.select">查询</el-button>
          <el-button type="success" @click="fCreateEdit('wf_insert')" icon="Plus"
            v-if="tableList.buttonList.insert">创建流程</el-button>
          <el-button type="primary" @click="fCreateEdit('wf_update')" icon="Edit"
            v-if="tableList.buttonList.update">编辑流程</el-button>
          <el-button type="warning" @click="fCreateEdit('wf_copy')" icon="CopyDocument"
            v-if="tableList.buttonList.wf_copy">复制流程</el-button>
          <el-button type="danger" @click="fDelete('delete')" icon="Delete"
            v-if="tableList.buttonList.delete">批量删除</el-button>
        </el-button-group>
      </div>

      <el-table border :highlight-current-row="true" :style="tableList.style" :height="tableList.style.height"
        :data="tableList.data" ref="tableRef" @row-click="fTableRowClick">
        <TableHeader1 />
        <!--    ↓↓↓↓   业务字段  ↓↓↓↓   -->

        <el-table-column prop="wf_no" label="工作流编码" sortable show-overflow-tooltip />
        <el-table-column prop="wf_name" label="工作流名称" sortable show-overflow-tooltip />
        <el-table-column prop="wf_version" label="工作流版本" sortable show-overflow-tooltip />
        <el-table-column prop="page_name" label="页面名称" sortable show-overflow-tooltip />
        <el-table-column prop="page_code" label="页面编码" sortable show-overflow-tooltip />
        <!--     ↑↑↑↑   业务字段  ↑↑↑↑   -->
        <el-table-column prop="status" label="状态" sortable show-overflow-tooltip>
          <template #default="scope">
            <el-tag :type="scope.row.status == 1 ? 'primary' : 'danger'">
              {{ scope.row.status == 1 ? '已发布' : '未发布' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="fk_add_user_name" label="创建人" sortable show-overflow-tooltip />
        <TableHeader2 />
      </el-table>
    </div>
    <div class="paging-area">
      <Paging :propPage="tableList" @fPageCallback="fPageCallback" />

    </div>

    <!--    新增、修改组件： 需要两个必传参数：1.属性变量、2.新增或者修改后的回调函数 -->
    <WfDesignPageCreatedEdit :propWfDesign="propWfDesign" @fSearchCallBack="fSearchCallBack" />
    <!--    删除组件 : 需要两个必传参数：1.属性变量、2.删除后的回调函数  -->
    <DeleteDataDialog :propDelete="curdDelete" @fDeleteCallback="fDeleteCallback" />

  </div>
</template>

<script>
import { useUserStore } from "@/store/system-setting/user";
import commonFunc from '@/libs/common_func'
import { useRouter } from 'vue-router'
import { reactive, toRefs } from 'vue'
import useTableLayout from '@/libs/use_table_layout'
import { show_button, view_button_list } from '@/api/system-setting/auth'
import DeleteDataDialog from '@/components/common/delete_data_dialog.vue'
import Paging from '@/components/common/paging.vue'
import TableHeader1 from '@/components/common/table_header1.vue'
import TableHeader2 from '@/components/common/table_header2.vue'
import { destroy, list, getOne, copy } from '@/api/wf/design'
import WfDesignPageCreatedEdit from './wf_design_page_created_edit.vue'


export default {
  name: "WfDesignPageIndex",
  components: {
    TableHeader1,
    TableHeader2,
    WfDesignPageCreatedEdit,
    DeleteDataDialog,
    Paging,
  },
  setup() {
    const router = useRouter()
    let userStore = useUserStore()

    const stateData = reactive({
      bodyHeight: commonFunc.BodyHeight(),
      tableRef: {},
      tableList: {
        // 查询相关的关键词
        searchKeyWords: {
          wf_no_or_name: '',
          page_name_or_code: '',
          wf_version: '',
          page: 1,
          limit: 20
        },
        total: 0, // 数据总条数
        data: [],
        buttonGroupIsShow: false,
        // 本页面可展示的按钮列表全部先定义
        buttonList: {
          insert: 'insert',
          delete: 'delete',
          update: 'update',
          wf_copy: 'wf_copy',
          select: 'select',
        },
        style: {
          width: '100%',
          height: commonFunc.TableHeight(),
        }
      },
      // wf - 设计器
      propWfDesign: {
        isShow: false,
        drawerTitle: '',
        curdFormData: {
          action: '',
          // 工作流基本信息
          wfBaseInfoSet: {
            id: 0,
            wfNo: '',
            wfName: '',
            wfVersion: '',
            pageName: '',
            pageCode: '',
            wfRemark: '',
            status: 0,
            fkAddUserId: 0,
            fkAddUserName: '',
            wfCreatedTime: '',
            wfUpdatedTime: '',
            isUpdateExecutingWfTpl: 0,// 是否在保存流程时同时更新在途流程模板
          },
          // 工作流节点信息
          wfNodeSet: {},
          // 工作流-流程图相关的节点和连线配置信息
          wfGraph: {}
        },
      },
      // 删除数据时，传递给子组件的属性变量，数据格式如下：
      curdDelete: {
        actionName: '',
        isShow: false,
        ids: '',
        delCounts: 0,
        // ↓↓↓  请求接口后服务端返回的 code 和 msg
        serverResCode: 0,
        serverResMsg: '',
      }
    })

    //界面元素鉴权后显示
    // 页面布局自适应：工具栏小屏换行、表格高度按剩余区域自动重算
    const { rootRef } = useTableLayout(stateData)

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

    // 新增、修改相关
    const fCreateEdit = (action) => {
      stateData.propWfDesign.curdFormData.action = action
      stateData.propWfDesign.curdFormData.wfBaseInfoSet.action = action
      stateData.propWfDesign.drawerTitle = commonFunc.CurdActionName[action]
      switch (action) {
        case 'wf_insert':
          stateData.propWfDesign.curdFormData.wfBaseInfoSet.status = 0
          stateData.propWfDesign.curdFormData.wfBaseInfoSet.isUpdateExecutingWfTpl = 0
          stateData.propWfDesign.curdFormData.wfBaseInfoSet.wfVersion = 'v1'
          stateData.propWfDesign.curdFormData.wfBaseInfoSet.fkAddUserId = userStore.getUserInfo.id
          stateData.propWfDesign.curdFormData.wfBaseInfoSet.fkAddUserName = userStore.getUserInfo.real_name
          stateData.propWfDesign.curdFormData.wfBaseInfoSet.wfCreatedTime = commonFunc.DatetimeFormat()
          stateData.propWfDesign.curdFormData.wfBaseInfoSet.wfUpdatedTime = commonFunc.DatetimeFormat()
          delete stateData.propWfDesign.curdFormData['id']  // 去除新增无关的字段 id
          stateData.propWfDesign.isShow = true
          // console.log("新增时传递的参数：", stateData.propWfDesign.curdFormData)
          break;
        case 'wf_copy':
          const selectedrows = stateData.tableRef.getSelectionRows()
          if (commonFunc.Curd.EditCheck(selectedrows.length === 1)) {
            copy(selectedrows[0].id).then(res => {
              fSearch()
              commonFunc.Curd.SuccessTips("复制成功，请及时修改流程名称与版本号信息")
            }).catch(errResponse => {
              commonFunc.Curd.FailTips("复制失败,联系管理员检查日志.")
            })

          }
          break;
        case 'wf_update':
          const selectedArray = stateData.tableRef.getSelectionRows()
          if (commonFunc.Curd.EditCheck(selectedArray.length === 1)) {
            // 根据id请求接口获取单条数据
            getOne(selectedArray[0].id).then(res => {
              let tmpItem = res.data.data.data // 接口返回的单条完整数据
              stateData.propWfDesign.curdFormData.wfBaseInfoSet.isUpdateExecutingWfTpl = 0
              stateData.propWfDesign.curdFormData.wfBaseInfoSet.id = tmpItem.id
              stateData.propWfDesign.curdFormData.wfBaseInfoSet.wfNo = tmpItem.wf_no
              stateData.propWfDesign.curdFormData.wfBaseInfoSet.wfName = tmpItem.wf_name
              stateData.propWfDesign.curdFormData.wfBaseInfoSet.wfVersion = tmpItem.wf_version
              stateData.propWfDesign.curdFormData.wfBaseInfoSet.pageName = tmpItem.page_name
              stateData.propWfDesign.curdFormData.wfBaseInfoSet.pageCode = tmpItem.page_code
              stateData.propWfDesign.curdFormData.wfBaseInfoSet.wfRemark = tmpItem.remark
              stateData.propWfDesign.curdFormData.wfBaseInfoSet.status = tmpItem.status
              stateData.propWfDesign.curdFormData.wfBaseInfoSet.fkAddUserId = tmpItem.fk_add_user_id
              stateData.propWfDesign.curdFormData.wfBaseInfoSet.fkAddUserName = tmpItem.fk_add_user_name
              stateData.propWfDesign.curdFormData.wfBaseInfoSet.wfCreatedTime = tmpItem.created_at
              stateData.propWfDesign.curdFormData.wfBaseInfoSet.wfUpdatedTime = tmpItem.updated_at
              stateData.propWfDesign.curdFormData.wfGraph = tmpItem.wf_graph
              stateData.propWfDesign.curdFormData.wfNodeSet = tmpItem.wf_nodeset
              stateData.propWfDesign.isShow = true
            }).catch(errResponse => {
              console.log("getOne 函数获取单条数据失败：", errResponse)
            })

            // delete stateData.propWfDesign.curdFormData['created_at']  // 去除更新无关的字段
            // delete stateData.propWfDesign.curdFormData['updated_at']
          } else {
            return
          }
          break;
      }

    }
    const fCreateEditCallback = () => {
      fSearch()
    }

    // 删除之前收集请求参数、弹出对话框
    const fDelete = (action) => {
      const selectedArray = stateData.tableRef.getSelectionRows()
      const resObj = commonFunc.GetArrayColumnConcatVals(selectedArray, 'id')
      if (commonFunc.Curd.DestroyCheckForOneItem(resObj.id.length >= 1)) {
        stateData.curdDelete.actionName = commonFunc.CurdActionName[action]
        stateData.curdDelete.isShow = true
        stateData.curdDelete.ids = resObj.id.toString()
        stateData.curdDelete.delCounts = resObj.id.length
      }
    }
    //请求接口删除数据
    const fDeleteCallback = () => {
      destroy(stateData.curdDelete.ids).then(res => {
        stateData.curdDelete.serverResCode = res.data.code
        stateData.curdDelete.serverResMsg = res.data.msg
        fSearch()

      }).catch(errResponse => {
        stateData.curdDelete.serverResCode = errResponse.response.status
        stateData.curdDelete.serverResMsg = errResponse.response.data.msg
      })
    }

    // 格式化 status 字段
    const fFormatter = (row, column) => {
      return commonFunc.StatusMap[row.status]
    }
    const fTableRowClick = (row, column, event) => {
      stateData.tableRef.toggleRowSelection(row, undefined)
    }

    //自组件查询回调
    const fSearchCallBack = () => {
      fSearch()
    }

    // 导出变量、函数
    return {
      ...toRefs(stateData),
      rootRef,

      fSearch,
      fPageCallback,
      fCreateEdit,
      fCreateEditCallback,
      fDelete,
      fDeleteCallback,
      fFormatter,
      fTableRowClick,
      fSearchCallBack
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
