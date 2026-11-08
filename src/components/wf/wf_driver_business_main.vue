<template>
  <div class="wf-driver-business-main">
    <el-drawer v-model="propFormPage.isShowForWf" :close-on-click-modal="false" direction="rtl" @close="fClose" :title="propFormPage.drawerTitle + ' - 编号: ' + propFormPage.curdFormData.approve_no" size="89%" resizable>
      <template #default>
        <SeekbarForDrawer />
        <!-- 主页面只需要引入相关子组件即可 -->
        <el-tabs v-model="tabsActiveName" @tab-change="fTabsChange">
          <el-tab-pane label="流程表单" class="tabs-style" name="formPage">
            <div class="approve-formpage">
              <component v-if="propFormPage.curdFormData.form_page_code" :is="propFormPage.curdFormData.form_page_code" ref="createEditFormRef" :propCreateEdit="propFormPage" @fWfApproveHandler="fWfApproveHandler" />
            </div>

            <!-- 水平边距与上方 .approve-formpage(margin: 10px 4px) 保持一致，避免折叠后与业务面板头部错位 -->
            <GroupPanel title="审批操作" :collapse="true" :groupIsShow="true" style="margin: 0 4px 10px;">
              <template v-slot:groupContent>
                <div>
                  <el-row justify="space-between">
                    <el-col :span="24">
                      <el-form-item label="审批意见(快速选择)">
                        <div style="display: block;height: 30px;margin-bottom: 10px;">
                          <el-select v-model="propFormPage.curdFormData.selectedApproveIdeas" placeholder="快速审批意见" style="width: 180px" :class="{ 'wf-approve-ideas-disabled': wfApproveIdeasForbin }" :disabled="wfApproveIdeasForbin" @change="fSelectApproveIdesChange" size="small">
                            <el-option v-for="item in approveIdeasList" :key="item.value" :label="item.label" :value="item.value" />
                          </el-select>
                          <span style="color: red;margin-left: 10px;">*</span>
                        </div>
                        <el-input clearable type="textarea" v-model="propFormPage.curdFormData.approve_ideas" :rows="5" maxlength="1024" show-word-limit :disabled="wfApproveIdeasForbin" />
                      </el-form-item>
                    </el-col>
                  </el-row>

                  <el-row justify="space-between">
                    <el-col :span="wfFinishShowNotifyBtnRelaCol">
                      <el-form-item label="@ 抄送/知会 人员">
                        <el-input-tag v-model="wfMentionUsers" placeholder="请选择用户" tag-type="primary" tag-effect="light" @remove-tag="fRemoveTag">
                          <template #prefix>
                            <el-icon>
                              <Message />
                            </el-icon> </template>
                          <template #suffix>
                            <el-icon @click="fSelectUser(1)">
                              <Search size="25" color="#2984fa" />
                            </el-icon>
                          </template>
                        </el-input-tag>
                      </el-form-item>
                    </el-col>
                    <el-col :span="wfFinishShowNotifyBtnRelaCo2">
                      &NonBreakingSpace; &NonBreakingSpace;
                      <el-button type="primary" v-if="wfFinishShowNotifyBtn" @click="fWfFinishNotify">抄送流程 <el-icon class="el-icon--right">
                          <Position />
                        </el-icon></el-button>
                    </el-col>
                  </el-row>

                </div>
              </template>
            </GroupPanel>

          </el-tab-pane>
          <el-tab-pane label="流程图" class="tabs-style" name="wfGraph">
            <WfDriverBusinessGraph ref="wfDriverBusinessGraphRef" :propFormPage="propFormPage" :selectWfNodeDialogCallback="showSelectWfNodeDialog" />
          </el-tab-pane>
          <el-tab-pane label="审批详情" class="tabs-style" name="wfStepDetail">
            <el-table :data="approveStepHisData" style="width: 100%" size="small" border :span-method="fMergeSpanMethod">
              <el-table-column type="index" label="序号" width="80" align="center" />
              <el-table-column prop="node_title" label="节点名称" width="150">
                <template #default="scope">
                  <template v-if="scope.row.approve_action === '-'">
                    <span style="color:#0d57eb;">{{ scope.row.node_title }}</span>
                    <br>
                    <span style="color:#0d57eb;height: 12px;">当前节点 /&nbsp;
                      {{ scope.row.approve_method_name }}</span>
                  </template>
                  <template v-else>
                    {{ scope.row.node_title }}<br>
                    <span style="color:#acacacff;height: 12px;">
                      {{ scope.row.approve_method_name }}
                    </span>
                  </template>
                </template>
              </el-table-column>
              <el-table-column prop="real_name" label="审核人" width="200">
                <template #default="scope">
                  <template v-if="scope.row.approve_action === '-'">
                    <el-badge is-dot style="margin-top:10px;">
                      <span>{{ scope.row.real_name }}</span>
                      <br>
                      <span style="color:#acacacff;">
                        {{ scope.row.approve_user_info }}
                      </span>
                    </el-badge>
                  </template>
                  <template v-else>
                    <span>{{ scope.row.real_name }}</span>
                    <br>
                    <span style="color:#acacacff;">
                      {{ scope.row.approve_user_info }}
                    </span>
                  </template>
                </template>
              </el-table-column>
              <el-table-column prop="approve_action" label="审核动作" width="150" align="center">
                <template #default="scope">
                  <template v-if="(['wfBack', 'wfBackToStart', 'wfNextAfter', 'wfBeforeNext']).includes(scope.row.approve_action)">
                    <el-tag effect="plain" type="danger" size="small">{{ scope.row.approve_action_name }}</el-tag>
                  </template>
                  <template v-else-if="scope.row.approve_action === '-'">
                    <template v-if="scope.row.wf_status === 999">
                      <el-tag effect="dark" type="danger" size="small">{{ scope.row.approve_action_name }}</el-tag>
                    </template>
                    <template v-else>
                      <el-tag effect="dark" type="primary" size="small">{{ scope.row.approve_action_name }}</el-tag>
                    </template>
                  </template>
                  <template v-else>
                    <el-tag effect="plain" type="primary" size="small">{{ scope.row.approve_action_name }}</el-tag>
                  </template>
                </template>
              </el-table-column>

              <el-table-column prop="approve_ideas" label="审核意见" />
              <el-table-column prop="mention_users" label="抄送/知会">
                <template #default="scope">
                  <span v-for="(user, index) in fParseMentionUsers(scope.row.mention_users)" :key="index" :style="{ color: user.isRead ? '#3386dd' : '#718ca9' }">
                    {{ user.name }}{{ user.isLast ? '' : ', ' }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="created_at" label="开始 / 结束时间" width="360">
                <template #default="scope">
                  <span>{{ scope.row.start_datetime }}&nbsp;——>&nbsp; {{ scope.row.created_at }} </span>
                  <br>
                  <span style="color:#acacacff;height: 12px;">
                    持续时间:&nbsp;&nbsp;{{ fCoastTimeFormat(scope.row.start_datetime, scope.row.created_at) }}</span>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </template>
      <template #footer>
        <div class="drawer-footer">
          <!-- 按钮 v-if 显示控制来源：流程设计器 - 事件设置 - 审批节点按钮权限设置(buttonCtrl/buttonAuthSet) -->
          <template v-if="wfBtnAuthShow.wfBack">
            <el-dropdown split-button type="danger" :disabled="wfBackIsDisabled" trigger="click" @click="fCallEditFunctionBack('wfBack')">
              退回到上一步
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item :disabled="wfRecallIsDisabled" @click="fRecall">撤回流程</el-dropdown-item>
                  <el-dropdown-item v-if="wfBtnAuthShow.fBackToStart" divided :disabled="wfBackToStartDisabled" @click="fBackToStart">退回到发起人</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            &nbsp;&nbsp;
          </template>
          <template v-if="wfBtnAuthShow.wfSave">
            <el-button type="primary" :disabled="wfSaveIsDisabled" @click="fSaveCurStep">
              保&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;存</el-button>
            &nbsp;&nbsp;
          </template>
          <template v-if="wfBtnAuthShow.wfNext">
            <el-dropdown split-button type="primary" :disabled="wfNextIsDisabled" trigger="click" @click="fCallEditFunction('wfNext')">
              提&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;交
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item v-if="wfBtnAuthShow.wfBeforeNext" @click="fSelectUser(2)" :disabled="wfBeforeNextIsDisabled">加签审批(前置)</el-dropdown-item>
                  <el-dropdown-item v-if="wfBtnAuthShow.wfNextAfter" divided :disabled="wfNextIsDisabled" @click="fSelectUser(3)">提交+加签审批(后置)</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            &nbsp;&nbsp;
          </template>
          <el-dropdown trigger="click">
            <el-button type="default">
              更多操作<el-icon class="el-icon--right"><arrow-down /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-if="wfBtnAuthShow.wfBack" :disabled="wfBackBtnCursor === 'not-allowed'" @click="fCallEditFunctionBack('wfBack')">退回上一步</el-dropdown-item>
                <el-dropdown-item :disabled="wfRecallIsDisabled" @click="fRecall">撤回流程</el-dropdown-item>
                <el-dropdown-item v-if="wfBtnAuthShow.fBackToStart" :disabled="wfBackToStartDisabled" @click="fBackToStart">退回发起人</el-dropdown-item>
                <el-dropdown-item v-if="wfBtnAuthShow.wfSave" divided :disabled="wfSaveIsDisabled" @click="fSaveCurStep">保存</el-dropdown-item>
                <el-dropdown-item v-if="wfBtnAuthShow.wfNext" divided :disabled="wfNextIsDisabled" @click="fCallEditFunction('wfNext')">提交</el-dropdown-item>
                <el-dropdown-item v-if="wfBtnAuthShow.wfBeforeNext" :disabled="wfBeforeNextIsDisabled" @click="fSelectUser(2)">加签审批(前置)</el-dropdown-item>
                <el-dropdown-item v-if="wfBtnAuthShow.wfNextAfter" :disabled="wfNextIsDisabled" @click="fSelectUser(3)">提交+加签审批(后置）</el-dropdown-item>
                <el-dropdown-item divided :disabled="!wfFinishShowNotifyBtn" @click="fWfFinishNotify">抄送/知会</el-dropdown-item>
                <el-dropdown-item divided v-if="wfAbortIsShow" @click="fWfAbort">中止流程</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <!-- <el-button type="primary" :disabled="wfBackIsDisabled" @click="fCallEditFunctionBack"> 退回(wfBack)</el-button>
          <el-button type="primary" :disabled="wfRecallIsDisabled" @click="fRecall"> 撤回(wfRecall)</el-button> -->
          <!-- <el-button type="primary" :disabled="wfNextIsDisabled" @click="fCallEditFunction"> 下一步(wfNext)</el-button> -->
          <!-- <el-button type="primary" @click="fGetWfNodes"> 获取Nodes(wfNodes)</el-button> -->
          <!-- <el-button type="primary" @click="fControlNodeEleDynamicShow"> node元素控制</el-button> -->
          <!-- <el-button type="primary" @click="fDebug"> 调试</el-button> -->
        </div>
      </template>
    </el-drawer>
    <!-- <WfLoopSelectNode :propSelect="propSelect" @fWfNodeSelectedCallback="fWfNodeSelectedCallback" /> -->
    <WfLoopSelectNode :propSelect="selectWfNodeDialog" @fWfNodeSelectedCallback="fSelectWfNodeCallback" />
    <!--   引入用户公共组件  -->
    <SelectUser :propSelect="propSelectUser" @fSelectedCallback="fSelectedUserCallback" />
  </div>
</template>

<script>
import { reactive, toRefs, ref, watch, nextTick } from 'vue'
import WfDriverBusinessGraph from './wf_driver_business_graph.vue'
import WfLoopSelectNode from './wf_loop_select_node.vue'
import GroupPanel from '@/components/common/group_panel.vue'
import { getCurStepInfo, WfFinishNotify, WfAbort } from '@/api/wf/approve_action'
import commonFunc from "@/libs/common_func.js";
import { useUserStore } from "@/store/system-setting/user";
import SelectUser from '@/components/common/select_user.vue'
import SeekbarForDrawer from '@/components/common/seekbar_for_drawer.vue'

// 业务表单组件依次导入 - 凡是需要审批的页面，都需要导入组件
import LeaveRequestForm from '@/components/business_rela_wf/leave_request_wf/create_edit_form.vue'
import PurchaseContractForm from '@/components/business_rela_wf/purchase_contract_wf/create_edit_form.vue'

export default {
  name: "WfDriverBusinessMain",
  components: {
    WfDriverBusinessGraph,
    GroupPanel,
    WfLoopSelectNode,
    SelectUser,
    SeekbarForDrawer,
    // 需要审批的页面(组件)，是先导入，后续程序会根据form_page_code对应具体组件，动态加载
    LeaveRequestForm,
    PurchaseContractForm,

  },
  props: {
    // 流程设计器绑定的表单对象，被每个页面引用以后，相关值是动态的
    propFormPage: Object,
  },
  // 流程提交、保存后刷新主界面数据
  emits: ['fCreateEditCallback'],
  setup(props, context) {
    const { propFormPage } = toRefs(props)

    let userStore = useUserStore()
    const createEditFormRef = ref(null)
    const wfDriverBusinessGraphRef = ref(null)

    const stateData = reactive({
      wfRenderNeedData: {},
      tabsActiveName: 'formPage',
      wfApproveIdeas: '',
      wfMentionUsers: [],  // 抄送、知会人员姓名
      wfMentionUserIds: [], // 抄送、知会人员userids
      wfMentionUsersMap: new Map(),
      propSelect: {
        isShow: false,
        title: '请选择流程节点',
        mode: 'more', // more、one
        propWfNodes: [],
      },

      selectWfNodeDialog: {
        isShow: false,
        title: '请选择要退回的节点',
        mode: 'more',
        propWfNodes: [],
        resolve: null
      },

      selectUserForScene: 1, //1=抄送/知会 ; 2 = 加签(前置) ;3 = 加签(后置)
      propSelectUser: {
        isShow: false,
        title: "选择用户",
        mode: 'more'  // 数据选择模式： one=单选（选择后返回的结果只有一条），more(允许选择多条数据)，选择结果是一个数组
      },

      wfApiIsOk: false,   // 工作流接口是否调用正常,如果后端没有任何数据，说明业务表单没有绑定上具体的工作流模板，tab页签切换时禁止渲染流程图
      isGraphRendered: false, // 流程图是否已渲染标志位
      approveStepHisData: [],
      // 审批意见框是否禁止
      wfApproveIdeasForbin: false,
      isSubmitting: false,
      // 工作流是否允许撤回: false=允许撤回，true=禁止撤回
      wfRecallIsDisabled: false,
      // 工作流是否允许下一步(提交)
      wfNextIsDisabled: false,
      // 工作流是否允许上一步(退回)
      wfBackIsDisabled: false,
      // 退回到发起人禁止
      wfBackToStartDisabled: false,
      // 工作流保存是否禁用
      wfSaveIsDisabled: false,
      // 当前步骤信息
      curStepInfo: {},
      // 上一步信息
      prevStepInfo: {},
      //  退回按钮 - 控制禁止时相关样式，默认为蓝色不禁止
      wfBackBtnBgColor: '#eb6565',
      //  退回按钮禁止时的cursor样式
      wfBackBtnCursor: 'pointer',
      // 加签(前置) 是否禁止
      wfBeforeNextIsDisabled: false,
      // wf完成后，才显示流程抄送按钮，默认不显示
      wfFinishShowNotifyBtn: false,
      wfFinishShowNotifyBtnRelaCol: 24,
      wfFinishShowNotifyBtnRelaCo2: 0,
      wfAbortIsShow: false,
      // 流程模板节点按钮权限配置(当前审批节点)：设计器 buttonCtrl 按钮类型 -> 是否显示，默认全部显示
      wfBtnAuthShow: {
        wfBack: true,      // 退回
        wfSave: true,      // 保存
        wfBeforeNext: true, // 加签(前置)
        wfNext: true,      // 提交
        wfNextAfter: true, // 加签(后置)
        fBackToStart: true // 退回发起人
      },
      // 审批意见快速选择列表
      approveIdeasList: [
        {
          label: '同意',
          value: '同意'
        },
        {
          label: '保存',
          value: '保存'
        },
        {
          label: '退回',
          value: '退回'
        },
      ],
      // 已经选择的审批意见
      selectedApproveIdeas: ''
    })

    const fTabsChange = (tabName) => {
      if (stateData.wfApiIsOk && tabName === 'wfGraph') {
        // 判断流程图是否已渲染，避免重复渲染
        // 兜底渲染：首次加载时流程图组件可能尚未挂载而跳过渲染，此时 wfRenderNeedData 已在接口回调中组装完成，直接使用
        if (!stateData.isGraphRendered && wfDriverBusinessGraphRef.value && wfDriverBusinessGraphRef.value.fRenderWfGraph) {
          wfDriverBusinessGraphRef.value.fRenderWfGraph(stateData.wfRenderNeedData)
        } else if (wfDriverBusinessGraphRef.value && wfDriverBusinessGraphRef.value.fResetGraphView) {
          // 流程图渲染发生在隐藏的tab容器中(容器尺寸为0导致图形偏移到可视区外)，
          // 切换到流程图tab后容器才可见，需重算画布尺寸并将图形居中，否则画面空白、需拖动才能看到流程图
          wfDriverBusinessGraphRef.value.fResetGraphView()
        }
      }
    }
    // 1.选择用户 - 
    // @scene ： 1 = 抄送/知会
    // @scene ： 2 = 加签(前置)
    // @scene ： 3 = 加签(后置)
    const fSelectUser = (scene) => {
      propFormPage.value.curdFormData.addition_user_ids = ''
      stateData.selectUserForScene = scene
      if (scene === 2 || scene === 3) {
        // 首先确保审批意见不允许为空
        if (!propFormPage.value.curdFormData.approve_ideas) {
          commonFunc.Curd.FailTips('流程加签时,审批意见不能为空')
          return
        }
      }
      stateData.propSelectUser.isShow = true
    }
    // 用户模块公共对象选择结果回调
    // 水平表格：如果是单选模式（one），返回一行对象类型的数据，如果是多选模式（more），返回一个对象数组
    const fSelectedUserCallback = (rows) => {
      if (!rows || rows.length === 0) {
        return
      }
      // 1=抄送/知会 场景处理业务
      if (stateData.selectUserForScene === 1) {
        rows.forEach(item => {
          stateData.wfMentionUsersMap.set(item.real_name + '(' + item.user_name + ')', item.id)
        })

        for (let item of stateData.wfMentionUsersMap) {
          if (stateData.wfMentionUsers.includes(item[0])) {
            continue
          }
          stateData.wfMentionUsers.push(item[0])
          stateData.wfMentionUserIds.push(item[1])
        }
        propFormPage.value.curdFormData.mention_user_ids = stateData.wfMentionUserIds.join(',')
      } else if (stateData.selectUserForScene === 2) {
        // 2=加签(前置) 场景处理业务
        rows.forEach(item => {
          propFormPage.value.curdFormData.addition_user_ids += item.id + ','
        })
        // 提交加签(前置) 操作
        wfDriverBusinessGraphRef.value.fWfAction('wfBeforeNext')
        wfFinishClosePage()
        // console.log("输出：", propFormPage.value.curdFormData.addition_user_ids)

      } else if (stateData.selectUserForScene === 3) {
        rows.forEach(item => {
          propFormPage.value.curdFormData.addition_user_ids += item.id + ','
        })
        // 提交加签(后置) 操作
        wfDriverBusinessGraphRef.value.fWfAction('wfNextAfter')
        wfFinishClosePage()
      }

    }

    const fRemoveTag = (tagKey) => {
      const val = stateData.wfMentionUsersMap.get(tagKey)
      if (val) {
        stateData.wfMentionUsersMap.delete(tagKey)
      }
      stateData.wfMentionUsers = []
      stateData.wfMentionUserIds = []
      for (let item of stateData.wfMentionUsersMap) {
        stateData.wfMentionUsers.push(item[0])
        stateData.wfMentionUserIds.push(item[1])
      }
      propFormPage.value.curdFormData.mention_user_ids = stateData.wfMentionUserIds.join(',')
    }

    /*
    解析抄送/知会人员字符串
    后台使用", "拼接多个用户，格式如：@系统账号(执行工作流)/未读, @博士002/已读
    按逗号分割后，根据每个用户的状态关键词"已读"判断是否已查阅：
    已读 = 蓝色(#3386dd)，其他(未读等) = 灰色
    */
    const fParseMentionUsers = (mentionUsers) => {
      if (!mentionUsers || typeof mentionUsers !== 'string') {
        return []
      }
      const users = mentionUsers.split(',').map(item => item.trim()).filter(item => item)
      return users.map((item, index) => {
        // 取最后一个"/"后的部分作为状态关键词，避免用户名中恰好包含"已读"字样造成误判
        const lastSlashIdx = item.lastIndexOf('/')
        const statusPart = lastSlashIdx >= 0 ? item.slice(lastSlashIdx + 1).trim() : ''
        return {
          name: item,
          isRead: statusPart.includes('已读'),
          isLast: index === users.length - 1
        }
      })
    }

    /*
    @startTime 开始时间
    @endTime 结束时间
    */
    const fCoastTimeFormat = (startTime, endTime) => {
      // 如果开始时间或结束时间为空，返回空字符串
      if (!startTime || !endTime) {
        return ''
      }

      const start = new Date(startTime)
      const end = new Date(endTime)

      // 如果日期无效，返回空字符串
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return ''
      }

      // 计算时间差（毫秒）
      const diffMs = end.getTime() - start.getTime()
      if (diffMs < 0) {
        return ''
      }

      // 计算天数、小时、分钟、秒
      const diffSeconds = Math.floor(diffMs / 1000)
      const days = Math.floor(diffSeconds / (60 * 60 * 24))
      let remainingSeconds = diffSeconds % (60 * 60 * 24)
      const hours = Math.floor(remainingSeconds / (60 * 60))
      remainingSeconds %= 60 * 60
      const minutes = Math.floor(remainingSeconds / 60)
      const seconds = remainingSeconds % 60

      // 根据条件格式化输出
      let result = ''
      if (days > 0) {
        result += `${days}天${hours}小时${minutes}分钟`
      } else if (hours > 0) {
        result += `${hours}小时${minutes}分钟`
      } else {
        result += `${minutes}分钟`
      }

      return result
    }

    // 监听主组件显示状态，自动渲染流程图
    watch(() => propFormPage.value.isShowForWf, async (newVal) => {
      if (newVal) {
        stateData.wfRenderNeedData = {}
        // 等待 DOM 更新后渲染流程图
        await nextTick()
        let wfParams = {
          approve_no: propFormPage.value.curdFormData.approve_no,
          form_page_code: propFormPage.value.curdFormData.form_page_code,
        }
        getCurStepInfo(wfParams).then(res => {
          stateData.wfFinishShowNotifyBtnRelaCol = 24
          stateData.wfFinishShowNotifyBtnRelaCo2 = 0
          stateData.wfApiIsOk = true
          // 当前步骤信息
          stateData.curStepInfo = res.data.data.data.wf_step_item
          
          console.log("当前步骤信息：", stateData.curStepInfo)

          // 根据流程模板中保存的节点按钮权限配置，控制当前审批界面操作按钮是否显示
          fLoadCurNodeButtonAuth()
          // 只有id=1的账号 + 未完成审批的流程才会显示中止流程按钮
          if (userStore.getUserInfo.id === 1 && stateData.curStepInfo.wf_status === 1) {
            stateData.wfAbortIsShow = true
          }
          // let ItemData = res.data.data.data.wf_step_item
          // console.log("接口获取的流程信息：", ItemData)  //  ItemData.wf_node_type === 'custom-stop' 需要禁止意见填报、各种操作按钮
          // 组装流程审批需要的数据 
          // 1.      //  wf-baseinfo、wf-graph 、wf-node-set
          propFormPage.value.curdFormData.approve_ideas = stateData.curStepInfo.approve_ideas
          // 渲染工作流需要的数据
          stateData.wfRenderNeedData = {
            // 审批节点、连线状态变更参数
            approveNodeLineChangeStatusParams: res.data.data.data.approve_action_params || [],
            wfBaseInfoSet: {
              wf_no: stateData.curStepInfo.wf_no,
              wf_name: stateData.curStepInfo.wf_name,
              wf_version: stateData.curStepInfo.wf_version,
              wf_node_type: stateData.curStepInfo.wf_node_type,
              wf_cur_node_id: stateData.curStepInfo.wf_cur_node_id,
              wf_approve_step_current_id: stateData.curStepInfo.wf_approve_step_current_id, // 当前审批节表的id
              wf_cur_node_title: stateData.curStepInfo.wf_cur_node_title,
              approve_method: stateData.curStepInfo.approve_method,
              approve_method_name: stateData.curStepInfo.approve_method_name,
              wf_approve_no: stateData.curStepInfo.wf_approve_no,
              fk_add_user_id: stateData.curStepInfo.fk_add_user_id,
              fk_add_user_name: stateData.curStepInfo.fk_add_user_name,
              page_code: stateData.curStepInfo.page_code,
              page_name: stateData.curStepInfo.page_name,
              status: stateData.curStepInfo.status,
              remark: stateData.curStepInfo.remark,
              approve_ideas: stateData.curStepInfo.approve_ideas,
              created_at: stateData.curStepInfo.created_at,
              updated_at: stateData.curStepInfo.updated_at,
            },
            wfGraphData: stateData.curStepInfo.wf_graph,
            wfNodeSetData: stateData.curStepInfo.wf_nodeset,
          }
          if (wfDriverBusinessGraphRef.value && wfDriverBusinessGraphRef.value.fRenderWfGraph) {
            wfDriverBusinessGraphRef.value.fRenderWfGraph(stateData.wfRenderNeedData)
            // 标记流程图已渲染
            stateData.isGraphRendered = true
            // 每一次渲染流程图后，都需要控制节点元素的动态显示、编辑性
            fControlNodeEleDynamicShow()
          }

          // 审批历史数据
          stateData.approveStepHisData = res.data.data.data.history_approve_step_detail || []
          // 上一步的审批信息：倒序循环，查找最新一条已完成（wf_status=0）的历史审批步骤
          stateData.prevStepInfo = undefined
          for (let i = stateData.approveStepHisData.length - 1; i >= 0; i--) {
            // 前一步审批信息获取的条件： 已审批 + 审批人=当前登录人
            if (stateData.approveStepHisData[i].wf_status === 0 && userStore.getUserInfo.id === stateData.approveStepHisData[i].fk_approve_user_id) {
              stateData.prevStepInfo = stateData.approveStepHisData[i]
              break
            }
          }
          if (stateData.prevStepInfo) {
            // !（上一步的审批人== 当前登录人），允许撤回
            stateData.wfRecallIsDisabled = !(stateData.prevStepInfo.fk_approve_user_id === userStore.getUserInfo.id)
            if (!stateData.wfRecallIsDisabled) {
              //如果允许撤回，那么退回主按钮就必须可用 - 否则无法点击撤回
              stateData.wfBackIsDisabled = false
            } else {
              stateData.wfBackIsDisabled = true
            }
          } else {
            // 如果 没有上一步的审批记录，那么不允许退回、撤回
            stateData.wfBackIsDisabled = true  //  true 表示不允许退回
            stateData.wfRecallIsDisabled = true  //  true 表示不允许撤回
          }

          // 当前审批人不是登录人，禁止如下操作
          if (stateData.curStepInfo.approve_final_users !== '') {
            // 审批方式：1-单人单审，2-多人单审，3-多人并审，4-多人串审
            if (stateData.curStepInfo.approve_method === 4) {
              let parts = (stateData.curStepInfo.approve_final_users + ",").split(",")
              if (!(parts[0] === ('' + userStore.getUserInfo.id))) {
                // 针对多人串申，第一个人不是当前登录人，那么禁止所有操作
                stateData.wfApproveIdeasForbin = true
                stateData.wfBeforeNextIsDisabled = true
                stateData.wfSaveIsDisabled = true
                stateData.wfBackIsDisabled = true
                stateData.wfBackToStartDisabled = true
                stateData.wfNextIsDisabled = true

                // 串申 - 第一个人不是当前登录人，那么禁止退回按钮
                stateData.wfBackBtnCursor = 'not-allowed'
                // 退回按钮禁止时的css样式- 背景颜色 - 浅红色
                stateData.wfBackBtnBgColor = '#f48f8f'

                if (!stateData.wfRecallIsDisabled) {
                  // 如果撤回没有禁止，那么退回取消禁止，否则撤回按钮无法点击
                  stateData.wfBackIsDisabled = false
                  // 退回按钮禁止时的cursor样式 - not-allowed
                  stateData.wfBackBtnCursor = 'not-allowed'
                  // 退回按钮禁止时的css样式- 背景颜色 - 浅红色
                  stateData.wfBackBtnBgColor = '#f48f8f'
                }
              } else {
                // 串申 - 第一个人是当前登录人，那么允许所有操作
                // 审批意见框允许输入
                stateData.wfApproveIdeasForbin = false
                stateData.wfSaveIsDisabled = false
                stateData.wfBackIsDisabled = false
                stateData.wfBackToStartDisabled = false
                stateData.wfNextIsDisabled = false
                stateData.wfBeforeNextIsDisabled = false
              }
            } else {
              if (("," + stateData.curStepInfo.approve_final_users + ",").indexOf("," + userStore.getUserInfo.id + ",") === -1) {
                // 如果当前审批人中没有登录人 -  很多操作都需要禁止
                stateData.wfSaveIsDisabled = true
                stateData.wfBeforeNextIsDisabled = true
                stateData.wfBackToStartDisabled = true
                stateData.wfBackBtnCursor = 'not-allowed'
                // 退回按钮禁止时的css样式- 背景颜色 - 灰红色
                stateData.wfBackBtnBgColor = '#f48f8f'
                stateData.wfApproveIdeasForbin = true

                stateData.wfNextIsDisabled = true
                stateData.wfBackIsDisabled = true
                //如果允许撤回（当前登录人=上一步审核人），那么退回主按钮就必须可用 - 否则无法点击撤回
                if (!stateData.wfRecallIsDisabled) {
                  // 如果撤回没有禁止，那么退回取消禁止，否则撤回按钮无法点击
                  stateData.wfBackIsDisabled = false
                  // 退回按钮禁止时的cursor样式 - not-allowed
                  stateData.wfBackBtnCursor = 'not-allowed'
                  // 退回按钮禁止时的css样式- 背景颜色 - 浅红色
                  stateData.wfBackBtnBgColor = '#eb6565'
                }
              } else {
                // 如果当前审批人列表中有登录人
                // 审批意见框允许输入
                stateData.wfApproveIdeasForbin = false
                // 保存禁止属性 - 假
                stateData.wfSaveIsDisabled = false
                // 下一步禁止属性 - 假
                stateData.wfNextIsDisabled = false
                // 加签-前置 - 假
                stateData.wfBeforeNextIsDisabled = false
                // 退回到发起人禁止属性 - 假
                stateData.wfBackToStartDisabled = false
                // 退回到发起人禁止属性 - 假
                stateData.wfBackToStartDisabled = false
                // 退回禁止属性 - 假
                stateData.wfBackIsDisabled = false
                // 撤回禁止属性 - 真
                stateData.wfRecallIsDisabled = true
                // 退回按钮禁止时的cursor样式
                stateData.wfBackBtnCursor = 'pointer'
                // 退回按钮 - 恢复默认样式 - 背景颜色 - 红色
                stateData.wfBackBtnBgColor = '#eb6565'

              }
            }
          } else {
            // approve_final_users 为空表示为开始节点
            stateData.wfBackIsDisabled = true
            stateData.wfBackToStartDisabled = true
            stateData.wfNextIsDisabled = false
            // 审批意见框允许输入
            stateData.wfApproveIdeasForbin = false
            // 开始节点 - 允许保存
            stateData.wfSaveIsDisabled = false
            // 加签(前置) 是否禁止
            stateData.wfBeforeNextIsDisabled = true
          }

          // 如果当前流程被终止，那么所有的操作全部被禁止
          if (stateData.curStepInfo.wf_status === 999) {
            stateData.wfBackBtnCursor = 'not-allowed'  // 退回上一步样式禁止
            stateData.wfRecallIsDisabled = true  // 撤回流程禁止
            stateData.wfSaveIsDisabled = true  // 保存禁止
            stateData.wfBackIsDisabled = true  // 退回禁止
            stateData.wfBackToStartDisabled = true  // 退回开始节点禁止
            stateData.wfNextIsDisabled = true  // 下一步禁止
            stateData.wfBeforeNextIsDisabled = true  // 加签(前置) 禁止
            stateData.wfNextIsDisabled = true  // 加签(后置) 禁止
            stateData.wfFinishShowNotifyBtn = false  // 知会、通知 按钮不显示
            stateData.wfAbortIsShow = false  // 中止流程按钮不显示
            return
          }

          // 如果当前流程是结束节点 - 则禁止任何操作
          if (stateData.curStepInfo.wf_node_type === 'custom-stop') {
            // 流程完成后，才显示流程抄送按钮
            stateData.wfFinishShowNotifyBtn = true
            stateData.wfFinishShowNotifyBtnRelaCol = 22
            stateData.wfFinishShowNotifyBtnRelaCo2 = 2
            // 审批意见框禁止输入
            stateData.wfApproveIdeasForbin = true
            propFormPage.value.curdFormData.approve_ideas = '审批已经结束'
            // 撤回禁止
            stateData.wfRecallIsDisabled = true
            // 退回禁止
            stateData.wfBackIsDisabled = true
            // 保存禁止
            stateData.wfSaveIsDisabled = true
            // 下一步禁止
            stateData.wfNextIsDisabled = true
            // 退回按钮 -鼠标样式禁止
            stateData.wfBackBtnCursor = 'not-allowed'
            // 退回按钮 - 背景颜色 - 灰红色
            stateData.wfBackBtnBgColor = '#f48f8f'
            // 退回发起人 - 禁止
            stateData.wfBackToStartDisabled = true
            // 加签-前置 - 禁止
            stateData.wfBeforeNextIsDisabled = true
            // 中止流程禁止
            stateData.wfAbortIsShow = false

          } else if (stateData.curStepInfo.wf_node_type === 'custom-start') {
            // // 撤回禁止
            // stateData.wfRecallIsDisabled = true
            // 退回禁止
            stateData.wfBackIsDisabled = true
            // 退回到发起人禁止
            stateData.wfBackToStartDisabled = true
            // 加签-前置 - 禁止
            stateData.wfBeforeNextIsDisabled = true
            // 退回按钮 -鼠标样式禁止
            stateData.wfBackBtnCursor = 'not-allowed'
            // 退回按钮 - 背景颜色 - 浅蓝色
            stateData.wfBackBtnBgColor = '#f48f8f'
          }

          // 最后处理被干预的流程
          if (stateData.curStepInfo.interv_flag) {
            // 流程被干预，那么只允许保存操作
            stateData.wfSaveIsDisabled = false  // 保存允许
            stateData.wfBackBtnCursor = 'not-allowed'  // 退回上一步样式禁止
            stateData.wfBackBtnBgColor = '#f48f8f'   // 退回按钮 - 背景颜色 - 灰红色
            stateData.wfRecallIsDisabled = true  // 撤回流程禁止
            stateData.wfBackIsDisabled = true  // 退回禁止
            stateData.wfBackToStartDisabled = true  // 退回开始节点禁止
            stateData.wfNextIsDisabled = true  // 下一步禁止
            stateData.wfBeforeNextIsDisabled = true  // 加签(前置) 禁止
            stateData.wfNextIsDisabled = true  // 加签(后置) 禁止
            stateData.wfFinishShowNotifyBtn = false  // 知会、通知 按钮不显示
            stateData.wfAbortIsShow = false  // 中止流程按钮不显示
          }


        }).catch(errResp => {
          stateData.wfApiIsOk = false
          commonFunc.Curd.FailTips('当前业务表单没有绑定任何工作流模板，请首先设计工作流模板，再和业务表单绑定.')
          console.log("获取当前审批节点信息失败：", errResp)
        })

      } else {
        stateData.isGraphRendered = false
        stateData.wfMentionUsers = []
        stateData.wfMentionUsersMap = new Map()
        stateData.wfMentionUserIds = []
      }
    })

    // 流程操作完毕 - 统一关闭页面
    const wfFinishClosePage = () => {
      setTimeout(() => {
        fClose()
      }, 500);
    }

    // 1.下一步：调用子组件的fConfirm函数（业务表单执行curd操作）
    const fCallEditFunction = (wfAction) => {
      if (stateData.isSubmitting) {
        return
      }
      stateData.isSubmitting = true
      if (!propFormPage.value.curdFormData.approve_ideas) {
        commonFunc.Curd.FailTips('审批意见不能为空')
        stateData.isSubmitting = false
        return
      }
      // edit保存前预执行当前节点绑定的js事件(仅前端副作用,不推进流程)，
      // 使js表达式修改的表单字段值能随edit接口一并落库；
      // 预执行是当前节点绑定js的唯一一次真执行(执行结果缓存到驱动类preExecEventResMap)，
      // 正式推进时命中缓存直接回放结果、不再执行js，js副作用(表单赋值、日志等)单次生效
      wfDriverBusinessGraphRef.value.fWfPreExecEvents(wfAction)
      if (createEditFormRef.value && createEditFormRef.value.fConfirm) {
        createEditFormRef.value.fConfirm(wfAction)
      } else {
        console.warn('业务表单页面-不存在或fConfirm函数未定义')
        stateData.isSubmitting = false
      }
    }
    // 2.工作流审批相关函数(业务表单回调工作流主界面的函数 fWfApproveHandler )
    // 当函数 fCallEditFunction 调用成功以后，才会调用本函数，表单界面基本的curd如果失败，是不会触发本函数调用的
    // 主要操作逻辑：
    // 1.节点——设置通过、正在工作中状态
    // 2.连接线——设置已经通过状态、退回状态，不能设置正在通过中(避免引发歧义)
    const fWfApproveHandler = async (wfAction) => {
      await wfDriverBusinessGraphRef.value.fWfAction(wfAction)
      stateData.isSubmitting = false
      // 每一次渲染流程图后，都需要控制节点元素的动态显示、编辑性
      fControlNodeEleDynamicShow()
      // 操作操作完毕 - 关闭弹出页面（由 fClose 统一刷新主界面数据）
      wfFinishClosePage()
    }



    // (退回)上一步：调用子组件的fWfAction函数
    const fCallEditFunctionBack = async (wfAction) => {
      // 多人串申 - 需要严格遵守顺序审核
      if (stateData.curStepInfo.approve_method === 4) {
        let parts = (stateData.curStepInfo.approve_final_users + ",").split(",")
        if (!(parts[0] === ('' + userStore.getUserInfo.id))) {
          // console.log("多人串申- 第一个审批人不是当前登录用户，不能操作")
          return
        }
      } else {
        if (("," + stateData.curStepInfo.approve_final_users + ",").indexOf("," + userStore.getUserInfo.id + ",") === -1) {
          // console.log("当前登录用户不在审批人列表，不能操作")
          return
        }
      }

      if (!propFormPage.value.curdFormData.approve_ideas) {
        commonFunc.Curd.FailTips('审批意见不能为空')
        return
      }
      await wfDriverBusinessGraphRef.value.fWfAction(wfAction)
      // 每一次渲染流程图后，都需要控制节点元素的动态显示、编辑性
      fControlNodeEleDynamicShow()
      // 操作操作完毕 - 关闭弹出页面（由 fClose 统一刷新主界面数据）
      wfFinishClosePage()
    }

    // 展示、选择所有的流程节点信息
    const fGetWfNodes = () => {
      stateData.propSelect.propWfNodes = fSortNodes(wfDriverBusinessGraphRef.value.fGetGraphNodes())
      stateData.propSelect.isShow = true
    }

    // 显示退回节点选择弹窗
    const showSelectWfNodeDialog = (nodes) => {
      return new Promise((resolve) => {
        stateData.selectWfNodeDialog.isShow = true
        stateData.selectWfNodeDialog.propWfNodes = nodes
        stateData.selectWfNodeDialog.mode = 'more'
        stateData.selectWfNodeDialog.resolve = resolve
      })
    }
    //被选中的流程节点-回调处理
    const fWfNodeSelectedCallback = (selectedNode) => {
      if (Array.isArray(selectedNode)) {
        // console.log("选中的节点为array时，说明是多选：", selectedNode)
      } else if (typeof selectedNode === 'object' && selectedNode.lendth >= 1) {
        // console.log("选中的节点为object时，说明是单选：", selectedNode)
      } else {
        // console.log("选中的节点为其他类型：", selectedNode)
      }
    }

    // 退回节点选择弹窗回调
    const fSelectWfNodeCallback = (selectedNodes) => {
      if (stateData.selectWfNodeDialog.resolve) {
        stateData.selectWfNodeDialog.resolve(selectedNodes)
      }
    }
    // 节点排序函数：按照流程流转顺序排列节点
    const fSortNodes = (nodes) => {
      if (!nodes || nodes.length === 0) {
        return []
      }
      const sortedNodes = []
      const nodeMap = new Map()

      nodes.forEach(node => {
        nodeMap.set(node.id, node)
      })
      let startNode = nodes.find(node => node.type === 'custom-start')
      if (!startNode) {
        return nodes
      }
      const nodeQueue = [startNode]
      const visitedNodes = new Set([startNode.id])
      while (nodeQueue.length > 0) {
        const currentNode = nodeQueue.shift()
        const nodeWithTitle = {
          ...currentNode,
          title: currentNode.text ? currentNode.text.value : ''
        }
        sortedNodes.push(nodeWithTitle)
        if (currentNode.properties && currentNode.properties.nodesNext && currentNode.properties.nodesNext.length > 0) {
          currentNode.properties.nodesNext.forEach(nextNodeInfo => {
            const nextNodeId = nextNodeInfo.nodeId

            if (!visitedNodes.has(nextNodeId)) {
              const nextNode = nodeMap.get(nextNodeId)
              if (nextNode) {
                visitedNodes.add(nextNodeId)
                nodeQueue.push(nextNode)
              }
            }
          })
        }
      }
      return sortedNodes
    }

    // 根据流程模板中保存的节点按钮权限配置(buttonAuthSet)，控制当前审批界面对应操作按钮是否显示
    // 设计器保存的 wf_nodeset 中 buttonAuthSet 以 "节点类型+节点id" 为key，按钮权限以数组形式存储
    const fLoadCurNodeButtonAuth = () => {
      // 默认全部按钮显示：未配置按钮权限的历史流程模板，保持原有行为
      stateData.wfBtnAuthShow = {
        wfBack: true,
        wfSave: true,
        wfBeforeNext: true,
        wfNext: true,
        wfNextAfter: true,
        fBackToStart: true
      }
      if (!stateData.curStepInfo.wf_nodeset) {
        return
      }
      try {
        let wfNodesetStr = stateData.curStepInfo.wf_nodeset.replace(/\\t/g, ' ')
        const parsedData = JSON.parse(wfNodesetStr)
        const buttonAuthSetArr = parsedData?.wfNodeSet?.buttonAuthSet
        if (!Array.isArray(buttonAuthSetArr)) {
          return
        }
        // 与设计器存储一致：key = 节点类型 + 节点id
        const buttonAuthMap = new Map(buttonAuthSetArr)
        const curKey = stateData.curStepInfo.wf_node_type + stateData.curStepInfo.wf_cur_node_id
        const curNodeBtnAuth = buttonAuthMap.get(curKey)
        if (Array.isArray(curNodeBtnAuth)) {
          curNodeBtnAuth.forEach(btn => {
            if (btn && btn.type in stateData.wfBtnAuthShow) {
              stateData.wfBtnAuthShow[btn.type] = !!btn.isShow
            }
          })
        }
      } catch (e) {
        // 解析失败时保持全部按钮显示，不影响正常审批操作
        console.log("解析节点按钮权限配置失败：", e)
      }
    }

    // 控制节点元素动态显示、编辑性
    const fControlNodeEleDynamicShow = () => {
      // console.log("当前节点类型：" + wfDriverBusinessGraphRef.value.wfNodeSet.nodeType)
      // console.log("当前节点ID：" + wfDriverBusinessGraphRef.value.wfNodeSet.curSelectedNodeId)
      // console.log("当前节点nodeViewSet：", wfDriverBusinessGraphRef.value.wfNodeSet.nodeViewSet)
      let curNodeId = wfDriverBusinessGraphRef.value.wfNodeSet.nodeType + wfDriverBusinessGraphRef.value.wfNodeSet.curSelectedNodeId
      if (curNodeId && createEditFormRef.value) {
        // 测试调用子组件的fConfirm函数
        let curNodeViewSet = wfDriverBusinessGraphRef.value.wfNodeSet.nodeViewSet.get(curNodeId)
        if (typeof curNodeViewSet === 'object') {
          createEditFormRef.value.formFieldsConfigForWF = Object.assign({}, curNodeViewSet)
          // console.log("以node设置的动态值为准的新值：", createEditFormRef.value.formFieldsConfigForWF)
        }
      }
    }

    // 撤回流程
    const fRecall = async () => {
      await wfDriverBusinessGraphRef.value.fWfAction('wfRecall')
      wfFinishClosePage()
    }

    // 退回到发起人
    const fBackToStart = async () => {
      if (!propFormPage.value.curdFormData.approve_ideas) {
        commonFunc.Curd.FailTips('审批意见不能为空')
        return
      }
      await wfDriverBusinessGraphRef.value.fWfAction('fBackToStart')

      wfFinishClosePage()
    }
    // 中止流程
    const fWfAbort = () => {
      if (stateData.curStepInfo.wf_node_type === 'custom-stop') {
        commonFunc.Curd.FailTips('当前流程已结束，不能中止。')
        return
      }

      let sendParams = {
        wf_approve_cur_step_id: stateData.curStepInfo.wf_approve_step_current_id,
        form_id_uuid: stateData.curStepInfo.form_id_uuid,
        page_code: stateData.curStepInfo.page_code
      }
      // return
      WfAbort(sendParams).then(res => {
        // console.log("中止结果：", res.data)
        if (res.data.code === 200) {
          commonFunc.Curd.SuccessTips('流程终止成功')
          wfFinishClosePage()
        } else {
          commonFunc.Curd.FailTips(res.data.msg || '流程终止失败')
        }
      }).catch(errResp => {
        console.log("中止流程失败：", errResp)
      })
    }


    // 保存当前节点
    const fSaveCurStep = async () => {
      if (!propFormPage.value.curdFormData.approve_ideas) {
        commonFunc.Curd.FailTips('审批意见不能为空')
        return
      }
      // 调用表单确认提交函数 - 保存流程嵌套的表单页面数据
      if (createEditFormRef.value && createEditFormRef.value.fConfirm) {
        createEditFormRef.value.fConfirm('wfSave')
      } else {
        console.warn('业务表单页面 -不存在或fConfirm函数未定义')
      }
    }
    // 工作流完成 - 抄送流程
    const fWfFinishNotify = () => {
      if (propFormPage.value.curdFormData.mention_user_ids === '') {
        commonFunc.Curd.FailTips('抄送人不能为空,请先选择 抄送/知会 人员.')
        return
      }
      let sendParams = {
        wf_approve_no: stateData.curStepInfo.wf_approve_no,
        wf_approve_step_current_id: stateData.curStepInfo.wf_approve_step_current_id,
        wf_node_id: stateData.curStepInfo.wf_cur_node_id,
        mention_user_ids: propFormPage.value.curdFormData.mention_user_ids
      }
      WfFinishNotify(sendParams).then(res => {
        // console.log("抄送结果：", res.data)
        if (res.data.code === 200) {
          commonFunc.Curd.SuccessTips('抄送流程成功')
        } else {
          commonFunc.Curd.FailTips(res.data.msg || '抄送流程失败')
        }
      }).catch(errResp => {
        console.log("抄送流程失败：", errResp)
      })
    }

    const fClose = () => {
      // 守卫：通过 @close 事件二次触发时，isShowForWf 已为 false，跳过以避免重复刷新
      // 仅在抽屉从打开→关闭的第一次调用时执行清理与 emit
      if (!propFormPage.value.isShowForWf) {
        return
      }
      // 关闭弹窗时，中止流程按钮不显示
      stateData.wfAbortIsShow = false
      // 重置节点按钮权限配置为全部显示，避免上一个流程的按钮权限残留到下一个流程
      stateData.wfBtnAuthShow = {
        wfBack: true,
        wfSave: true,
        wfBeforeNext: true,
        wfNext: true,
        wfNextAfter: true,
        fBackToStart: true
      }
      // 流程完成后，才显示流程抄送按钮，默认不显示
      stateData.isSubmitting = false
      stateData.wfFinishShowNotifyBtn = false
      stateData.wfFinishShowNotifyBtnRelaCol = 24
      stateData.wfFinishShowNotifyBtnRelaCo2 = 0
      // 加签(前置) 是否禁止 - 否
      stateData.wfBeforeNextIsDisabled = false
      // 清理节点状态变更参数（关闭弹窗时，重置节点状态），在下下层组件清理逻辑是相关的请求结束后，
      // 但是如果点击了查看等操作，就会残留上次的预览状态信息
      wfDriverBusinessGraphRef.value.wfNodeSet.nodeLineChangeParams = []
      // 业务表单字段重置
      commonFunc.objInit(propFormPage.value.curdFormData)
      propFormPage.value.isShowForWf = false
      // 流程追踪页面-被关闭，也刷新主页面-让已读消息消失
      context.emit('fCreateEditCallback')
    }
    // 表格行数据相同 - 合并（根据 node_title 字段值进行合并）
    const fMergeSpanMethod = ({ row, column, rowIndex, columnIndex }) => {
      // 只对第二列（node_title 列，columnIndex === 1）进行合并处理
      if (columnIndex !== 1) {
        return {
          rowspan: 1,
          colspan: 1
        }
      }

      const data = stateData.approveStepHisData
      if (!data || data.length === 0) {
        return {
          rowspan: 1,
          colspan: 1
        }
      }

      const currentValue = row.node_title

      // 第一行：直接判断是否与下一行相同
      if (rowIndex === 0) {
        let rowspan = 1
        for (let i = 1; i < data.length; i++) {
          if (data[i].node_title === currentValue) {
            rowspan++
          } else {
            break
          }
        }
        return {
          rowspan: rowspan,
          colspan: 1
        }
      }

      // 非第一行：判断是否与上一行相同
      const prevValue = data[rowIndex - 1].node_title

      if (currentValue === prevValue) {
        // 与上一行相同，不显示（被上一行合并）
        return {
          rowspan: 0,
          colspan: 0
        }
      } else {
        // 与上一行不同，计算后续有多少行相同
        let rowspan = 1
        for (let i = rowIndex + 1; i < data.length; i++) {
          if (data[i].node_title === currentValue) {
            rowspan++
          } else {
            break
          }
        }
        return {
          rowspan: rowspan,
          colspan: 1
        }
      }
    }

    const fSelectApproveIdesChange = (item) => {
      const currentIdeas = propFormPage.value.curdFormData.approve_ideas
      // 已存在自定义审批意见(长度>5)时，需用户确认后才能覆盖
      if (currentIdeas && currentIdeas.length > 5) {
        ElMessageBox.confirm('已经存在自定义审批意见，是否覆盖？', '提示', {
          confirmButtonText: '确认',
          cancelButtonText: '取消',
          type: 'warning',
        }).then(() => {
          propFormPage.value.curdFormData.approve_ideas = item
        }).catch(() => {
          // 用户取消，不覆盖已有的自定义审批意见
        })
      } else {
        propFormPage.value.curdFormData.approve_ideas = item
      }
    }

    // 调试函数
    const fDebug = () => {
      // console.log("流程图组件变量-wfNodeSet：", wfDriverBusinessGraphRef.value.wfNodeSet)
    }

    return {
      ...toRefs(stateData),
      createEditFormRef,  // 返回ref引用
      wfDriverBusinessGraphRef,  // 返回ref引用
      propFormPage,
      fTabsChange,
      fCallEditFunctionBack,
      fCallEditFunction,
      fSaveCurStep,
      fRecall,
      fBackToStart,
      fWfApproveHandler,
      fGetWfNodes,
      fWfNodeSelectedCallback,
      fSelectWfNodeCallback,
      fControlNodeEleDynamicShow,
      showSelectWfNodeDialog,
      fDebug,
      fSelectUser,
      fSelectedUserCallback,
      fRemoveTag,
      fCoastTimeFormat,
      fParseMentionUsers,
      fClose,
      fMergeSpanMethod,
      fWfFinishNotify,
      fWfAbort,
      fSelectApproveIdesChange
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
  margin: 10px 4px 10px 4px;
  display: block;
}

:deep(.el-tab-pane) {
  height: 100%;
}

:deep(.el-tab-pane[name="wfGraph"]) {
  height: 100%;
  display: block;
}

:deep(div.is-top) {
  margin: 0 !important;
}

.tabs-style>.el-tabs__content {
  display: block;
  border: 1px solid #0d57eb;
  min-height: 600px !important;
}

div.el-drawer__footer,
.drawer-footer {
  text-align: center !important;
}

.wait-approve {
  margin-top: 8px;
  margin-right: 40px;
}

:deep(.el-table .cell) {
  line-height: 16px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
}

:deep(.el-dropdown:first-child button:first-child) {
  background-color: v-bind('wfBackBtnBgColor');
  cursor: v-bind('wfBackBtnCursor');
}

/* 审批意见禁止时 - select 主框背景色为浅灰色
   全局 index.css 中 .el-select__wrapper.is-disabled 用了 !important 强制白色，此处需更高优先级覆盖 */
:deep(.wf-approve-ideas-disabled .el-select__wrapper.is-disabled) {
  background-color: #e4e7ed !important;
}
</style>