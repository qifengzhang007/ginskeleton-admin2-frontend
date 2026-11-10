<template>
  <div>
    <el-dialog v-model="propCtrlChilrenCol.isShow" :title="propCtrlChilrenCol.title.length > 1 ? propCtrlChilrenCol.title : '设置子表字段可视性、只读性'" :width="propCtrlChilrenCol.width || '40%'" draggable top="10vh" @close="fClose">
      <template #header>
        <div>
          <el-icon>
            <Search color="#606060FF" />
          </el-icon>
          {{ propCtrlChilrenCol.title.length > 1 ? propCtrlChilrenCol.title : '设置子表字段可视性、只读性' }}
        </div>
      </template>

      <!-- 渲染一个 table 操作工作流相关的表单变量-->
      <el-row justify="space-between">
        <!-- 底层表单组件设置数据状态 - 顶层值负责获取结果即可 -->
        <el-table ref="singleTableRef2" size="small" style="width: 100%;height: 500px" :data="propCtrlChilrenCol.children ?? []">
          <el-table-column property="label" label="表单元素" width="180" />
          <el-table-column property="isShow" label="可视性" width="100">
            <template #default="scope">
              <el-checkbox v-model="scope.row.isShow" :label="scope.row.isShow ? '可视 √' : '不可见'" />
            </template>
          </el-table-column>
          <el-table-column property="readonly" label="字段属性(只读/可编辑)" width="160">
            <template #default="scope">
              <el-checkbox v-model="scope.row.readonly" :label="scope.row.readonly ? '只读(不可编辑) √' : '可编辑'" />
            </template>

          </el-table-column>
          <el-table-column label="子表控制" align="center">
            <template #default="scope">
              <el-button type="primary" size="small" v-if="scope.row?.children" @click="fControlChilrenTableEle(scope.$index, scope.row)">设置</el-button>
            </template>
          </el-table-column>

          <!-- 删除列：业务更新后，不需要的字段可直接从子表控制列表中移除 -->
          <el-table-column label="删除" align="center" width="60">
            <template #default="scope">
              <el-button type="danger" plain size="small" title="删除该子表字段" @click="fDeleteRow(scope.$index, scope.row)">
                <el-icon>
                  <Delete />
                </el-icon>
              </el-button>
            </template>
          </el-table-column>

        </el-table>
      </el-row>

      <div style="margin-top: 10px;align-items: center;display: flex;justify-content: flex-end;">
        <el-button type="primary" size="default" icon="Check" @click="fClose">确认</el-button>
      </div>
      <!-- 递归调用自己 -->
      <WfDesignFormPageSetChildrenDialog v-if="childPropCtrlChilrenCol.isShow" :propCtrlChilrenCol="childPropCtrlChilrenCol" @fControlChilrenTableEleCallBack="fControlChilrenTableEleCallBack" />
    </el-dialog>

  </div>
</template>

<script>
import { reactive, toRefs } from 'vue'
export default {
  name: "WfDesignFormPageSetChildrenDialog",
  // 注册组件
  components: {
  },
  props: {
    // 属性名-控制子表字段
    propCtrlChilrenCol: Object,
  },
  emits: ['fControlChilrenTableEleCallBack'],
  setup(props, context) {
    const { propCtrlChilrenCol } = toRefs(props)

    const stateData = reactive({
      childPropCtrlChilrenCol: {
        isShow: false,
        title: '',
        children: [],
        mainIndex: -1,
        width: '30%',
      },
    })

    const fControlChilrenTableEle = (index, row) => {
      stateData.childPropCtrlChilrenCol.isShow = true
      stateData.childPropCtrlChilrenCol.mainIndex = index
      stateData.childPropCtrlChilrenCol.children = row.children
    }

    // 删除当前行的子表字段（业务更新后，不需要的字段从控制列表中移除）
    // children 数组与上层组件共享同一引用，splice 后嵌套递归层级的数据同步生效
    const fDeleteRow = (index, row) => {
      propCtrlChilrenCol.value.children.splice(index, 1)
    }

    const fControlChilrenTableEleCallBack = (data) => {
      // 嵌套子组件修改后，数据已自动同步
    }

    const fClose = () => {
      context.emit('fControlChilrenTableEleCallBack', propCtrlChilrenCol.value.children)
      propCtrlChilrenCol.value.isShow = false
    }
    return {
      ...toRefs(stateData),
      fClose,
      fControlChilrenTableEle,
      fControlChilrenTableEleCallBack,
      fDeleteRow,
      propCtrlChilrenCol
    }
  }
}
</script>


<style scoped>
.del-rela-user {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 30px;
  height: 25px;
  border: #d8dee1 1px solid;
  color: red;
  cursor: pointer;
}
</style>