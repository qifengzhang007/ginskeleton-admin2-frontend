import axios from '@/libs/api_request'

// 查询
export const list = (params) => {
  return axios.get('/index_wait_hand_msg_exclude_users/list',params)
}
// 接口返回示例：
/**
{
	"code": 200,
	"data": {
		"count": 1,
		"data": [
			{
				"id": 1,
				"fk_users_id_exclude": 3,
				"user_name": "boshi",
				"real_name": "博士001",
				"remark": "",
				"created_at": "2026-10-29 22:29:12",
				"updated_at": "2026-10-29 22:29:12"
			}
		]
	},
	"msg": "Success"
}
 */


// 新增
export const create = (data) => {
  return axios.post('/index_wait_hand_msg_exclude_users/create',data)
}
// 新增提交参数示例 - form-data 格式：
// content-type：application/x-www-form-urlencoded
/**
{
	"fk_users_id_exclude": 200,
	"remark": ""
}
 */



// 修改
export const edit = (data) => {
  return axios.post('/index_wait_hand_msg_exclude_users/edit',data)
}

// 修改提交参数示例 - form-data 格式：
// content-type：application/x-www-form-urlencoded
/**
{
	"fk_users_id_exclude": 200,
	"remark": "",
	"id": 1 // 数据表的id，新增时不需要提交，更新时需要提交
}
 */

// 批量删除 - 前台提交后台数据勾选的ids
export const destroy = (ids) => {
  return axios.post('/index_wait_hand_msg_exclude_users/destroy',{ids: ids})
}
// 批量删除提交参数示例 - form-data 格式：
// content-type：application/x-www-form-urlencoded
/**
{
	"ids": "1,2,3" // 提交需要删除的ids文本值
}
 */