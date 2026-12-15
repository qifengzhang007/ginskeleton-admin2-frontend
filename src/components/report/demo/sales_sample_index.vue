<template>
  <div ref="rootRef" :style="{ height: bodyHeight }">
    <div class="tableList-area">
      <div class="toolBanner">
        城市仓库名称:
        <el-input clearable v-model="propIframe.params.cangku" placeholder="关键词" class="keyWordsInput" />
        <!-- 入职时间:
        <el-date-picker type="date" v-model="propIframe.params.start_date" placeholder="选择入职开始日期" @change="fStartDateChange" />
        - &nbsp;&nbsp;
        <el-date-picker type="date" v-model="propIframe.params.end_date" placeholder="选择入职截止日期" @change="fEndDateChange" /> -->
        <el-button-group v-if="tableList.buttonGroupIsShow">
          <el-button type="primary" @click="fSearch" icon="Search" v-if="tableList.buttonList.select">查询</el-button>
        </el-button-group>
      </div>
      <Iframe :propIframe="propIframe" :propHeight="iframeHeight" ref="iframeRef" />

    </div>
  </div>
</template>

<script>
import commonFunc from '@/libs/common_func'
import { reactive, toRefs } from 'vue'
import useTableLayout from '@/libs/use_table_layout'
import { show_button, view_button_list } from '@/api/system-setting/auth'
import Iframe from '@/components/common/iframe.vue'
import { useTabStore } from "@/store/system-setting/tabs";
import ReportSet from '@/api/report-api/report'
import { useUserStore } from "@/store/system-setting/user";

export default {
  name: "SalesSampleIndex",
  components: {
    Iframe,
  },
  setup() {
    const tabsStore = useTabStore()
    const userStore = useUserStore()

    const stateData = reactive({
      iframeRef: null,
      // iframe 属性设置
      propIframe: {
        iframeId: ReportSet.salesSample.reportId,
        url: ReportSet.salesSample.reportUrl,
        // 查询参数
        params: {
          pageNo: 1,
          pageSize: 50,
          cangku: "",
          // start_date: commonFunc.DateAdd(-365 * 5),   // 1年前
          // end_date: commonFunc.DateFormat(),
          token: userStore.user.token.val,  // token追加到报表地址，转发给积木报表后端——>最终对接到go后端，完成用户权限验证。
          preview_origin: 'third',
          _s:0, // iframe嵌套是隐藏原报表的查询参数
          _r:1,  // 放置缓存
          _i:1,  // 启用分页
        }
      },
      bodyHeight: commonFunc.BodyHeight(),
      // iframe 高度：按剩余区域自适应
      iframeHeight: '',
      tableList: {
        // 本页面可展示的按钮列表全部先定义
        buttonList: {
          insert: 'insert',
          delete: 'delete',
          update: 'update',
          select: 'select',
        },
        buttonGroupIsShow: false,
      },
    })

    // 页面布局自适应：工具栏小屏换行、iframe 高度按剩余区域自动重算
    const { rootRef } = useTableLayout(stateData, {
      onHeight: (height) => {
        stateData.iframeHeight = (height - 8) + 'px'
      }
    })

    //界面元素鉴权后显示
    const btnElementAuth = () => {
      view_button_list(tabsStore.tabs.curMenuItem.relaMenuId).then(res => {
        show_button(res.data.data, stateData.tableList.buttonList)
        stateData.tableList.buttonGroupIsShow = true
        fSearch()
      }).catch(res => {
      })
    }
    btnElementAuth()

    // 查询相关======================
    const fSearch = () => {
      stateData.iframeRef.fReloadPage()
    }
    // 日期格式化为 yyy-mm-dd 格式，通用性更强
    const fStartDateChange = (date) => {
      stateData.propIframe.params.start_date = commonFunc.DateFormat(date)
    }
    const fEndDateChange = (date) => {
      stateData.propIframe.params.end_date = commonFunc.DateFormat(date)
    }

    // 导出变量、函数
    return {
      ...toRefs(stateData),
      rootRef,

      fSearch,
      fStartDateChange,
      fEndDateChange,
    }
  }
}
</script>

<style scoped>
.keyWordsInput {
  width: 150px;
  margin-left: 4px;
  margin-right: 10px;
}
</style>
