import axios from '@/libs/api_request'

// 查询
export const getCurStepInfo = (params) => {
  return axios.get('wf_approve/get_cur_step_info', params)
}
// 处理流程操作步骤
export const WfHandlerAction = (params) => {
  return axios.post_raw('wf_approve/handler_action', params)
}