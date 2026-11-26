// 采购合同接口
import axios from '@/libs/api_request'

// 查询合同列表(主表数据)
export const list = (params) => {
    return axios.get('/purchase_contract/list', params)
}

// 查询合同标的/字表明细数据
export const childrenList = (fk_purchase_contract_id) => {
    return axios.get('/purchase_contract/children_list', {"fk_purchase_contract_id": fk_purchase_contract_id})
}

// 新增合同
export const create = (data) => {
    return axios.post_raw('/purchase_contract/create', data)
}

// 修改合同
export const edit = (data) => {
    return axios.post_raw('/purchase_contract/edit', data)
}
// 删除合同
export const destroy = (ids) => {
    return axios.post('/purchase_contract/destroy', { ids: ids })
}
