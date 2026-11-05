import axios from '@/libs/api_request'
// 查询
export const list = (params) => {
  return axios.get('wf_manage/list', params)
}
// 根据formPageCode 、 id 查询被审批业务表单的单条数据
export const getOne = (params) => {
  return axios.get('wf_manage/get_business_one_item', params)
}
// 当前登录人的待办工作流
export const myWaitList = (params) => {
  return axios.get('wf_manage/my_wait_list', params)
}

// 待办 - 知会消息设置为已读
export const setNoticeReaded = (wfApproveNo) => {
  return axios.post('wf_approve/read_mention_msg', { wf_approve_no: wfApproveNo })
}

// 查询流程所有步骤信息
export const getAllStepsInfo = (wfApproveNo) => {
  return axios.get('wf_approve/intervention_steps', { approve_no: wfApproveNo })
}

// 查询某个流程步骤的审批人列表信息
export const getAllStepsRelaJoinUsers = (wfStepId) => {
  return axios.get('wf_approve/intervention_step_join_users', { wf_approve_step_current_id: wfStepId })
}

// 流程干预确认接口
export const interventionConfirm = (params) => {
  return axios.post_raw('wf_approve/intervention_confirm', params)
}

// 删除流程审批信息
// destroy-删除流程审批信息接口输入参数：
/*
{
  "wf_approve_no": "CG20261031001",  // 流程审批编号(必填)
  "form_id_uuid": "3",  // 业务表单的id或者uuid(唯一值)(必填)
  "page_code": "purchase_contract"  // 业务表单页面编码(必填)
}
 */
export const destroyWf = (sendParams) => {
  return axios.post('/wf_approve/wf_destroy', sendParams)
}