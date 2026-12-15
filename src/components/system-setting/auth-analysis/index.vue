<template>
  <Split :splitRatio="26">
    <template v-slot:left>
      <div ref="rootRef" :style="{ height: bodyHeight }">
        <div class="tableList-area">
          <div class="toolBanner">
            用户姓名:
            <el-input clearable v-model="tableList.searchKeyWords.real_name" placeholder="关键词" class="keyWordsInput" />
            <el-button-group v-if="tableList.buttonGroupIsShow">
              <el-button type="primary" @click="fSearch" icon="Search" v-if="tableList.buttonList.select">查询</el-button>
            </el-button-group>
          </div>

          <el-table :highlight-current-row="true" :style="tableList.style" :height="tableList.style.height" :data="tableList.data" ref="tableRef" @row-click="fTableRowClick">
            <!--            <el-table-column prop="id" label="id" width="160" sortable fixed/>-->
            <!--    ↓↓↓↓   业务字段  ↓↓↓↓   -->

            <el-table-column prop="real_name" label="用户姓名" sortable show-overflow-tooltip align="center">
              <template #default="scope">

                <span style="display:block;">{{ scope.row.real_name }}
                  <el-badge value="模拟该用户" :offset="[40, 0]" @click.stop="fAdminMocOtherUser(scope.row.id)" class="moc_user_style">
                  </el-badge>
                </span>
                <span class="sub-title" v-html="scope.row.post_name"></span>
              </template>
            </el-table-column>
            <!--     ↑↑↑↑   业务字段  ↑↑↑↑   -->
          </el-table>
        </div>
        <div class="paging-area">
          <Paging :propPage="tableList" @fPageCallback="fPageCallback" />
        </div>

      </div>
    </template>

    <template v-slot:right>
      <el-scrollbar :style="leftTreeContainerFixHeight" :height="leftTreeContainerFixHeight.height">
        <div class="auth-list-title">已分配权限列表</div>
        <el-tree :expand-on-click-node="false" :highlight-current="true" node-key="id" :current-node-key="1" empty-text="暂无数据" :props="rightTree.props" :data="rightTree.data" :default-expanded-keys="rightTree.needExpandedKeys">
          <template #default="{ node, data }">
            <span class="tree-node">
              <template v-if="data.node_type === 'dept'">
                <OfficeBuilding style="width: 15px; height: 15px; color: #1178e2" />
              </template>
              <template v-else-if="data.node_type === 'menu'">
                <Menu style="width: 15px; height: 15px; color: #54a1f6" />
              </template>
              <template v-else-if="data.node_type === 'button'">
                <SetUp style="width: 15px; height: 15px; color:#045bb4" />
              </template>
              <span class="tree-node-title"> {{ node.label }}</span>
            </span>
          </template>
        </el-tree>
      </el-scrollbar>
    </template>


  </Split>
</template>

<script>
import Split from '@/components/common/split.vue'
import commonFunc from '@/libs/common_func'
import { reactive, toRefs, onMounted } from "vue";
import useTableLayout from '@/libs/use_table_layout'
import { has_auth_list, user_with_vertical_post_name, show_button, user_list_with_post, view_button_list, moc_other_user } from '@/api/system-setting/auth'
import Paging from '@/components/common/paging.vue'
import { useRouter } from "vue-router";
import { getToken, setToken } from '@/libs/util'
import config from '@/config/index'
import { useUserStore } from "@/store/system-setting/user";

export default {
  name: "AuthAnalysisIndex",
  components: {
    Split,
    Paging,
  },
  setup() {
    let userStore = useUserStore()
    const router = useRouter()
    const stateData = reactive({
      // 左侧树形列表相关的变量
      leftTreeContainerFixHeight: {
        overflowY: "auto",
        overflowX: "hidden",
        height: (commonFunc.GetBrowserHeight() - 140) + 'px',
        marginTop: "6px",
      },
      rightTree: {
        props: {
          label: 'title',
          children: 'children',
          isLeaf: 'is_leaf',
        },
        curItemId: 0, // 左侧树当前行的id
        curItemTitle: '',  // 左侧树当前行的标题
        curItemIsLeaf: false,  //左侧当前行节点是否为叶子节点
        data: [],
        needExpandedKeys: [],
      },
      // 右侧table相关的变量
      bodyHeight: commonFunc.BodyHeight(),
      tableRef: {},
      tableList: {
        // 查询相关的关键词
        searchKeyWords: {
          real_name: '',
          page: 1,
          limit: 20
        },
        total: 0, // 数据总条数
        data: [],
        buttonGroupIsShow: false,
        // 本页面可展示的按钮列表全部先定义
        buttonList: {
          insert: 'insert',
          delete: 'delete',
          update: 'update',
          select: 'select',
        },
        style: {
          width: `calc(100% - 10px)`,
          height: commonFunc.TableHeight(),
        }
      },
    })


    // 页面布局自适应：工具栏小屏换行、表格高度按剩余区域自动重算
    const { rootRef } = useTableLayout(stateData)

    // 右侧内容区域
    //界面元素鉴权后显示
    const btnElementAuth = () => {
      view_button_list(router.currentRoute.value.meta.id).then(res => {
        show_button(res.data.data, stateData.tableList.buttonList)
        stateData.tableList.buttonGroupIsShow = true
      }).catch(res => {
      })
    }
    btnElementAuth()

    // 查询相关======================
    const fSearch = () => {
      user_list_with_post(stateData.tableList.searchKeyWords).then(res => {
        stateData.tableList.data = res.data.data.data
        stateData.tableList.total = res.data.data.count
        if (stateData.tableList.data.length > 0) {
          stateData.tableRef.setCurrentRow(stateData.tableList.data[0])
          showUserHasAuthList((stateData.tableList.data[0]))
        }

      }).catch(res => {
        stateData.tableList.data = []
        stateData.tableList.total = 0
      })
    }
    // 分页组件回调函数
    const fPageCallback = () => {
      fSearch()
    }

    const fTableRowClick = (row, column, event) => {
      showUserHasAuthList(row)
    }

    const showUserHasAuthList = (item) => {
      // item.id = userUuid
      has_auth_list(item.id).then(res => {
        stateData.rightTree.data = res.data.data
        commonFunc.getNeedExpandTreeNodeForAnalysis(res.data.data, stateData.rightTree.needExpandedKeys)
        // 二次更新用户挂接的垂直岗位名称
        user_with_vertical_post_name({ user_id: item.id, org_path_info: item.org_path_info }).then(res => {
          stateData.tableList.data.map((item, index) => {
            if (item.id === res.data.data.data.user_id) {
              // console.log((res.data.data.data.vertical_post).replace('|',`\n`))
              stateData.tableList.data[index].post_name = (res.data.data.data.vertical_post).replace('|', `<br/>`)
            }
          })

        }).catch(errRes => {
          console.log("获取用户的垂直岗位请求异常：", errRes)
        })

      }).catch(res => {
        stateData.rightTree.data = []
      })
    }

    // 模拟普通用户
    const fAdminMocOtherUser = (targetUserId) => {
      moc_other_user(targetUserId).then(res => {
        if (res.data.code === 200 && res.data.data) {
          // 设置用户处于模拟状态
          userStore.setUserMocStatus(1, getToken())
          setToken(res.data.data.token)
          window.location.href = config.defaultRoute.loginDefaultRouterName
        }

      }).catch(errResp => {
        console.log("模拟普通用户失败：", errResp)
      })
    }


    onMounted(() => {
      fSearch()
    })


    return {
      ...toRefs(stateData),
      rootRef,

      fSearch,
      fPageCallback,
      fTableRowClick,
      fAdminMocOtherUser
    }
  }
}
</script>

<style scoped>
.tableList-area {
  padding-left: 4px;
}

.toolBanner {
  display: flex;
  align-items: center;
  padding: 2px 0 6px 2px;
}

.paging-area {
  margin: 2px 0;
  text-align: center;
  vertical-align: middle;
}

.keyWordsInput {
  width: 200px;
  margin-left: 4px;
  margin-right: 10px;
}

.sub-title {
  display: block;
  color: #94989f;
}

.moc_user_style {
  cursor: pointer;
}
</style>
