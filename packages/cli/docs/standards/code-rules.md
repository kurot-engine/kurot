# Kurot 游戏代码规则

本页约定游戏项目中的 TypeScript 写法。项目组织、资源和验证见[项目准则](project.md)，皮肤布局见[界面设计原则](ui-rules.md)。

## 1. 类型与模块

- 游戏代码使用 TypeScript、ESM 和严格类型检查。新项目沿用模板的 ES2022 目标。遵守项目已有的格式化、路径和导入约定。
- 优先命名导出，类型通过单独的 `import type` 引入。配置入口等工具要求的导出形式按工具契约保留。
- 导出的函数明确写返回类型，局部变量优先让 TypeScript 推导。用明确的结构类型、泛型或经过收窄的 `unknown` 表达数据。
- 不新增 `any`、`as any`、`@ts-ignore`、`@ts-expect-error` 或 `@ts-nocheck` 来绕过检查。

## 2. 可选值与清理

| 语义 | 写法 |
| --- | --- |
| 字段可以缺省 | `private _selectedItem?: ItemData;` |
| 调用者可以省略参数 | `update(item?: ItemData): void` |
| 必须传入该位置，但值可能缺失 | `set item(value: ItemData \| undefined)` |
| 查找单个对象可能未命中 | `find(id: number): ItemData \| undefined` |
| 清理已经持有的引用 | `this._selectedItem = undefined;` |

- 用 `undefined` 表示单值缺失。可选字段省略 `= undefined` 初始值。必需的配置在入口校验，后续沿用必需类型。
- 直接返回 `Map.get()` 的查找结果。只有调用方确实需要创建默认对象时才补值。
- 保留外部协议、浏览器接口、列表占位或框架契约中有明确含义的 `null`。零、空字符串和 `false` 可能是有效值。
- 遵守项目的 `exactOptionalPropertyTypes` 设置。启用后，若字段必须接受显式写入 `undefined`，在类型中声明这一点。

## 3. 命名与组织

| 对象 | 约定 |
| --- | --- |
| 类、接口、类型、枚举及主类文件 | `PascalCase`，例如 `InventoryPanel.ts` |
| 函数模块、配置文件 | `kebab-case`，例如 `item-queries.ts` |
| 变量、函数、共享实例 | `camelCase` |
| 私有实例字段 | `_camelCase` |
| 固定常量 | `UPPER_SNAKE_CASE` |
| 布尔判断、事件回调 | 优先 `is`、`has`、`can`、`should` 和 `on`、`handle` 前缀 |

- 公开成员默认省略 `public`，包括皮肤部件、构造函数、访问器和方法。非公开成员显式使用 `private` 或 `protected`。构造函数参数属性如果依赖 `public` 声明字段，保留该修饰符。
- 构造后保持不变的字段用 `readonly`。使用直接部件绑定的项目写 `declare btnConfirm: Button;`，保持字段名和类型与皮肤一致。
- 类成员依次放置静态字段和方法、实例字段、构造函数、访问器、公开方法、重写方法、受保护方法和私有方法。保持同一属性的 getter 和 setter 相邻。
- 无状态计算和查询优先用具名函数，按职责放在所属模块。需要身份、状态或生命周期时使用类。优先复用和组合，减少只有一层转发的封装。

## 4. 控制流与注释

- 条件分支和循环始终加大括号，语句体另起一行，包括只有一条提前返回的分支。优先处理明确的退出条件，减少嵌套。
- 只抛出 `Error` 或其子类。按项目约定记录错误，在能够恢复或补充上下文的位置处理异常。
- 注释解释容易误用的条件、单位、所有权、调用顺序和副作用。单行说明用 `//`，需要 JSDoc 时使用多行格式。

```ts
export function findItem(items: ReadonlyMap<number, ItemData>, id: number): ItemData | undefined {
	return items.get(id);
}
```

## 5. 验证

沿用项目现有的测试框架和命令。修改可观察行为时补充或更新相关回归测试。纯格式、注释或文档改动无需为凑覆盖率增加测试。
