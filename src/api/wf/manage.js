import axios from '@/libs/api_request'
// 查询
export const list = (params) => {
  return axios.get('wf_manage/list', params)
}

// 当前登录人的待办工作流
export const myWaitList = (params) => {
  return axios.get('wf_manage/my_wait_list', params)
}