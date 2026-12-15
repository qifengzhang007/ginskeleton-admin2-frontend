<template>
  <el-dialog v-model="propIntervention.isShow" :title="propIntervention.title" width="80%" draggable top="8vh" @close="fClose">
    <template #header>
      <div>
        <el-icon>
          <Position color="#606060FF" />
        </el-icon>
        {{ propIntervention.title }}
      </div>
    </template>

    <!-- 待干预流程概要信息 -->
    <div class="wf-summary" v-if="stepsList.length > 0">
      <span>流程标题：{{ stepsList[0].wf_title }}（{{ stepsList[0].wf_sub_title }}）</span>
      <span>审批编号：{{ stepsList[0].wf_approve_no }}</span>
      <span>流程版本：{{ stepsList[0].wf_version }}</span>
    </div>

    <div class="intervention-container">
      <!-- 左侧：所有审批步骤(占比80%)，供选择跳转的目标节点 -->
      <div class="left-panel">
        <!-- <div class="panel-title">审批步骤（请选择需要跳转的目标节点）</div> -->
        <el-table :data="stepsList" border highlight-current-row height="430" style="width: 100%" @row-click="fSelectStep">
          <el-table-column label="" width="55" align="center">
            <template #default="scope">
              <el-radio :model-value="targetStepId" :value="scope.row.id" @click="fSelectStep(scope.row)">&nbsp;</el-radio>
            </template>
          </el-table-column>
          <el-table-column prop="wf_cur_node_title" label="节点标题" show-overflow-tooltip min-width="100" align="center" />
          <el-table-column prop="wf_node_type" label="节点类型" width="100" align="center">
            <template #default="scope">
              {{ nodeTypeMap[scope.row.wf_node_type] || scope.row.wf_node_type }}
            </template>
          </el-table-column>
          <el-table-column prop="approve_method" label="审批方式" width="130" align="center">
            <template #default="scope">
              <!-- 审批方式可修改，干预后按选定的审批方式执行：1-单人单审，2-多人单审，3-多人并审，4-多人串审 -->
              <el-select v-model="scope.row.approve_method" size="small">
                <el-option label="单人单审" :value="1" />
                <el-option label="多人单审" :value="2" />
                <el-option label="多人并审" :value="3" />
                <el-option label="多人串审" :value="4" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column prop="approve_final_users_real_name" label="节点审批人" show-overflow-tooltip min-width="120" align="center" />
          <el-table-column prop="status" label="步骤状态" width="100" align="center">
            <template #default="scope">
              <el-tag v-if="scope.row.status === 1" type="warning">当前节点</el-tag>
              <el-tag v-else type="info">已审批</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="updated_at" label="更新时间" width="160" align="center" />
        </el-table>
      </div>

      <!-- 右侧：目标节点的审批人(占比20%)，供筛选指定审批人、修改审批状态 -->
      <div class="right-panel">
        <div class="panel-title">
          <span>干预后的目标节点</span>
          <!-- 干预参数：是否删除历史审批步骤信息 -->
          <el-checkbox v-model="isDleeteHistory" size="small" class="delete-history-checkbox">删除历史审批步骤</el-checkbox>
        </div>
        <div class="join-users-area">
          <!-- 占位提示：DOM 常驻，仅文案与可见性变化(v-show 不销毁组件)，避免界面硬切换 -->
          <div v-show="joinUsersList.length === 0" class="join-users-placeholder">{{ placeholderText }}</div>
          <!-- 用户列表：容器结构固定，只有数据在变化 -->
          <div class="join-users-list">
            <!-- 一级行：审批节点标题(分组头，相同标题只显示一次) -->
            <div class="join-group-header" v-if="joinUsersList.length > 0">
              <el-icon color="#409EFF">
                <Position />
              </el-icon>
              <span class="group-title">{{ targetStepTitle }}</span>
              <span class="group-count">共 {{ joinUsersList.length }} 名审批人</span>
            </div>
            <!-- 二级行：该节点标题下的审批人列表 -->
            <div v-for="user in joinUsersList" :key="user.id" class="join-user-item">
              <el-checkbox v-model="user.checked" />
              <div class="user-info">
                <div class="user-name">{{ user.real_name }}</div>
                <div class="user-account">{{ user.user_name }} · 优先级 {{ user.wf_priority }}</div>
              </div>
              <el-select v-model="user.status" size="small" class="user-status-select">
                <!-- 审批人表 status 语义：0=待审批(未审核)，1=已审批(与步骤表相反) -->
                <el-option label="待审批" :value="0" />
                <el-option label="已审批" :value="1" />
              </el-select>
            </div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div style="color: red;text-align: center;margin-bottom: 16px;">
        <span>特别提示：流程干预的目的是修复个别审批步骤中极小的小问题，干预(跳转) ——> 保存 后，请继续跳转到原始节点，恢复流程状态!</span>
      </div>
      <div class="dialog-footer">
        <el-button @click="fClose">取 消</el-button>
        <el-button type="primary" icon="Check" @click="fConfirm">确认干预</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script>
import { computed, reactive, toRefs, watch } from 'vue'
import commonFunc from '@/libs/common_func'
import { getAllStepsInfo, getAllStepsRelaJoinUsers, interventionConfirm } from '@/api/wf/manage'

export default {
  name: "WfManageIntervention",
  props: {
    // 属性名必须固定为： propIntervention
    propIntervention: Object,  // { isShow: false, title: '流程干预(节点跳转)', wfApproveNo: '', isDleeteHistory: false,  // 是否删除历史步骤信息 }
  },
  emits: ['fInterventionCallback'],
  setup(props, context) {
    const { propIntervention } = toRefs(props)

    const stateData = reactive({
      // 左侧：当前流程的所有审批步骤列表
      stepsList: [],
      // 用户选中的目标跳转步骤 id
      targetStepId: null,
      // 右侧：目标步骤对应的审批人列表
      joinUsersList: [],
      // 审批人数据加载中标志(仅驱动占位文案变化，不做界面结构切换)
      joinUsersLoading: false,
      // 审批人加载请求序号：快速切换步骤时丢弃过期响应，防止旧数据覆盖新数据
      loadSeq: 0,
      // 干预参数：干预后是否删除历史审批步骤信息
      isDleeteHistory: false,
    })

    // 节点类型中文映射
    const nodeTypeMap = {
      'custom-start': '发起节点',
      'custom-approve': '审批节点',
      'custom-merge': '合并节点',
      'custom-stop': '结束节点',
    }

    // 重置数据(注意：loadSeq 单调递增、不重置，确保重置前发出的旧响应因序号落后被全部丢弃)
    const fResetData = () => {
      stateData.stepsList = []
      stateData.targetStepId = null
      stateData.joinUsersList = []
      stateData.joinUsersLoading = false
      stateData.isDleeteHistory = false
    }

    // 查询当前流程的所有审批步骤
    const fLoadSteps = () => {
      getAllStepsInfo(propIntervention.value.wfApproveNo).then(res => {
        if (res.data.code === 200) {
          stateData.stepsList = res.data.data.data
        } else {
          stateData.stepsList = []
        }
      }).catch(errResp => {
        console.log('查询流程审批步骤信息异常：', errResp)
        stateData.stepsList = []
      })
    }

    // 选中目标跳转步骤 - 查询该步骤的审批人信息
    const fSelectStep = (row) => {
      if (stateData.targetStepId === row.id) return  // 已选中，无需重复加载
      stateData.targetStepId = row.id
      // 不清空旧数据，保留展示，待新数据返回后整体替换，避免中间空态造成界面硬切换
      fLoadJoinUsers(row.id)
    }

    // 查询目标步骤的审批人列表
    const fLoadJoinUsers = (wfStepId) => {
      const seq = ++stateData.loadSeq
      stateData.joinUsersLoading = true
      getAllStepsRelaJoinUsers(wfStepId).then(res => {
        if (seq !== stateData.loadSeq) return  // 过期响应，丢弃
        if (res.data.code === 200) {
          // checked 默认全部勾选(允许用户取消勾选实现筛选)，status 默认取接口返回值，允许用户修改
          stateData.joinUsersList = res.data.data.data.map(item => {
            return { ...item, checked: true }
          })
        } else {
          stateData.joinUsersList = []
        }
      }).catch(errResp => {
        if (seq !== stateData.loadSeq) return  // 过期响应，丢弃
        console.log('查询步骤审批人信息异常：', errResp)
        stateData.joinUsersList = []
      }).finally(() => {
        if (seq === stateData.loadSeq) stateData.joinUsersLoading = false
      })
    }

    // 右侧占位提示文案(结构不变，仅文字变化)
    const placeholderText = computed(() => {
      if (!stateData.targetStepId) return '请先在左侧选择目标审批步骤'
      if (stateData.joinUsersLoading) return '正在加载审批人信息...'
      return '当前步骤无审批人信息'
    })

    // 当前选中的目标审批步骤标题(展示在右侧审批人姓名前面)
    const targetStepTitle = computed(() => {
      const step = stateData.stepsList.find(item => item.id === stateData.targetStepId)
      return step ? step.wf_cur_node_title : ''
    })

    // 确认干预 - 收集参数(测试阶段仅控制台输出，联调时再对接后端确认干预接口)
    const fConfirm = () => {
      if (!stateData.targetStepId) {
        commonFunc.Curd.FailTips('请先在左侧选择需要跳转的目标审批步骤')
        return
      }
      const checkedUsers = stateData.joinUsersList.filter(item => item.checked)
      if (checkedUsers.length === 0) {
        commonFunc.Curd.FailTips('请至少勾选一名审批人')
        return
      }
      // 严谨性校验：勾选的审批人中必须至少有一人状态为待审批(0)，否则干预后流程将没有可审批的人，导致流程卡死
      if (!checkedUsers.some(item => item.status === 0)) {
        commonFunc.Curd.FailTips('必须至少保留一名审批人的状态为「待审批」，否则流程干预后将没有审批人')
        return
      }
      // 当前选中的目标步骤行数据(含用户可能修改过的审批方式)
      const targetStep = stateData.stepsList.find(item => item.id === stateData.targetStepId)
      const sendParams = {
        target_step_id: stateData.targetStepId,
        approve_method: targetStep.approve_method,
        is_delete_history: stateData.isDleeteHistory ? 1 : 0,  // 是否删除历史审批步骤信息
        join_approve_users_id: checkedUsers.map(item => {
          return { user_id: item.fk_join_users_id, status: item.status }
        }),
      }
      // 调用后端流程干预确认接口
      interventionConfirm(sendParams).then(res => {
        if (res.data.code === 200) {
          commonFunc.Curd.SuccessTips('流程干预成功')
          fClose()
          context.emit('fInterventionCallback')  // 通知父组件刷新流程列表
        } else {
          commonFunc.Curd.FailTips(res.data.msg || '流程干预失败')
        }
      }).catch(errResp => {
        console.log('流程干预确认接口异常：', errResp)
      })
    }

    const fClose = () => {
      propIntervention.value.isShow = false
    }

    // 弹窗打开时加载当前流程的所有审批步骤
    watch(() => propIntervention.value.isShow, (newVal) => {
      if (newVal) {
        fResetData()
        fLoadSteps()
      }
    })

    return {
      ...toRefs(stateData),
      propIntervention,
      nodeTypeMap,
      placeholderText,
      targetStepTitle,
      fSelectStep,
      fConfirm,
      fClose,
    }
  }
}
</script>

<style scoped>
.wf-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  margin-bottom: 10px;
  padding: 8px 12px;
  background: #f5f7fa;
  border-radius: 4px;
  font-size: 13px;
  font-weight: bold;
  color:rgb(41, 41, 41)
}

.intervention-container {
  display: flex;
  gap: 12px;
}

.left-panel {
  width: 70%;
  min-width: 0;
}

.right-panel {
  flex: 1;
  min-width: 0;
}

.panel-title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-weight: bold;
  color: #5e5e5f;
}

/* 复选框文字显示为红色 */
.delete-history-checkbox :deep(.el-checkbox__label) {
  color: red;
  margin-right: 20px;
}

.join-users-area {
  position: relative;
  height: 430px;
  overflow-y: auto;
  border: 1px solid #ebeef5;
  border-radius: 4px;
}

.join-users-placeholder {
  position: absolute;
  top: 50%;
  left: 0;
  width: 100%;
  transform: translateY(-50%);
  text-align: center;
  color: #909399;
  font-size: 13px;
}

.join-users-list {
  min-height: 100%;
  padding: 0;
}

/* 一级行：审批节点标题分组头 */
.join-group-header {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  background: #f5f7fa;
  border-bottom: 1px solid #ebeef5;
  font-weight: bold;
  font-size: 16px;
  /* 默认14px + 2px */
  color: #303133;
}

.group-title {
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.group-count {
  flex-shrink: 0;
  font-weight: normal;
  font-size: 12px;
  color: #909399;
}

/* 二级行：审批人(缩进显示在分组头下方) */
.join-user-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 4px 8px 14px;
  border-bottom: 1px dashed #ebeef5;
  margin-left: 20px;
}

.join-user-item:last-child {
  border-bottom: none;
}

.user-info {
  flex: 1;
  min-width: 0;
}

.user-name {
  font-size: 12px;
  /* 10px + 2px */
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-account {
  font-size: 10px;
  /* 8px + 2px */
  color: #909399;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-status-select {
  width: 92px;
  flex-shrink: 0;
}

.dialog-footer {
  display: flex;
  justify-content: center;
}
</style>
