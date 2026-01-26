import axios from '@/libs/api_request'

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