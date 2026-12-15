import axios from '@/libs/api_request'
// 工作流审批 - 相关的操作

// 查询
export const getCurStepInfo = (params) => {
  return axios.get('wf_approve/get_cur_step_info', params)
}
// 处理流程操作步骤
export const WfHandlerAction = (params) => {
  return axios.post_raw('wf_approve/handler_action', params)
}
// 保存工作流 
export const WfSave = (params) => {
  return axios.post('wf_approve/save_current_step', params)
}
// 撤回工作流 、 退回到发起节点
export const WfRecall = (params) => {
  return axios.post('wf_approve/recall_backtostart', params)
}
// 流程加签(前置)
export const WfAddApproveUser = (params) => {
  return axios.post('wf_approve/cur_step_add_approve_user', params)
}

// 工作流完成 - 抄送流程
export const WfFinishNotify = (params) => {
  return axios.post('wf_approve/wf_finish_notify', params)
}

// 流程中止
export const WfAbort = (params) => {
  return axios.post('wf_approve/wf_abort', params)
}
