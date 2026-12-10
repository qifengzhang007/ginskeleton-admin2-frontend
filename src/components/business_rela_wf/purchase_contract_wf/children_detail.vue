<template>
  <el-dialog v-model="isShow" :title="showTitle" width="1200" top="10vh" :before-close="fClose" :draggable="true">
    <div>
      <el-table border :highlight-current-row="true" :style="tableList.style" :data="tableList.data" ref="tableRef" show-summary :summary-method="fGetSummaries">
        <TableHeader1 />
        <!--    ↓↓↓↓   业务字段(合同标的明细)  ↓↓↓↓   -->
        <el-table-column prop="name" label="名称" sortable show-overflow-tooltip min-width="320" />
        <el-table-column prop="spec" label="规格型号" sortable show-overflow-tooltip width="160" />
        <el-table-column prop="num" label="数量" sortable show-overflow-tooltip width="120" align="right" />
        <el-table-column prop="price" label="单价(元)" sortable show-overflow-tooltip width="150" align="right" />
        <el-table-column prop="total" label="金额(元)" sortable show-overflow-tooltip width="160" align="right" />
        <el-table-column prop="remark" label="备注" sortable show-overflow-tooltip min-width="200" />
        <!--     ↑↑↑↑   业务字段  ↑↑↑↑   -->
        <TableHeader2 />
      </el-table>
    </div>

  </el-dialog>
</template>


<script>
import { reactive, toRefs, watch, h } from "vue";
import { getOne } from '@/api/wf/manage'
import TableHeader1 from '@/components/common/table_header1.vue'
import TableHeader2 from '@/components/common/table_header2.vue'

export default {
  name: "PurchaseContractChildrenDetail",
  components: {
    TableHeader1,
    TableHeader2
  },
  props: {
    propData: Object,
  },
  emits: [],
  setup(props, context) {

    // 从主表行数据中获取 id ，然后根据 id 查询主表、子表(合同标的)数据
    const { propData } = toRefs(props)

    const stateData = reactive({
      showTitle: '',
      isShow: false,
      // table 表格的参数
      tableRef: {},
      tableList: {
        total: 0, // 数据总条数
        data: [],
        style: {
          width: '100%',
          height: '500px'
        }
      },
    })

    // 监视明细弹窗是否弹出，弹出则查询合同标的明细数据
    watch(propData.value, (newObj, oldObj) => {
      if (newObj.isShow && newObj.id) {
        stateData.isShow = true
        stateData.showTitle = newObj.drawerTitle
        let sendParams = {
          form_page_code: 'PurchaseContractForm',
          form_id_uuid: String(newObj.id),
        }
        // 查询主表、子表数据，界面只展示子表数据即可
        getOne(sendParams).then(res => {
          const list = res.data.data.data || []
          if (Object.keys(list).length >= 1) {
            stateData.tableList.data = list.children || []
            stateData.tableList.total = stateData.tableList.data.length
          } else {
            stateData.tableList.data = []
            stateData.tableList.total = 0
          }
        }).catch(errResp => {
          console.log("查询合同标的明细——无数据：", errResp)
          stateData.tableList.data = []
          stateData.tableList.total = 0
        })
      }

    }, { immediate: true, deep: true })

    // 求表格行位之和(合计金额列)
    const fGetSummaries = (param) => {
      const { columns, data } = param
      const sums = []
      columns.forEach((column, index) => {
        if (index === 1) {
          sums[index] = h('div', { style: { textDecoration: 'underline' } }, [
            '合计:',
          ])
          return
        }
        const values = data.map((item) => Number(item[column.property]))
        if (index === 6 && !values.every((value) => Number.isNaN(value))) {
          sums[index] = `¥ ${values.reduce((prev, curr) => {
            const value = Number(curr)
            if (!Number.isNaN(value)) {
              return prev + curr
            } else {
              return prev
            }
          }, 0)}`


        } else {
          sums[index] = ' '
        }
      })

      return sums
    }


    // 关闭按钮被点击以后 ，关闭弹窗
    const fClose = () => {
      propData.value.isShow = false
      stateData.isShow = false
    }

    return {
      ...toRefs(stateData),
      propData,
      fClose,
      fGetSummaries
    }
  }

}

</script>

<style scoped>
.title-style {
  display: block;
  height: 40px;
}
</style>
