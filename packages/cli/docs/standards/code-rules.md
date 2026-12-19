# Kurot 游戏代码规则

本页约定游戏项目中的 TypeScript 写法。项目组织、资源和验证见[项目准则](project.md)，皮肤布局见[界面设计原则](ui-rules.md)。

## 1. 类型与模块

- 游戏业务使用 TypeScript、ESM、ES2022 和 `strict: true`。开发和构建使用 pnpm 与 Node.js 22.x（至少 22.12.0，项目下限更高时按项目执行）。遵守项目已有的格式化和路径约定。
- 业务模块使用命名导出。类型在文件顶部用独立的 `import type` 引入，避免行内类型导入和 `import()` 类型表达式。配置入口等工具要求的导出形式按工具契约保留。
- 导出的函数明确写返回类型，局部变量优先让 TypeScript 推导。用明确的结构类型、泛型或经过收窄的 `unknown` 表达数据。
- 不新增 `any`、`as any`、`@ts-ignore`、`@ts-expect-error` 或 `@ts-nocheck` 来绕过检查。
- 变量优先 `const`，需要重新赋值时用 `let`。使用 `import`，避免 `var`、`require()` 和向 `globalThis` 挂载业务状态。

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

## 3. 命名

| 对象 | 约定 |
| --- | --- |
| 类、接口、类型、枚举及主类文件 | `PascalCase`，例如 `InventoryPanel.ts`，接口名省略 `I` 前缀 |
| 函数模块、配置文件 | `kebab-case`，例如 `item-queries.ts` |
| 变量、函数、共享实例 | `camelCase` |
| 私有实例字段 | `_camelCase` |
| 工厂函数、泛型参数 | `make`、`create`、`from` 前缀，泛型用 `T` 或 `TValue` |
| 固定常量 | `UPPER_SNAKE_CASE` |
| 布尔判断、事件回调 | 优先 `is`、`has`、`can`、`should` 和 `on`、`handle` 前缀 |

## 4. 类的组织

按以下顺序组织成员。用 `// ── Instance fields ──` 这类注释分隔非空分区。只有一个简单分区时可以省略分区注释。

1. 静态字段、静态方法
2. 实例字段，依次为公开、受保护、私有字段
3. 构造函数
4. Getter / Setter
5. 公开方法、重写方法、受保护方法、内部方法、私有方法

- 公开成员默认省略 `public`，包括皮肤部件、构造函数、访问器和方法。非公开成员显式使用 `private` 或 `protected`。构造函数参数属性如果依赖 `public` 声明字段，保留该修饰符。
- 构造后保持不变的字段用 `readonly`。使用直接部件绑定的项目写 `declare btnConfirm: Button;`，保持字段名和类型与皮肤一致。
- 同一属性的 getter 和 setter 相邻。读取保持轻量、无副作用。写入会触发重绘或通知时，先判断值是否变化。
- 仅供本类使用的成员用 `private`。多种创建方式优先使用有明确名称的静态工厂。

## 5. 控制流与注释

- 条件分支和循环始终加大括号，语句体另起一行，包括只有一条提前返回的分支。优先处理明确的退出条件，减少嵌套。
- `switch` 各分支明确结束。需要贯穿时标注原因，`default` 也要明确返回、抛错或 `break`。
- 注释解释容易误用的条件、单位、所有权、调用顺序和副作用。单行说明用 `//`，需要 JSDoc 时使用多行格式。自解释的成员省略注释。避免记录迁移历史、逐行复述或遗留 TODO、FIXME。

```ts
export function findItem(items: ReadonlyMap<number, ItemData>, id: number): ItemData | undefined {
	return items.get(id);
}
```

## 6. 模块职责与依赖

- 一个模块聚焦一项职责。无状态计算和查询优先用具名函数。需要身份、状态或生命周期时使用类。新文件尽量控制在 300 行以内，按职责拆分。
- 优先组合已有控件和服务，通过参数或构造函数传入依赖。避免只转发一次调用的封装和全局可变状态。
- 视图负责绑定和显示，规则交给业务模块。关闭、重新打开和复用时检查监听、计时器、补间和异步结果的归属。
- 只抛出 `Error` 或其子类。在能恢复或补充上下文的位置处理失败。使用项目已有的日志入口，移除临时 `console.log`，禁止空捕获。

## 7. 兼容性

以所安装 Kurot 版本的公开 API、KUI 和资源契约为准。仅对明确支持的平台差异做能力检测。新增兼容行为时补充文档和测试。避免根据其他引擎的行为添加分支、使用废弃 API 或引入 ES5 补丁。

## 8. 验证

沿用项目已有的测试框架和命令。新建单测时优先采用 Vitest，测试放在 `test/*.test.ts`，专用资源放在 `test/fixtures/`。新增核心模块或修改可观察行为时补充相关回归测试。纯格式、注释或文档改动可以省略新增测试。

运行项目提供的格式化、构建、类型检查和相关测试，最后执行 `git diff --check`。涉及 KUI 时先通过构建生成部件声明，并按[界面设计原则](ui-rules.md)验收。
