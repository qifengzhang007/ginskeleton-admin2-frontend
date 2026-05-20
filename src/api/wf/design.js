import axios from '@/libs/api_request'

// 工作流设计器 - 相关的 curd 操作
// 查询单条数据
export const getOne = (id) => {
  return axios.get('wf_design/get_one', { id: id })
}

// 查询列表数据
export const list = (params) => {
  return axios.get('wf_design/list', params)
}

// 新增
export const create = (data) => {
  return axios.post('/wf_design/create', data)
}

// 修改
export const edit = (data) => {
  return axios.post('/wf_design/edit', data)
}

// 复制
export const copy = (id) => {
  return axios.post('/wf_design/copy', { id: id })
}

// 删除
export const destroy = (ids) => {
  return axios.post('/wf_design/destroy', { ids: ids })
}
