// 采购合同接口
import axios from '@/libs/api_request'

export const list = (params) => {
    return axios.get('/purchase_contract/list', params)
}
// list-查询接口输入参数：
/**
{
"title":"",  // 合同标题
"type":-1,  // -1：所有合同类型，其他枚举值合同类型：1|固定资产合同；2|无形资产合同(软件类)；3|框架协议合同
"page":1,  // 页码
"limit":20  // 每页数量，默认20条
}
 */

// list-查询接口后台输出数据：
/**
{
  "code": 200,
  "msg": "Success",
  "data": {
    "count": 12,
    "data": [
      {
        "id": 3,
        "created_at": "2026-10-31 10:20:11",
        "updated_at": "2026-10-31 10:20:11",
        "title": "2026年度服务器采购合同",
        "fk_users_id_draft": 1,
        "type": 1,
        "part_a_company": "XX科技有限公司",
        "total_money": 128000.00,
        "summary": "采购机架式服务器4台",
        "file_path": "/public/uploads/20261031/contract_3.pdf",
        "remark": "",
        "fk_users_id_draft_name": "admin",
        "type_name": "固定资产合同",
        "detail_counts": 4
      }
    ]
  }
}
 */

export const childrenList = (fk_purchase_contract_id) => {
    return axios.get('/purchase_contract/children_list', {"fk_purchase_contract_id": fk_purchase_contract_id})
}
// childrenList-子表查询接口输入参数：
/**
{
  "fk_purchase_contract_id": 3
}

// childrenList-子表查询接口后台输出数据：
/**
{
  "code": 200,
  "msg": "Success",
  "data": {
    "count": 2,
    "data": [
      {
        "id": 7,
        "fk_purchase_contract_id": 3,
        "name": "机架式服务器",
        "spec": "2U/64G/2*1T SSD",
        "num": 4,
        "price": 30000.00,
        "total": 120000.00,
        "remark": ""
      }
    ]
  }
}
 */



export const create = (data) => {
    return axios.post_raw('/purchase_contract/create', data)
}
// create-新增接口输入参数：
/**
{
  "title": "2026年度服务器采购合同",
  "fk_users_id_draft": 1,
  "type": 1,
  "part_a_company": "XX科技有限公司",
  "total_money": 128000,
  "summary": "采购机架式服务器4台",
  "file_path": "/public/uploads/20261031/contract_3.pdf",
  "remark": "含三年维保",
  "children": [
    {
      "name": "机架式服务器",
      "spec": "2U/64G/2*1T SSD",
      "num": 4,
      "price": 30000,
      "total": 120000,
      "remark": ""
    }
  ]
}
 */

// create-新增接口后台输出数据：
/**
{
  "code": 200,
  "msg": "Success",
  "data": ""
}
*/

export const edit = (data) => {
    return axios.post_raw('/purchase_contract/edit', data)
}
// edit-编辑接口输入参数：
/**
{
  "id": 3,
  "title": "2026年度服务器采购合同(修订)",
  "fk_users_id_draft": 1,
  "type": 1,
  "part_a_company": "XX科技有限公司",
  "total_money": 135000,
  "summary": "采购机架式服务器4台+交换机1台",
  "file_path": "/public/uploads/20261031/contract_3_v2.pdf",
  "remark": "",
  "children_deleted_ids": "9,10",
  "children": [
    {
      "id": 7,
      "fk_purchase_contract_id": 3,
      "name": "机架式服务器",
      "spec": "2U/64G/2*1T SSD",
      "num": 4,
      "price": 30000,
      "total": 120000,
      "remark": ""
    },
    {
      "id": 0,
      "name": "万兆交换机",
      "spec": "24口",
      "num": 1,
      "price": 15000,
      "total": 15000,
      "remark": "新增明细"
    }
  ]
}
 */

// edit-编辑接口后台输出数据：
/**
{
    "code": 200,
    "data": 200,
    "msg": "Success"
}
*/

export const destroy = (ids) => {
    return axios.post('/purchase_contract/destroy', { ids: ids })
}
// destroy-删除接口输入参数：
/**
{
  "ids": "3,4"
}
 */

// destroy-删除接口后台输出数据：
/**
{
    "code": 200,  // 只有200表示操作成功
    "data": "",
    "msg": "Success"
}
 */