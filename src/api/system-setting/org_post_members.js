import axios from '@/libs/api_request'

// 根据组织机构、岗位 ID，查询成员列表
export const getMembersByOrgPostId = (params) => {
    return axios.get('/post_members/list', params)
}

//新增
export const create = (data) => {
    return axios.post_raw('/post_members/create', data)
}

// 编辑、修改
export const edit = (data) => {
    return axios.post_raw('/post_members/edit', data)
}

// 删除
export const destroy = (id) => {
    return axios.post('/post_members/destroy', { id: id })
}

// 查询岗位管理的其他节点（用于配置数据权限使用）
export const extraOrgList = (orgId) => {
    return axios.get('/post_members/extra_org_list', { fk_auth_organization_post_id: orgId })
}