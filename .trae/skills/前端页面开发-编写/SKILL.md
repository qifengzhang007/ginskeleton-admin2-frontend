---
name: 前端页面开发/编写
description: 当用户需要开发前端页面或者修改、升级页面，都需要检查本技能提供的步骤是否全部都正确。
---
# 前端页面组件开发、编写

## 后端接口mcp(gs2-admin-mcp-api) 介绍  
>  真正的后端接口 mcp-api 参数请查询 `/src/config/index.js` 中的 `Entry`: "web"(默认值),  `McpNameForApi`: "gs2-admin-mcp-api"(默认值)。

`gs2-admin-mcp-api` 是 trae 中需要手动添加的 mcp 服务，该服务可以用于后端生成整套api接口文档，也可以提供接口路由组、接口列表、接口详情等信息查询。

前端开发界面时，接口目录:`src/api/*`如果没有被创建，可以通过询问用户当前开发的业务功能名称(一般是后端路由组的英文名，常常对应一个业务功能)，通过该mcp服务器，查询出前端需要的接口定义内容，快速创建接口文件。

## 1、开发、编写前端页面组件(components)、接口文件(api)、导出视图(view)时必须的条件
1.1 从用户提供的需求中，如果没有提取出明确的业务功能页面英文名，必须弹出对话框，提示用户输入业务页面的英文名称，才能为业务功能创建独立文件夹，进行后续开发。
1.2 开发前端页面前，优先通过(mcp) gs2-admin-mcp-api 查询后端接口信息：
`get_groups`  可以无条件查看全部路由组（不确定路由组名称时查询）。  
`get_frontend_apis_by_group`（@param `group` 路由组名称，如 `leave_request`）， 如果确定了路由组名称(业务模块英文名称)，可以通过该接口查询该路由组下的所有前端接口定义。 
`query_api`（@param `entry` 后端业务入口，默认为 `web`, @param `api` 请求的接口名称，每个业务都不一样，例如请假业务列表api接口 `/leave_request/list`, ）， 获取特定接口的入参、出参、注释，据此生成 `src/api/<模块>.js` ，下一步可以开始开发页面操作功能。
如果 query_api 返回路由组不存在，说明后端接口文档尚未生成，请提示用户先在后端工作区开发接口、生成接口文档，不要猜想式地编写接口。
1.3 总之，凡是需求条件不充足的情况下，请优先通过弹出对话框的方式，提示用户输入缺失的条件清单，才能执行后续步骤，永远不要猜想式的生成模糊需求，为用户开发功能。


## 2、基本的页面组件(components)开发与导出视图(view)步骤
```code
// 以按钮(button)前端 curd 操作页面为示例，主要的开发流程如下：
// 路径 src/api/system-setting 存储的是系统已经集成的通用、基础功能页面，凡是业务功能页面必须创建独立的文件夹。
1.检查按钮页面的后端接口文件是否存在，例如： src/api/system-setting/button.js ,文件内容是否定义了 curd 相关的接口，如果文件不存在或者内容为空，必须提示用户主动创建接口文件，才能执行后续步骤，业务接口实际示例路径：src/api/xxxx/xxx.js 。
2.编写按钮组件(components)部分，主要是用户 curd 操作，语法参见： src/components/system-setting/button/*.vue ,每个业务组件的 index.vue 一般是组件的入口文件。业务组件界面实际示例路径：src/components/xxxx/index.vue 、created_edit.vue 。
3.编写按钮导出视图(view)页面代码，供后端配置跳转地址，语法参见：src\views\system-setting\button_cn_en.vue，实际示例路径： src\views\xxxx\xxxx_view.vue 。

// 重点与难点介绍
页面组件(components)开发部分是最复杂的，该部分也是业务操作的核心：
1、对于简单的页面的 curd 操作前端部分，参考按钮组件提供的以上三个步骤基本可以开发出完整的界面。
2、关于复杂页面有以下几种形态：
 2.1 开发左右布局的页面：组件开发请参考组织机构开发方式：src\components\system-setting\organization\*.vue,针对业务表是树形结构的场景最适合。
 2.2 开发主表、子表具备主从关系的业务场景示例页面：组件开发请参考系统菜单开发方式：src\components\system-setting\system-menu ，凡是涉及到主表+子表开发(界面一次性操作2个数据库表)，必然涉及到公共子表组件(src\components\common\children_table_plus.vue)的使用，请参考系统菜单新增/修改组件的语法(src\components\system-setting\system-menu\create_edit.vue),其中children_table_plus 更多是面向业务开发场景的子表通用组件，支持更多字段呈现。children_table 一般用于显示10个字段以内的子表，业务开发优先使用子表组件(children_table_plus),语法与简易子表组件(children_table)99%的地方一致，只有字段宽度设置上有差异。
 2.3 开发业务组件时，可能涉及到一些公共组件需要被当前业务组件引用，请参考公共——用户组件(src\components\common\select_user.vue) 被岗位成员组件（src\components\system-setting\organization-members\create_edit.vue）引用的语法。
 2.4 总之，实际开发时，请参考系统已经集成的组件代码、语法书写方式，以此为基础，结合新的业务需求，需要更加灵活提取需要的语法组合、进行优化，编写出新的组件即可。
 3、组件（components）中调用的后端api接口，以查询接口List为例，返回的数据格式绝大部分都是固定的形式： 
```list
 {
    "code": 200,
    "msg": "success",
    "data": {
        "count": 100,
        "data": [
            {
                "id": 1,  // 公共字段
                "created_at": "2021-01-28 09:45:50",  // 公共字段
                "updated_at": "2026-03-23 16:50:04",  // 公共字段
                "name": "张三",  // 业务字段
                "age": 18,  // 业务字段，更多业务字段省略
                 "remark": "备注信息002-测试123456·····  测试21998"  // 公共字段
            }
        ]
    }
 }
```
curd类的新增类、修改类、删除类api接口，都会统一返回如下的数据格式：
```create-edit-destroy
{
    "code": 200,  // 只有200表示操作成功
    "data": "",
    "msg": "Success"
}
```
 如果业务表单是流程审批的表单类型，只有**修改**接口返回肯定是包含被修改的数据id，格式格式如下：
```json
// data 中必须包含当前数据的id，这样表单和审批流程相关的逻辑就能顺利结合。
```json
{"code":200,
"data":{"id":84},
"msg":"Success"
}

```

 4、新组件开发完毕，默认提供一些简单的查询参数，除了必须具备的分页参数之外，还需要结合后端查询接口提供的条件查询参数，将前端查询区域的参数名和后端查询参数的参数名对应起来,该部分暂时没有明确的规则，也可以在最后提示开发者自行补充完善前端组件的查询条件参数。

```

## 3、开发业务表单的流程审批页面参考示例
```code
3.1 流程审批页面总体的开发步骤仍然遵循 "2、基本的页面组件(components)开发与导出视图(view)步骤" 定义的三个步骤。
3.2 以下是开发流程审批组件时需要参考的具体文件(以请假审批流程为例)：
 - 单表业务(对应后台数据库的一个核心业务表)以请假流程为参考示例： 
 3.2.1 src\api\business_rela_wf\leave_request.js 请假流程接口定义文件。
 3.2.2 src\components\business_rela_wf\leave_request_wf\index.vue(数据展示入口组件)。
 3.2.3 src\components\business_rela_wf\leave_request_wf\create_edit_form.vue（新增/修改表单组件，可以被多种父组件嵌套使用）。
 3.2.4 src\components\business_rela_wf\leave_request_wf\create_edit_drawer.vue（新增/修改抽屉组件），需要说明的是，流程审批组件必须按照三个文件的形式创建，create_edit_form.vue 除了在 curd 界面被嵌套之外，还需要被流程审批页面嵌套使用。
 
 - 主表+子表业务(对应后台数据库的2个核心业务表)，以采购合同审批流程为参考示例：
3.3.1 src\api\business_rela_wf\purchase_contract.js 采购合同审批流程接口定义文件。
3.3.2 src\components\business_rela_wf\purchase_contract_wf\index.vue(数据展示入口组件)。
3.3.3 src\components\business_rela_wf\purchase_contract_wf\create_edit_form.vue（新增/修改表单组件，可以被多种父组件嵌套使用）。
3.3.4 src\components\business_rela_wf\purchase_contract_wf\create_edit_drawer.vue（新增/修改抽屉组件），需要说明的是，流程审批组件必须按照三个文件的形式创建，create_edit_form.vue 除了在 curd 界面被嵌套之外，还需要被流程审批页面嵌套使用。

3.4 当被审批的业务组件开发完毕后，还需要对接流程审批页面，流程审批组件嵌入业务表单组件以后才能执行完整的流程操作，请参考以下代码：
  3.4.1 src\components\wf\wf_busyness_data.js   //注册需要被流程审批的业务组件信息，例如：LeaveRequestForm。
  3.4.2 src\components\wf\wf_driver_business_main.vue  // 这里只需要关注2步骤：导入组件、注册组件。例如：LeaveRequestForm。

```

## 4.检查整个页面的三个步骤是否完整  
1、请按照 "2、基本的页面组件(components)开发与导出视图(view)步骤" 定义的三个步骤，开发时，开发顺序为 api——>component——>view,最终检查时,请倒序检查文件被引用的顺序是否正确：view——>component——>api。  
2、请重点检查页面组件部分(components),当前代码语法是否正确，被引用的接口文件路径是否正确，引用的其他组件导入路径是否正确。

## 5、结果反馈
1、新页面开发完毕后，以表格的形式反馈编写完毕的页面组件相关的文件路径，以及是否全部通过了语法检查。
2、示例格式：
- 本次新编写的组件名称： XXXX

|文件类型 | 文件路径 | 是否通过语法检查 |
| --- | --- | --- |
|接口文件| src/api/xxxx /button.js | ✅️ |
|组件(components)|  src/components/xxxx/button/*.vue | ✅️ |
|导出视图(view)|  src/views/xxxx/xxxx_view.vue| ✅️ |
