import axios from '@/libs/api_request'

// 操作日志查询 - 用于关键业务的审计操作
export const list = (params) => {
    return axios.get('/operate_log/list', params)
}