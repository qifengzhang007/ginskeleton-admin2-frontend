// // 根据工作流设计图生成的模板数据 -执行下列函数进行驱动节点流转
// export default {
//     name: 'WfDriverBusinessGraphFunc',

//     //1.获取工作流当前节点信息
//     getCurNodeInfo(curNodeId=''){



//     }


// };


// // 替换SQL语句中的变量为真实值。， 注意：在工作流设计阶段不替换，仅在工作流运行时替换。
// const fReplaceSqlVariables = (sqlExpr) => {
//     // 优先使用 propFormPage.value，如果为空则使用测试数据
//     const formData = propFormPage.value || testFormData.value;
//     if (!sqlExpr || !formData) {
//         return sqlExpr;
//     }

//     // 第一步：处理已经被引号包围的变量（如 '${propFormPage.cn_name}' 或 "${propFormPage.cn_name}"）
//     let result = sqlExpr;

//     // 处理单引号包围的变量
//     result = result.replace(/'(\$\{propFormPage\.value\.(\w+)\})'/g, (match, fullVar, fieldName) => {
//         const fieldValue = formData[fieldName];
//         if (fieldValue === null || fieldValue === undefined) {
//             return 'NULL';
//         }
//         return `'${String(fieldValue).replace(/'/g, "''")}'`; // 转义单引号
//     });

//     // 处理双引号包围的变量
//     result = result.replace(/"(\$\{propFormPage\.value\.(\w+)\})"/g, (match, fullVar, fieldName) => {
//         const fieldValue = formData[fieldName];
//         if (fieldValue === null || fieldValue === undefined) {
//             return 'NULL';
//         }
//         return `'${String(fieldValue).replace(/'/g, "''")}'`; // 转义单引号，统一使用单引号
//     });

//     // 第二步：处理没有被引号包围的变量
//     result = result.replace(/\$\{propFormPage\.value\.(\w+)\}/g, (match, fieldName) => {
//         const fieldValue = formData[fieldName];

//         // 根据字段值的类型进行适当的转义处理
//         if (fieldValue === null || fieldValue === undefined) {
//             return 'NULL';
//         } else if (typeof fieldValue === 'string') {
//             // 字符串类型需要加引号
//             return `'${fieldValue.replace(/'/g, "''")}'`; // 转义单引号
//         } else if (typeof fieldValue === 'number') {
//             // 数字类型直接返回
//             return fieldValue.toString();
//         } else if (typeof fieldValue === 'boolean') {
//             // 布尔类型转换为数字
//             return fieldValue ? '1' : '0';
//         } else {
//             // 其他类型转换为字符串并加引号
//             return `'${String(fieldValue).replace(/'/g, "''")}'`;
//         }
//     });

//     return result;
// }

// // 设置静态测试值
// const fSetTestData = () => {
//     // propFormPage.value={id:4,  cn_name: "查询"}    // 属性变量具有单向性，不能直接整个对象赋值
//     testFormData.value = {
//         id: 4,
//         created_at: "2021-01-28 09:45:50",
//         updated_at: "2022-06-03 17:58:54",
//         cn_name: "查询",
//         en_name: "select",
//         allow_method: "GET",
//         color: "#409eff",
//         status: 1,
//         remark: "primary"
//     }
// }

// //  js 事件处理逻辑
// // ↓↓↓  动态执行JS代码的函数   ↓↓↓
// const fExecuteJsCode = (jsCode, contextVars) => {
//     try {
//         // 创建参数名称数组
//         const paramNames = Object.keys(contextVars);
//         const paramValues = Object.values(contextVars);

//         // 使用 Function 构造函数创建函数
//         const func = new Function(...paramNames, `
//         try {
//             ${jsCode}
//             return { success: true, message: "执行成功" };
//         } catch(error) {
//             console.error("JS代码执行错误:", error);
//             return { success: false, message: error.message };
//         }
//     `);

//         // 执行函数
//         return func(...paramValues);
//     } catch (error) {
//         console.error("JS代码编译或执行失败:", error);
//         return { success: false, message: error.message };
//     }
// }
// // 为事件生成执行函数
// const fGenerateEventFunction = (jsCode) => {
//     return () => {
//         // 创建安全的执行上下文
//         const context = {
//             propFormPage: propFormPage.value || testFormData.value,
//             testFormData: testFormData.value,
//             stateData: stateData,
//             // 安全的全局对象
//             console: console,
//             Date: Date,
//             Math: Math,
//             JSON: JSON,
//             // 可以按需添加更多安全的全局对象
//         };

//         const result = fExecuteJsCode(jsCode, context);
//         if (!result.success) {
//             commonFunc.Curd.FailTips(`事件执行失败: ${result.message}`);
//         }
//         return result;
//     };
// }
// // 初始化事件函数
// const fInitEventFunctions = () => {
//     stateData.wfNodeSet.actionEvent.forEach((event, index) => {
//         if (event.jsCode) {
//             event.fEvent = fGenerateEventFunction(event.jsCode);
//         }
//     });
// }
// // 更新事件JS代码并重新生成函数
// const fUpdateEventCode = (eventType, newJsCode) => {
//     const event = stateData.wfNodeSet.actionEvent.find(e => e.type === eventType);
//     if (event) {
//         event.jsCode = newJsCode;
//         event.fEvent = fGenerateEventFunction(newJsCode);
//     }
// }