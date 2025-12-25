export default {
    name: 'WfNodeLineStatus',
    // 使用数组的数组形式初始化Map - 节点连线状态
    List: new Map([
        ['default', '#535353'],
        ['passed', '#0571fdff'],
        ['passing', '#ff5507ff'],
        ['back', '#a00a0cff'],
    ]),
};