import axios from '@/libs/api_request'

// export const one = (id) => {
//     return axios.get('/leave_request/one', { id: id})
// }

export const list = (params) => {
    return axios.get('/leave_request/list', params)
}
export const create = (data) => {
    return axios.post('/leave_request/create', data)
}

export const edit = (data) => {
    return axios.post('/leave_request/edit', data)
}

export const destroy = (ids) => {
    return axios.post('/leave_request/destroy', { ids: ids })
}