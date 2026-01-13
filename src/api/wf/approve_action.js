import axios from '@/libs/api_request'

// 查询
export const getCurStepInfo = (params) => {
  return axios.get('wf_approve/get_cur_step_info', params)
}