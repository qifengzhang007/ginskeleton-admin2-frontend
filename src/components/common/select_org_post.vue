<template>
  <el-dialog v-model="propSelect.isShow" :title="propSelect.title.length > 1 ? propSelect.title : '选择组织机构'"
    width="450px" draggable top="20vh" @close="fClose">
    <template #header>
      <div>
        <el-icon>
          <Search color="#606060FF" />
        </el-icon>
        {{ propSelect.title }}&nbsp;&nbsp;
        <el-input clearable v-model="orgName" style="width:180px" size="small" @clear.stopPropagation="fHandleClear"
          @keyup.enter="fSearch" @mousedown.stop placeholder="输入关键词可搜索" />
        <el-button size="small" @click="fSearch">搜索</el-button>
      </div>
    </template>
    <el-scrollbar :style="leftTreeContainerFixHeight" :height="leftTreeContainerFixHeight.height">
      <template v-if="isLazy">
        <el-tree ref="treeRef" :expand-on-click-node="false" node-key="id" :current-node-key="104"
          :props="leftTree.props" :load="fASyncData" :lazy="isLazy" :highlight-current="true"
          @node-click="fLeftTreeCurrentChange" />
      </template>
      <template v-else>
        <el-tree ref="treeRef" :expand-on-click-node="false" node-key="id" :current-node-key="104"
          :props="leftTree.props" :default-expanded-keys="expandedKeys" :highlight-current="true"
          @node-click="fLeftTreeCurrentChange" :data="leftTree.data" />
      </template>

    </el-scrollbar>
    <template #footer>
      <span class="dialog-footer">
        <el-button @click="propSelect.isShow = false">取消</el-button>
        <el-button type="primary" @click="fSelected"> 确认 </el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script>
import commonFunc from '@/libs/common_func'
import { reactive, toRefs } from 'vue'
import { getSubListByFid, getOrgListByNames } from '@/api/system-setting/organization'

export default {
  name: 'SelectOrgPost',
  components: {},
  props: {
    propSelect: Object,     // 属性名必须固定为： propSelect
  },
  emits: ['fSelectedCallback'],      //向上回调函数名必须固定为：fSelectedCallback
  setup(props, context) {
    const { propSelect } = toRefs(props)

    const stateData = reactive({
      treeRef: {},
      //组织机构关键词
      orgName: '',
      // 左侧树形列表相关的变量
      leftTreeContainerFixHeight: {
        overflowY: "auto",
        overflowX: "hidden",
        height: '400px',
        marginTop: "6px",
      },
      isLazy: true,  // 是否懒加载
      expandedKeys: [],  // 默认展开的key
      leftTree: {
        props: {
          label: 'title',
          children: 'children',
          isLeaf: 'is_leaf',
        },
        curSelectedItem: {},
        data: [],
      }
    })
    // 树形列表异步加载数据
    const fASyncData = (node, resolve) => {
      if (!stateData.isLazy) return resolve([])

      // let curNodeOrgNum = "" + (node.level === 0 ? 0 : node.data.org_num)
      // 左侧树数据初始化
      getSubListByFid(node.data.id ?? 0).then(res => {
        stateData.leftTree.data = commonFunc.OrgListConv(res.data.data)
        if (node.level === 0 && stateData.leftTree.data.length > 0) {
          stateData.leftTree.curItemId = (stateData.leftTree.data[0]).org_num
          stateData.leftTree.curItemTitle = (stateData.leftTree.data[0]).org_addr
        }
        return resolve(
          stateData.leftTree.data
        )
      }).catch(errRes => {
        return resolve([])
      })
    }
    // 树形节点选中、改变事件
    const fLeftTreeCurrentChange = (curItem, node, event) => {
      if (curItem.id && stateData.leftTree.curItemId !== curItem.id) {
        stateData.leftTree.curSelectedItem = curItem
      }
    }
    //选中确认事件
    const fSelected = () => {
      if (!stateData.leftTree.curSelectedItem) {
        commonFunc.Curd.FailTips("请至少选中一条才能确认")
        return
      }
      context.emit('fSelectedCallback', stateData.leftTree.curSelectedItem)
      propSelect.value.isShow = false
    }

    const fHandleClear = () => {
      stateData.isLazy = true
    }
    // 根据关键词查询  stateData.treeRef.value.filter(stateData.orgName)
    const fSearch = () => {
      stateData.isLazy = false
      stateData.leftTree.data = []
      getOrgListByNames(stateData.orgName).then(res => {
        stateData.leftTree.data = commonFunc.OrgListConv(res.data.data.data)
        stateData.expandedKeys = JSON.parse(res.data.data.org_ids);

      }).catch(errRes => {
        console.log("根据关键词查询接口出错：", errRes)
      })
    }
    const fClose = () => {
    }

    return {
      ...toRefs(stateData),
      propSelect,

      fASyncData,
      fLeftTreeCurrentChange,
      fClose,
      fSelected,
      fSearch,
      fHandleClear
    }
  }

}
</script>