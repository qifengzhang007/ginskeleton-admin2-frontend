import axios from '@/libs/api_request'
// 查询
export const list = (params) => {
  return axios.get('wf_manage/list', params)
}
// 根据formPageCode 、 id 查询被审批业务表单的单条数据
export const getOne = (params) => {
  return axios.get('wf_approve/get_business_one_item', params)
}
// 当前登录人的待办工作流
export const myWaitList = (params) => {
  return axios.get('wf_manage/my_wait_list', params)
}