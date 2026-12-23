import {
  CloseCircleFilled,
  CloseOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { omit } from '@rc-component/util';
import type { FormInstance, FormProps, InputRef, PopoverProps } from 'antd';
import { Button, Checkbox, ConfigProvider, Input, Popover } from 'antd';
import { clsx } from 'clsx';
import React, {
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useIntl } from '@ant-design/pro-components/es/provider/index.js';
import type { SizeType, TooltipPlacement } from '@ant-design/pro-components/es/utils/antdTypes.js';
import type { CommonFormProps, ProFormInstance } from '@ant-design/pro-components/es/form/BaseForm/index.js';
import { BaseForm } from '@ant-design/pro-components/es/form/BaseForm/index.js';
import type { SubmitterProps } from '@ant-design/pro-components/es/form/BaseForm/Submitter/index.js';
import type { CompactFilterFieldKind } from './compactFilterFieldComponents';
import { compactFilterFieldComponents } from './compactFilterFieldComponents';
import { useStyle } from './style';

export type BaseCompactFilterProps = {
  className?: string;
  /**
   * @name 默认展示为标签的字段 name 列表
   * @description 未配置时，`initialValues` 中有值的字段默认展示为标签，其余字段通过框尾添加区动态添加。
   */
  defaultActiveFields?: string[];
  /**
   * @name 标签溢出时的展示方式
   * @description `scroll` 单行横向滚动（默认，溢出时右端出现「查看全部」图标）；`collapse` 换行展示。
   * @default 'scroll'
   */
  overflow?: 'scroll' | 'collapse';
  /** @name 框尾添加区的占位文案 */
  placeholder?: React.ReactNode;
  /** @name 输入框形态，透传 antd Input 的 variant */
  variant?: 'outlined' | 'filled' | 'borderless' | 'underlined';
  /** @name 校验状态，透传 antd Input 的 status */
  status?: 'error' | 'warning';
  /** @name 忽略 Form.Item rule 规则配置 */
  ignoreRules?: boolean;
  /**
   * @name 自定义 submitter 搜索按钮的文本
   * @description 右侧搜索按钮为 antd Input.Search 默认 enterButton（自带搜索 icon，不自定义），此文本仅用于自定义 submitter.render 的按钮。
   */
  searchText?: string;
  /** @name 清除按钮的提示文本（antd Input allowClear 形态，点击清除所有条件） */
  resetText?: string;
  /** @name 单个标签的最大宽度，超宽截断省略，关闭图标保留 */
  tagMaxWidth?: number;
  /** @name 字段面板的弹出位置 */
  placement?: TooltipPlacement;
  popoverProps?: Omit<
    PopoverProps,
    'children' | 'content' | 'trigger' | 'open' | 'onOpenChange' | 'placement'
  >;
  /**
   * @name 自定义标签渲染
   * @description 返回 false 时使用默认标签。
   */
  tagRender?: (props: {
    name: string;
    label: React.ReactNode;
    value: unknown;
    valueText: string;
    closable: boolean;
    onClose: () => void;
  }) => React.ReactNode | false;
};

export type CompactFilterProps<
  T = Record<string, unknown>,
  U = Record<string, unknown>,
> = Omit<FormProps<T>, 'onFinish' | 'onReset'> &
  CommonFormProps<T, U> &
  BaseCompactFilterProps;

type FilterElement = React.ReactElement<{
  name?: string | number | (string | number)[];
  label?: React.ReactNode;
  title?: React.ReactNode;
  valueEnum?: unknown;
  valueType?: string;
  options?: unknown;
  fieldProps?: Record<string, unknown>;
  getFieldProps?: () => Record<string, unknown> | undefined;
  proFieldProps?: Record<string, unknown>;
  formItemProps?: Record<string, unknown>;
  children?: React.ReactNode;
}>;

type FieldMeta = {
  /** 字段唯一键，name 路径以 `.` 连接 */
  key: string;
  namePath: (string | number)[];
  label: React.ReactNode;
  element: FilterElement;
};

/** 标签的编辑形态：单选列表 / 多选复选 / 文本原地编辑 / 范围与通用控件面板 */
type EditKind = 'single' | 'multiple' | 'text' | 'range' | 'generic';

type FieldOption = {
  value: unknown;
  label: React.ReactNode;
};

const toNamePath = (
  name: FilterElement['props']['name'],
): (string | number)[] => {
  if (name === undefined || name === null) return [];
  return Array.isArray(name) ? name : [name];
};

const getValueByPath = (
  values: Record<string, unknown> | undefined,
  namePath: (string | number)[],
): unknown => {
  let current: unknown = values;
  for (const segment of namePath) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[segment as string];
  }
  return current;
};

const buildNestedValue = (
  namePath: (string | number)[],
  value: unknown,
): Record<string, unknown> => {
  const root: Record<string, unknown> = {};
  let current = root;
  namePath.forEach((segment, index) => {
    if (index === namePath.length - 1) {
      current[segment as string] = value;
    } else {
      const next: Record<string, unknown> = {};
      current[segment as string] = next;
      current = next;
    }
  });
  return root;
};

/** 把单个字段值合并进 values（嵌套路径逐层展开，不覆盖同级字段） */
const mergeFieldValue = (
  values: Record<string, unknown>,
  namePath: (string | number)[],
  value: unknown,
  removed: boolean,
): Record<string, unknown> => {
  if (namePath.length === 1) {
    const next = { ...values };
    if (removed) {
      delete next[namePath[0] as string];
    } else {
      next[namePath[0] as string] = value;
    }
    return next;
  }
  const [head, ...rest] = namePath;
  const child = values[head as string];
  return {
    ...values,
    [head as string]: mergeFieldValue(
      child && typeof child === 'object'
        ? (child as Record<string, unknown>)
        : {},
      rest,
      value,
      removed,
    ),
  };
};

const isEmptyValue = (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  value === '' ||
  (Array.isArray(value) && value.length === 0);

const isDateLike = (
  value: unknown,
): value is { format: (template: string) => string; valueOf: () => number } =>
  !!value &&
  typeof value === 'object' &&
  typeof (value as { format?: unknown }).format === 'function' &&
  typeof (value as { isValid?: unknown }).isValid === 'function';

const enumText = (valueEnum: unknown, value: unknown): string | undefined => {
  if (!valueEnum) return undefined;
  const entry =
    valueEnum instanceof Map
      ? valueEnum.get(value as never)
      : typeof valueEnum === 'object'
        ? (valueEnum as Record<string, unknown>)[value as string]
        : undefined;
  if (entry === undefined || entry === null) return undefined;
  if (typeof entry === 'object') {
    const text = (entry as { text?: unknown }).text;
    return text === undefined ? undefined : String(text);
  }
  return String(entry);
};

const getFieldProps = (
  element: FilterElement,
): Record<string, unknown> | undefined => {
  if (element.props.fieldProps) return element.props.fieldProps;
  if (element.props.getFieldProps) {
    try {
      return element.props.getFieldProps();
    } catch {
      return undefined;
    }
  }
  return undefined;
};

/** 提取字段的静态选项（options / valueEnum），异步 request 选项不在此列 */
const getFieldOptions = (element: FilterElement): FieldOption[] | undefined => {
  const rawOptions = element.props.options ?? getFieldProps(element)?.options;
  if (Array.isArray(rawOptions) && rawOptions.length) {
    return rawOptions.map((option) => {
      if (option && typeof option === 'object') {
        const record = option as Record<string, unknown>;
        return {
          value: record.value,
          label: (record.label ??
            record.text ??
            record.value) as React.ReactNode,
        };
      }
      return { value: option, label: String(option) };
    });
  }
  const { valueEnum } = element.props;
  if (valueEnum instanceof Map) {
    return [...valueEnum.entries()].map(([value, entry]) => ({
      value,
      label: (entry && typeof entry === 'object'
        ? ((entry as { text?: unknown }).text ?? value)
        : entry) as React.ReactNode,
    }));
  }
  if (valueEnum && typeof valueEnum === 'object') {
    const entries = Object.entries(valueEnum as Record<string, unknown>);
    if (entries.length) {
      return entries.map(([value, entry]) => ({
        value,
        label: (entry && typeof entry === 'object'
          ? ((entry as { text?: unknown }).text ?? value)
          : entry) as React.ReactNode,
      }));
    }
  }
  return undefined;
};

const optionsText = (
  element: FilterElement,
  value: unknown,
): string | undefined => {
  const options = getFieldOptions(element);
  const matched = options?.find((option) => option.value === value);
  return matched ? String(matched.label) : undefined;
};

const formatSingleValue = (element: FilterElement, value: unknown): string => {
  if (isEmptyValue(value)) return '';
  const fromEnum = enumText(element.props.valueEnum, value);
  if (fromEnum !== undefined) return fromEnum;
  const fromOptions = optionsText(element, value);
  if (fromOptions !== undefined) return fromOptions;
  if (isDateLike(value)) return value.format('YYYY-MM-DD');
  if (value instanceof Date) return value.toLocaleDateString();
  if (typeof value === 'boolean') return value ? '是' : '否';
  if (typeof value === 'object') {
    const label = (value as { label?: unknown }).label;
    if (label !== undefined) return String(label);
    return '';
  }
  return String(value);
};

/** 标签值文案：多选用 ` | ` 连接，范围用 ` - ` 连接（DevUI CategorySearch 形态） */
const formatValue = (
  element: FilterElement,
  value: unknown,
  kind: EditKind,
): string => {
  if (isEmptyValue(value)) return '';
  if (Array.isArray(value)) {
    const parts = value
      .map((item) => formatSingleValue(element, item))
      .filter(Boolean);
    const isRange =
      kind === 'range' ||
      (value.length === 2 &&
        (value.some((item) => isDateLike(item)) ||
          String(element.props.valueType || '').includes('Range')));
    return parts.join(isRange ? ' - ' : ' | ');
  }
  return formatSingleValue(element, value);
};

/** 判定字段的编辑形态：字段助手标记优先，其次 valueType / 选项推断 */
const getEditKind = (field: FieldMeta): EditKind => {
  const { element } = field;
  const helperKind = (
    element.type as { compactFilterKind?: CompactFilterFieldKind }
  )?.compactFilterKind;
  const mode = getFieldProps(element)?.mode;
  const isMultipleMode = mode === 'multiple' || mode === 'tags';
  const hasOptions = !!getFieldOptions(element);

  if (helperKind === 'select') {
    if (!hasOptions) return 'generic';
    return isMultipleMode ? 'multiple' : 'single';
  }
  if (helperKind === 'multiple') {
    return hasOptions ? 'multiple' : 'generic';
  }
  if (helperKind) return helperKind;

  const valueType = String(element.props.valueType || '');
  if (valueType === 'select' || valueType === 'radio') {
    if (!hasOptions) return 'generic';
    return isMultipleMode ? 'multiple' : 'single';
  }
  if (valueType === 'checkbox') {
    return hasOptions ? 'multiple' : 'generic';
  }
  if (valueType.includes('Range') || valueType === 'digitRange') {
    return 'range';
  }
  if (
    [
      'digit',
      'date',
      'dateTime',
      'time',
      'switch',
      'slider',
      'cascader',
      'treeSelect',
    ].includes(valueType)
  ) {
    return 'generic';
  }
  if (hasOptions && valueType !== 'text' && valueType !== 'textarea') {
    return isMultipleMode ? 'multiple' : 'single';
  }
  return 'text';
};

const collectFields = (items: React.ReactNode[]): FieldMeta[] => {
  const fields: FieldMeta[] = [];
  const walk = (nodes: React.ReactNode[]) => {
    nodes.forEach((node) => {
      if (!React.isValidElement(node)) return;
      const element = node as FilterElement;
      const displayName = (element.type as { displayName?: string })
        ?.displayName;
      if (displayName === 'ProForm-Group' || element.type === React.Fragment) {
        // 字段常被包在 Fragment 里复用（如 const fields = <>...</>），
        // 必须展开收集，否则字段为空、点击尾部 input 不会出现筛选面板。
        walk(React.Children.toArray(element.props.children));
        return;
      }
      const namePath = toNamePath(element.props.name);
      if (!namePath.length) return;
      fields.push({
        key: namePath.join('.'),
        namePath,
        label: element.props.label ?? element.props.title ?? namePath.join('.'),
        element,
      });
    });
  };
  walk(items);
  return fields;
};

type PanelState = { mode: 'add' } | { mode: 'edit'; key: string } | null;

const CompactFilterContainer: React.FC<{
  items: React.ReactNode[];
  prefixCls: string;
  size?: SizeType;
  variant?: 'outlined' | 'filled' | 'borderless' | 'underlined';
  status?: 'error' | 'warning';
  disabled?: boolean;
  overflow: 'scroll' | 'collapse';
  placeholder?: React.ReactNode;
  defaultActiveFields?: string[];
  initialValues?: Record<string, unknown>;
  values: Record<string, unknown>;
  form: FormInstance;
  placement?: TooltipPlacement;
  popoverProps?: BaseCompactFilterProps['popoverProps'];
  tagRender?: BaseCompactFilterProps['tagRender'];
  tagMaxWidth: number;
  resetText: string;
  showSearch: boolean;
  showClear: boolean;
  searchLoading: boolean;
  /** 用户自定义 submitter.render 的渲染结果（框外保留）；默认形态下为隐藏挂载的 submitter */
  submitterNode?: React.ReactNode;
  submitterOutside: boolean;
  resetSignal: number;
  clearSignal: number;
  onSearch: () => void;
  onClear: () => void;
  onFieldChange: (field: FieldMeta, value: unknown, removed: boolean) => void;
}> = (props) => {
  const {
    items,
    prefixCls,
    size = 'middle',
    variant,
    status,
    disabled,
    overflow,
    placeholder,
    defaultActiveFields,
    initialValues,
    values,
    form,
    placement,
    popoverProps,
    tagRender,
    tagMaxWidth,
    resetText,
    showSearch,
    showClear,
    searchLoading,
    submitterNode,
    submitterOutside,
    resetSignal,
    clearSignal,
    onSearch,
    onClear,
    onFieldChange,
  } = props;
  const intl = useIntl();
  const compactFilterClassName = `${prefixCls}-compact-filter`;
  const { wrapSSR, hashId } = useStyle(compactFilterClassName);

  const fields = useMemo(() => collectFields(items), [items]);
  const fieldMap = useMemo(
    () => new Map(fields.map((field) => [field.key, field])),
    [fields],
  );
  const kindMap = useMemo(
    () => new Map(fields.map((field) => [field.key, getEditKind(field)])),
    [fields],
  );

  const computeDefaultActive = (): string[] => {
    if (defaultActiveFields?.length) {
      return defaultActiveFields.filter((name) => fieldMap.has(name));
    }
    return fields
      .filter(
        (field) => !isEmptyValue(getValueByPath(initialValues, field.namePath)),
      )
      .map((field) => field.key);
  };

  const [activeKeys, setActiveKeys] = useState<string[]>(() =>
    computeDefaultActive(),
  );
  const [panel, setPanel] = useState<PanelState>(null);
  // 同步追踪面板状态：点击标签/尾部切换面板时，React onClick 先于 Popover 的
  // outside-click dismiss 执行，dismiss 需据此判断面板是否已被本次点击切换。
  const panelRef = useRef<PanelState>(null);
  const updatePanel = (next: PanelState) => {
    panelRef.current = next;
    setPanel(next);
  };
  const [allOpen, setAllOpen] = useState(false);
  const [anchorLeft, setAnchorLeft] = useState(0);
  const [keyword, setKeyword] = useState('');
  const [inlineEdit, setInlineEdit] = useState<{
    key: string;
    value: string;
  } | null>(null);
  const [checkedValues, setCheckedValues] = useState<unknown[]>([]);
  const [tagsOverflow, setTagsOverflow] = useState(false);
  // 自定义 overlay 滚动条 thumb 的位置/宽度（px，相对标签区宽度）；
  // 拖拉中强制显示，避免指针移出框体时消失。
  const [scrollThumb, setScrollThumb] = useState({ left: 0, width: 0 });
  const [scrollbarDragging, setScrollbarDragging] = useState(false);
  /** 本次通过添加区新插入、尚未确认取值的空标签，放弃编辑时移除 */
  const pendingNewKeyRef = useRef<string | null>(null);
  /** 范围/通用面板打开时的值快照，取消时回滚 */
  const snapshotRef = useRef<{ key: string; value: unknown } | null>(null);
  const inlineEditRef = useRef(inlineEdit);
  inlineEditRef.current = inlineEdit;

  const boxRef = useRef<HTMLDivElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);
  const tailRef = useRef<InputRef>(null);
  const prevActiveCountRef = useRef(activeKeys.length);
  /** 标签区当前是否贴在尾部：贴尾时内容变宽/容器变窄都重新滚到尾部，
   * 保证最后一个标签完整可见；用户手动拖离尾部后不再强行拉回。 */
  const atTailRef = useRef(true);
  // 同步 overlay 滚动条 thumb：宽度按 clientWidth/scrollWidth 比例，
  // 位置按 scrollLeft 在可滚动距离中的占比。
  const updateScrollThumb = () => {
    const el = tagsRef.current;
    if (!el) return;
    const { scrollWidth, clientWidth, scrollLeft } = el;
    if (scrollWidth <= clientWidth + 1) {
      setScrollThumb((prev) =>
        prev.width === 0 ? prev : { left: 0, width: 0 },
      );
      return;
    }
    const width = Math.max(
      24,
      Math.round((clientWidth * clientWidth) / scrollWidth),
    );
    const maxScroll = scrollWidth - clientWidth;
    const left = Math.round(
      (Math.min(Math.max(scrollLeft, 0), maxScroll) / maxScroll) *
        (clientWidth - width),
    );
    setScrollThumb((prev) =>
      prev.left === left && prev.width === width ? prev : { left, width },
    );
  };
  const scrollTagsToTail = () => {
    const el = tagsRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
      updateScrollThumb();
    }
  };
  const scheduleScrollTagsToTail = () => {
    // 新增标签的文案回填、suffix 图标出现都会在首帧之后改变可滚动宽度，
    // 只在 effect 当帧滚一次距离不够，最后一个标签会被截断；
    // 布局稳定后再校正两次，scrollLeft 赋值会被浏览器钳制到最大值。
    requestAnimationFrame(() => {
      requestAnimationFrame(scrollTagsToTail);
    });
    window.setTimeout(scrollTagsToTail, 80);
  };
  // 拖拉 overlay 滚动条：thumb 上按下后跟随指针换算 scrollLeft；
  // 点轨道空白处跳到对应位置。指针事件不冒泡到框体，避免打开添加面板。
  const handleScrollbarPointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    const el = tagsRef.current;
    if (!el || disabled) return;
    event.preventDefault();
    event.stopPropagation();
    const track = event.currentTarget;
    const trackRect = track.getBoundingClientRect();
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) return;
    const thumbWidth = scrollThumb.width || 24;
    const travel = Math.max(1, trackRect.width - thumbWidth);
    const isThumb = (event.target as HTMLElement).closest(
      `[data-testid="compact-filter-scrollbar-thumb"]`,
    );
    if (!isThumb) {
      // 点轨道：thumb 中心跳到点击处
      const ratio =
        (event.clientX - trackRect.left - thumbWidth / 2) / travel;
      el.scrollLeft = Math.min(Math.max(ratio, 0), 1) * maxScroll;
    }
    const startX = event.clientX;
    const startScrollLeft = el.scrollLeft;
    const draggingBodyClassName = `${compactFilterClassName}-scrollbar-dragging-body`;
    setScrollbarDragging(true);
    // drag 开始后把 grabbing 光标提升到 body：指针移出滚动条/框体时，
    // 不再依赖 thumb 的 :active/:hover，仍全程保持抓手样式，松开才恢复。
    document.body.classList.add(draggingBodyClassName);
    const onMove = (moveEvent: PointerEvent) => {
      el.scrollLeft =
        startScrollLeft +
        ((moveEvent.clientX - startX) / travel) * maxScroll;
    };
    const onUp = () => {
      setScrollbarDragging(false);
      document.body.classList.remove(draggingBodyClassName);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const activeFields = activeKeys
    .map((key) => fieldMap.get(key))
    .filter((field): field is FieldMeta => !!field);
  const inactiveFields = fields.filter(
    (field) => !activeKeys.includes(field.key),
  );
  const editingField =
    panel?.mode === 'edit' ? fieldMap.get(panel.key) : undefined;
  const editingKind = editingField ? kindMap.get(editingField.key) : undefined;

  // 重置后标签恢复到初始条件（defaultActiveFields / initialValues 有值的字段）
  const firstResetSignal = useRef(resetSignal);
  useEffect(() => {
    if (resetSignal === firstResetSignal.current) return;
    setActiveKeys(computeDefaultActive());
    updatePanel(null);
    setAllOpen(false);
    setInlineEdit(null);
    setKeyword('');
    pendingNewKeyRef.current = null;
    snapshotRef.current = null;
    // computeDefaultActive 依赖当次渲染的 fields/initialValues，仅在 resetSignal 变化时执行
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  // 清除按钮：清空全部标签（包括 initialValues / defaultActiveFields 的初始标签），
  // 与自定义 submitter 重置恢复初始条件是两种语义。
  const firstClearSignal = useRef(clearSignal);
  useEffect(() => {
    if (clearSignal === firstClearSignal.current) return;
    setActiveKeys([]);
    updatePanel(null);
    setAllOpen(false);
    setInlineEdit(null);
    setKeyword('');
    pendingNewKeyRef.current = null;
    snapshotRef.current = null;
  }, [clearSignal]);

  // 标签溢出检测：决定「查看全部」图标是否出现（DevUI 仅溢出时展示）
  useEffect(() => {
    const measure = () => {
      const el = tagsRef.current;
      if (!el) return;
      setTagsOverflow(el.scrollWidth > el.clientWidth + 1);
      updateScrollThumb();
      if (atTailRef.current) scheduleScrollTagsToTail();
    };
    measure();
    window.addEventListener('resize', measure);
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined' && tagsRef.current) {
      observer = new ResizeObserver(measure);
      observer.observe(tagsRef.current);
    }
    return () => {
      window.removeEventListener('resize', measure);
      observer?.disconnect();
    };
  }, [activeKeys, values, overflow]);

  // 自动滚动到尾部（DevUI toggleScrollToTail）：初始渲染、新增标签时强制贴尾；
  // 标签文案回填变宽、清除/查看全部图标出现使容器变窄时，只要此前贴在尾部
  // 就重新滚到最大距离，确保最后一个筛选项完整显示。
  useEffect(() => {
    if (activeKeys.length > prevActiveCountRef.current) {
      atTailRef.current = true;
    }
    prevActiveCountRef.current = activeKeys.length;
    if (atTailRef.current) scheduleScrollTagsToTail();
    // scheduleScrollTagsToTail 仅操作 DOM ref，无需列入依赖
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKeys, values, keyword, tagsOverflow]);

  const anchorToElement = (el: HTMLElement | null) => {
    const box = boxRef.current;
    if (!box || !el) return;
    const boxRect = box.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    const maxLeft = Math.max(0, boxRect.width - 200);
    setAnchorLeft(Math.min(Math.max(0, rect.left - boxRect.left), maxLeft));
  };

  const writeValue = (field: FieldMeta, value: unknown) => {
    form.setFieldsValue(buildNestedValue(field.namePath, value));
    onFieldChange(field, value, false);
  };

  const removeField = (field: FieldMeta) => {
    setActiveKeys((keys) => keys.filter((key) => key !== field.key));
    if (inlineEditRef.current?.key === field.key) setInlineEdit(null);
    if (pendingNewKeyRef.current === field.key) {
      pendingNewKeyRef.current = null;
    }
    form.setFieldsValue(buildNestedValue(field.namePath, undefined));
    onFieldChange(field, undefined, true);
  };

  /**
   * 关闭面板。cancel/dismiss 时：多选不回填；范围/通用回滚到打开时快照；
   * 本次新插入的空标签直接移除（DevUI 放弃添加不留空标签）。
   */
  const closePanel = (reason: 'confirm' | 'cancel' | 'dismiss') => {
    const currentPanel = panelRef.current;
    if (!currentPanel) return;
    if (currentPanel.mode === 'edit' && reason !== 'confirm') {
      const field = fieldMap.get(currentPanel.key);
      const kind = field ? kindMap.get(field.key) : undefined;
      if (field && (kind === 'range' || kind === 'generic')) {
        const snapshot = snapshotRef.current;
        if (pendingNewKeyRef.current === field.key) {
          removeField(field);
        } else if (snapshot && snapshot.key === field.key) {
          form.setFieldsValue(buildNestedValue(field.namePath, snapshot.value));
          onFieldChange(field, snapshot.value, snapshot.value === undefined);
        }
      } else if (
        field &&
        pendingNewKeyRef.current === field.key &&
        isEmptyValue(getValueByPath(values, field.namePath))
      ) {
        removeField(field);
      }
    }
    if (reason === 'confirm') {
      pendingNewKeyRef.current = null;
    }
    snapshotRef.current = null;
    updatePanel(null);
  };
  const closePanelRef = useRef(closePanel);
  closePanelRef.current = closePanel;

  // Esc 关闭面板（等同取消）
  useEffect(() => {
    if (!panel) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closePanelRef.current('cancel');
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [panel]);

  // 面板外部点击关闭：Popover 不用 trigger="click" 的 outside dismiss——
  // 面板内嵌套弹层（日期/下拉选择器）渲染在 body 中，会被 rc-trigger
  // 当成外部点击误关面板（如 dateRange 选一个日期就关闭）。
  // 改为自有判定：点击在框体、面板本身或嵌套弹层内都不关闭，
  // 只有真正点到组件外部才 dismiss。
  useEffect(() => {
    if (!panel && !allOpen) return;
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (boxRef.current?.contains(target)) return;
      if (
        target.closest(
          '.ant-popover, [class*="-picker-dropdown"], [class*="-select-dropdown"], [class*="-cascader-dropdown"], [class*="-tree-select-dropdown"], [class*="-dropdown"]',
        )
      ) {
        return;
      }
      if (panelRef.current) closePanelRef.current('dismiss');
      setAllOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [panel, allOpen]);

  const startInlineEdit = (field: FieldMeta) => {
    const current = getValueByPath(values, field.namePath);
    setInlineEdit({
      key: field.key,
      value: current === undefined || current === null ? '' : String(current),
    });
  };

  const openEdit = (field: FieldMeta, anchorEl?: HTMLElement | null) => {
    if (anchorEl) anchorToElement(anchorEl);
    const kind = kindMap.get(field.key);
    const current = getValueByPath(values, field.namePath);
    if (kind === 'multiple') {
      setCheckedValues(Array.isArray(current) ? [...current] : []);
    }
    if (kind === 'range' || kind === 'generic') {
      snapshotRef.current = { key: field.key, value: current };
    }
    updatePanel({ mode: 'edit', key: field.key });
  };

  /** 点击标签编辑：文本原地编辑，其余打开选值面板锚定标签下方 */
  const handleTagClick = (field: FieldMeta, el: HTMLElement) => {
    if (disabled) return;
    setAllOpen(false);
    if (panel?.mode === 'edit' && panel.key === field.key) {
      closePanel('cancel');
      return;
    }
    if (panel) closePanel('cancel');
    if (kindMap.get(field.key) === 'text') {
      startInlineEdit(field);
      return;
    }
    openEdit(field, el);
  };

  /**
   * 从字段列表添加字段：框内立即插入「字段名:」空标签，
   * 面板原地切换为该字段的选值界面（文本字段直接原地编辑）。
   */
  const addField = (field: FieldMeta) => {
    setActiveKeys((keys) =>
      keys.includes(field.key) ? keys : [...keys, field.key],
    );
    pendingNewKeyRef.current = field.key;
    if (kindMap.get(field.key) === 'text') {
      updatePanel(null);
      startInlineEdit(field);
      return;
    }
    openEdit(field);
  };

  const openAddPanel = () => {
    // 全部字段都已选择时也打开面板，提示没有更多筛选条件，而不是点击无反应
    if (panel?.mode === 'add') return;
    if (panel) closePanel('cancel');
    anchorToElement(tailRef.current?.input ?? null);
    updatePanel({ mode: 'add' });
  };

  const commitInlineEdit = () => {
    const editing = inlineEditRef.current;
    if (!editing) return;
    const field = fieldMap.get(editing.key);
    setInlineEdit(null);
    pendingNewKeyRef.current = null;
    if (!field) return;
    if (editing.value === '') {
      removeField(field);
      return;
    }
    writeValue(field, editing.value);
  };

  const cancelInlineEdit = () => {
    const editing = inlineEditRef.current;
    if (!editing) return;
    setInlineEdit(null);
    const field = fieldMap.get(editing.key);
    if (
      field &&
      pendingNewKeyRef.current === field.key &&
      isEmptyValue(getValueByPath(values, field.namePath))
    ) {
      removeField(field);
    }
    pendingNewKeyRef.current = null;
  };

  /**
   * 尾部添加区直接打字回车，作为关键字字段的条件；
   * thenSearch 为点击右侧搜索按钮时，先把关键字落为标签再一并查询。
   */
  const commitKeyword = (rawText?: string, thenSearch = false) => {
    const text = (rawText ?? keyword).trim();
    if (!text) {
      closePanel('cancel');
      onSearch();
      return;
    }
    const textFields = fields.filter(
      (field) => kindMap.get(field.key) === 'text',
    );
    const target =
      textFields.find((field) => !activeKeys.includes(field.key)) ??
      textFields[0];
    if (!target) return;
    if (!activeKeys.includes(target.key)) {
      setActiveKeys((keys) => [...keys, target.key]);
    }
    writeValue(target, text);
    setKeyword('');
    updatePanel(null);
    pendingNewKeyRef.current = null;
    if (thenSearch) {
      onSearch();
    }
  };

  /**
   * 清除按钮：清除所有条件（全部标签与值，包括初始条件，尾部输入一并清空），
   * 不是恢复初始条件。本地先清标签与 form store，再走 onClear 通知外部
   * （onReset 空条件，ProTable 场景据此立即以空条件重新查询）。
   */
  const handleClear = () => {
    updatePanel(null);
    setAllOpen(false);
    setInlineEdit(null);
    setKeyword('');
    pendingNewKeyRef.current = null;
    snapshotRef.current = null;
    setActiveKeys([]);
    fields.forEach((field) => {
      form.setFieldsValue(buildNestedValue(field.namePath, undefined));
    });
    form.setFields(
      fields.map((field) => ({ name: field.namePath, errors: [] })),
    );
    onClear();
  };

  // Input.Search 回车会先触发 onPressEnter 再触发 onSearch，
  // 回车语义（落关键字标签 / 空回车查询）在 onPressEnter 处理，onSearch 需跳过这一次。
  const suppressSearchRef = useRef(false);

  const confirmMultiple = (field: FieldMeta) => {
    if (!checkedValues.length) {
      removeField(field);
      updatePanel(null);
      pendingNewKeyRef.current = null;
      return;
    }
    writeValue(field, checkedValues);
    closePanel('confirm');
  };

  const confirmEditor = (field: FieldMeta) => {
    const current = form.getFieldValue(field.namePath);
    if (isEmptyValue(current) && pendingNewKeyRef.current === field.key) {
      removeField(field);
      updatePanel(null);
      pendingNewKeyRef.current = null;
      snapshotRef.current = null;
      return;
    }
    onFieldChange(field, current, current === undefined);
    closePanel('confirm');
  };

  const renderEditor = (field: FieldMeta) => (
    <div
      className={clsx(`${compactFilterClassName}-editor`, hashId)}
      key={field.key}
    >
      {React.cloneElement(field.element, {
        // 面板中直接展示控件本身，而不是 light 模式的标签形态；标签名已在 chip 上，不重复
        label: undefined,
        title: undefined,
        proFieldProps: {
          ...field.element.props.proFieldProps,
          light: false,
        },
        formItemProps: {
          ...field.element.props.formItemProps,
          style: {
            marginBlockEnd: 0,
            ...(field.element.props.formItemProps?.style as
              React.CSSProperties | undefined),
          },
        },
      })}
    </div>
  );

  const renderPanelFooter = (onConfirm: () => void) => (
    <div className={clsx(`${compactFilterClassName}-panel-footer`, hashId)}>
      <Button
        size="small"
        onClick={() => closePanel('cancel')}
        data-testid="compact-filter-cancel"
      >
        {intl.getMessage('form.compactFilter.cancel', '取消')}
      </Button>
      <Button
        size="small"
        type="primary"
        onClick={onConfirm}
        data-testid="compact-filter-confirm"
      >
        {intl.getMessage('form.compactFilter.confirm', '确定')}
      </Button>
    </div>
  );

  const renderPanelContent = () => {
    if (!panel) return null;
    if (panel.mode === 'add') {
      return (
        <div
          className={clsx(`${compactFilterClassName}-menu`, hashId)}
          data-testid="compact-filter-add-panel"
          onClick={(event) => event.stopPropagation()}
        >
          {inactiveFields.length === 0 ? (
            <div
              className={clsx(`${compactFilterClassName}-menu-empty`, hashId)}
              data-testid="compact-filter-no-more"
            >
              {intl.getMessage(
                'form.compactFilter.noMore',
                '没有更多筛选条件了',
              )}
            </div>
          ) : null}
          {inactiveFields.map((field) => (
            <button
              key={field.key}
              type="button"
              className={clsx(`${compactFilterClassName}-menu-item`, hashId)}
              onClick={() => addField(field)}
              data-testid={`compact-filter-add-${field.key}`}
            >
              {field.label}
            </button>
          ))}
        </div>
      );
    }
    const field = editingField;
    if (!field) return null;
    const kind = editingKind;
    const options = getFieldOptions(field.element) ?? [];
    const current = getValueByPath(values, field.namePath);

    if (kind === 'single') {
      return (
        <div
          className={clsx(`${compactFilterClassName}-menu`, hashId)}
          data-testid="compact-filter-panel"
          onClick={(event) => event.stopPropagation()}
        >
          {options.map((option) => {
            const selected = option.value === current;
            return (
              <button
                key={String(option.value)}
                type="button"
                className={clsx(`${compactFilterClassName}-menu-item`, hashId, {
                  [`${compactFilterClassName}-menu-item-selected`]: selected,
                })}
                onClick={() => {
                  writeValue(field, option.value);
                  closePanel('confirm');
                }}
                data-testid={`compact-filter-option-${field.key}-${String(option.value)}`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      );
    }

    if (kind === 'multiple') {
      const allChecked =
        options.length > 0 && checkedValues.length === options.length;
      const indeterminate =
        checkedValues.length > 0 && checkedValues.length < options.length;
      return (
        <div
          className={clsx(`${compactFilterClassName}-panel`, hashId)}
          data-testid="compact-filter-panel"
          onClick={(event) => event.stopPropagation()}
        >
          <div className={clsx(`${compactFilterClassName}-check-list`, hashId)}>
            <Checkbox
              checked={allChecked}
              indeterminate={indeterminate}
              onChange={(event) =>
                setCheckedValues(
                  event.target.checked
                    ? options.map((option) => option.value)
                    : [],
                )
              }
              data-testid="compact-filter-select-all"
            >
              {intl.getMessage('form.compactFilter.selectAll', '全选')}
            </Checkbox>
            {options.map((option) => (
              <Checkbox
                key={String(option.value)}
                checked={checkedValues.includes(option.value)}
                onChange={(event) =>
                  setCheckedValues((checked) =>
                    event.target.checked
                      ? [...checked, option.value]
                      : checked.filter((value) => value !== option.value),
                  )
                }
                data-testid={`compact-filter-option-${field.key}-${String(option.value)}`}
              >
                {option.label}
              </Checkbox>
            ))}
          </div>
          {renderPanelFooter(() => confirmMultiple(field))}
        </div>
      );
    }

    // range / generic：面板内选择器 + 确定/取消
    return (
      <div
        className={clsx(`${compactFilterClassName}-panel`, hashId)}
        data-testid="compact-filter-panel"
        onClick={(event) => event.stopPropagation()}
      >
        {renderEditor(field)}
        {renderPanelFooter(() => confirmEditor(field))}
      </div>
    );
  };

  const renderChip = (field: FieldMeta) => {
    const kind = kindMap.get(field.key) ?? 'generic';
    // 范围/通用面板编辑中，标签仍展示打开时的快照值，确定后才更新
    const displayValue =
      panel?.mode === 'edit' &&
      panel.key === field.key &&
      snapshotRef.current?.key === field.key
        ? snapshotRef.current.value
        : getValueByPath(values, field.namePath);
    const valueText = formatValue(field.element, displayValue, kind);
    const labelText = typeof field.label === 'string' ? field.label : field.key;

    if (inlineEdit?.key === field.key) {
      const placeholderText = getFieldProps(field.element)?.placeholder;
      return (
        <span
          key={field.key}
          className={clsx(
            `${compactFilterClassName}-tag`,
            `${compactFilterClassName}-tag-editing`,
            hashId,
          )}
          data-testid={`compact-filter-tag-${field.key}`}
          onMouseDown={(event) => {
            // 再次点击正在编辑的空文本标签（点标签名等非输入区）时，
            // 不能让输入框失焦触发 commitInlineEdit 把空标签删掉；
            // 阻止默认失焦并保持原地编辑、聚焦输入框。
            if ((event.target as HTMLElement).tagName !== 'INPUT') {
              event.preventDefault();
              event.currentTarget
                .querySelector('input')
                ?.focus({ preventScroll: true });
            }
          }}
          onClick={(event) => {
            // antd Input affix wrapper 点击时会聚焦尾部输入框，
            // 会让原地编辑输入失焦并删掉空标签；标签内点击不冒泡到 wrapper。
            event.stopPropagation();
          }}
        >
          <span className={clsx(`${compactFilterClassName}-tag-text`, hashId)}>
            {field.label}:
          </span>
          <input
            autoFocus
            className={clsx(`${compactFilterClassName}-tag-input`, hashId)}
            value={inlineEdit.value}
            placeholder={
              typeof placeholderText === 'string' ? placeholderText : undefined
            }
            onChange={(event) =>
              setInlineEdit({ key: field.key, value: event.target.value })
            }
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                event.stopPropagation();
                commitInlineEdit();
              } else if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                cancelInlineEdit();
              }
            }}
            onBlur={commitInlineEdit}
          />
        </span>
      );
    }

    const custom = tagRender?.({
      name: field.key,
      label: field.label,
      value: displayValue,
      valueText,
      closable: true,
      onClose: () => removeField(field),
    });
    if (custom !== undefined && custom !== false) {
      return (
        <span
          key={field.key}
          onClick={(event) => handleTagClick(field, event.currentTarget)}
        >
          {custom}
        </span>
      );
    }
    return (
      <span
        key={field.key}
        className={clsx(`${compactFilterClassName}-tag`, hashId)}
        style={{ maxWidth: tagMaxWidth }}
        data-testid={`compact-filter-tag-${field.key}`}
        title={valueText ? `${labelText}: ${valueText}` : `${labelText}:`}
        onClick={(event) => handleTagClick(field, event.currentTarget)}
      >
        <span className={clsx(`${compactFilterClassName}-tag-text`, hashId)}>
          {field.label}: {valueText}
        </span>
        <button
          type="button"
          className={clsx(`${compactFilterClassName}-tag-close`, hashId)}
          aria-label={`${intl.getMessage('form.compactFilter.clear', '清除')} ${labelText}`}
          data-testid={`compact-filter-tag-close-${field.key}`}
          disabled={disabled}
          onClick={(event) => {
            event.stopPropagation();
            if (panel?.mode === 'edit' && panel.key === field.key) {
              updatePanel(null);
              snapshotRef.current = null;
            }
            removeField(field);
          }}
        >
          <CloseOutlined />
        </button>
      </span>
    );
  };

  // 是否已有实际搜索条件：任一字段有非空值（空标签不算条件）。
  // 无条件时「查看全部」与清除全部图标都隐藏；尾部有未提交输入时，
  // 清除图标按 antd allowClear 直觉仍出现（点击清尾部输入并清除所有条件）。
  const hasConditions = fields.some(
    (field) => !isEmptyValue(getValueByPath(values, field.namePath)),
  );
  const showViewAll = overflow === 'scroll' && tagsOverflow && hasConditions;

  return wrapSSR(
    <div
      className={clsx(
        compactFilterClassName,
        hashId,
        `${compactFilterClassName}-${size}`,
      )}
    >
      <div
        className={clsx(`${compactFilterClassName}-box-wrap`, hashId)}
        ref={boxRef}
        onClick={(event) => {
          // 点击框内空白处（非标签/按钮/输入框）聚焦尾部添加区并弹出字段列表
          if (disabled) return;
          const target = event.target as HTMLElement;
          // 面板/嵌套弹层虽是 Portal 渲染，React 事件仍会冒泡到这里：
          // 面板内点击（空白、多选行、日期单元格等）绝不能触发打开添加面板，
          // 否则当前选值面板会被 dismiss 掉让用户重新选择条件。
          if (
            target.closest(
              `button, input, textarea, .${compactFilterClassName}-tag, .ant-popover, [class*="-picker-dropdown"], [class*="-select-dropdown"], [class*="-cascader-dropdown"], [class*="-tree-select-dropdown"], [class*="-dropdown"]`,
            )
          ) {
            return;
          }
          tailRef.current?.focus();
          openAddPanel();
        }}
      >
        {/*
          框体直接使用 antd Input.Search（Space.Compact + Input affix wrapper
          + 右侧 enterButton 搜索按钮）：边框/高度/圆角/聚焦态/size/variant/
          status/disabled 全部走 antd Input 已有样式与 token。
          已选条件标签放在 prefix 中横向滚动，尾部即 Input 本身（添加区），
          清除走 allowClear 形态（CloseCircleFilled），查看全部图标在 suffix 中、
          位于清除按钮与搜索按钮之间。
        */}
        {(() => {
          const searchProps: React.ComponentProps<typeof Input.Search> = {
            ref: tailRef,
            className: clsx(
              `${compactFilterClassName}-search`,
              `${compactFilterClassName}-search-${overflow}`,
              hashId,
            ),
            size,
            variant,
            status,
            disabled,
            value: keyword,
            placeholder:
              typeof placeholder === 'string'
                ? placeholder
                : intl.getMessage(
                    'form.compactFilter.placeholder',
                    '点击此处添加筛选条件',
                  ),
            'aria-label': intl.getMessage('form.compactFilter.add', '添加筛选'),
            'data-testid': 'compact-filter-add',
            prefix: activeFields.length ? (
              <div
                className={clsx(
                  `${compactFilterClassName}-tags-wrap`,
                  hashId,
                )}
              >
                <div
                  className={clsx(
                    `${compactFilterClassName}-tags`,
                    `${compactFilterClassName}-tags-${overflow}`,
                    hashId,
                  )}
                  ref={tagsRef}
                  onScroll={(event) => {
                    const el = event.currentTarget;
                    atTailRef.current =
                      el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
                    updateScrollThumb();
                  }}
                >
                  {activeFields.map(renderChip)}
                </div>
                {overflow === 'scroll' && tagsOverflow ? (
                  // 自定义 overlay 滚动条：绝对定位贴底，hover 显示可拖拉，
                  // 不占布局，hover 前后组件高度/宽度不变。
                  <div
                    className={clsx(
                      `${compactFilterClassName}-scrollbar`,
                      scrollbarDragging &&
                        `${compactFilterClassName}-scrollbar-dragging`,
                      hashId,
                    )}
                    data-testid="compact-filter-scrollbar"
                    onPointerDown={handleScrollbarPointerDown}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <div
                      className={clsx(
                        `${compactFilterClassName}-scrollbar-thumb`,
                        hashId,
                      )}
                      data-testid="compact-filter-scrollbar-thumb"
                      style={{
                        left: scrollThumb.left,
                        width: scrollThumb.width,
                      }}
                    />
                  </div>
                ) : null}
              </div>
            ) : undefined,
            suffix: (
              <>
                {showClear && hasConditions && !keyword ? (
                  // allowClear 图标仅在尾部有输入时由 antd 渲染；尾部为空但已有
                  // 条件时，用同款 clear-icon 形态补一个清除按钮，语义同为清除所有条件。
                  // 无条件时不渲染，清除图标隐藏。
                  <button
                    type="button"
                    className={clsx(
                      'ant-input-clear-icon',
                      `${compactFilterClassName}-clear`,
                      hashId,
                    )}
                    title={resetText}
                    aria-label={resetText}
                    data-testid="compact-filter-clear"
                    disabled={disabled}
                    onClick={handleClear}
                  >
                    <CloseCircleFilled />
                  </button>
                ) : null}
                {showViewAll ? (
                  <Popover
                    trigger={[]}
                    placement="bottomRight"
                    arrow={false}
                    destroyOnHidden
                    {...popoverProps}
                    open={allOpen}
                    onOpenChange={setAllOpen}
                    content={
                      <div
                        className={clsx(
                          `${compactFilterClassName}-all`,
                          hashId,
                        )}
                        data-testid="compact-filter-all-panel"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {activeFields.map(renderChip)}
                      </div>
                    }
                  >
                    <button
                      type="button"
                      className={clsx(
                        `${compactFilterClassName}-icon-btn`,
                        hashId,
                      )}
                      title={intl.getMessage(
                        'form.compactFilter.expandAll',
                        '查看全部',
                      )}
                      aria-label={intl.getMessage(
                        'form.compactFilter.expandAll',
                        '查看全部',
                      )}
                      data-testid="compact-filter-view-all"
                      disabled={disabled}
                      onClick={() => setAllOpen((open) => !open)}
                    >
                      <UnorderedListOutlined />
                    </button>
                  </Popover>
                ) : null}
              </>
            ),
            // 无条件且尾部无输入时不启用 allowClear，清除图标隐藏；
            // 尾部有输入时按 antd 直觉出现，点击清除所有条件。
            allowClear:
              showClear && (hasConditions || keyword)
                ? {
                    clearIcon: (
                      <CloseCircleFilled
                        title={resetText}
                        aria-label={resetText}
                      />
                    ),
                  }
                : false,
            // 搜索按钮用 antd Input.Search 自带 enterButton 形态（含其默认
            // 搜索 icon、primary 样式、loading/disabled 处理），不自定义 icon。
            enterButton: true,
            loading: searchLoading,
            onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
              setKeyword(event.target.value);
              if (event.target.value && panelRef.current?.mode === 'add') {
                closePanel('dismiss');
              }
            },
            onClick: openAddPanel,
            onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                setKeyword('');
                closePanel('cancel');
              }
            },
            onPressEnter: (event: React.KeyboardEvent<HTMLInputElement>) => {
              // 阻止 BaseForm 的回车提交，手动提交语义由 commitKeyword 决定
              event.preventDefault();
              event.stopPropagation();
              suppressSearchRef.current = true;
              commitKeyword(keyword);
            },
            onSearch: (
              value: string,
              _event?: unknown,
              info?: { source?: string },
            ) => {
              if (info?.source === 'clear') {
                // allowClear 清除：不只是清尾部输入，清除所有条件
                handleClear();
                return;
              }
              if (suppressSearchRef.current) {
                suppressSearchRef.current = false;
                return;
              }
              // 点击右侧搜索按钮：尾部有关键字时先落为标签，再一并查询
              closePanel('cancel');
              commitKeyword(value, true);
            },
          };
          return showSearch ? (
            <Input.Search {...searchProps} />
          ) : (
            <Input
              {...omit(searchProps, ['enterButton', 'loading', 'onSearch'])}
            />
          );
        })()}
        {/*
          面板锚点：定位到被点击的标签/尾部添加区下方，
          面板在字段列表与选值界面之间原地切换（DevUI 形态）。
        */}
        <Popover
          trigger={[]}
          placement={placement ?? 'bottomLeft'}
          arrow={false}
          destroyOnHidden
          {...popoverProps}
          open={panel !== null}
          content={renderPanelContent()}
        >
          <span
            className={clsx(`${compactFilterClassName}-anchor`, hashId)}
            style={{ left: anchorLeft }}
          />
        </Popover>
      </div>
      {submitterNode ? (
        submitterOutside ? (
          <div className={clsx(`${compactFilterClassName}-submitter`, hashId)}>
            {submitterNode}
          </div>
        ) : (
          // submitter 隐藏挂载：仅借其 submit/reset 动作驱动右侧搜索按钮/
          // 清除按钮，走 BaseForm 原管线，不渲染带文字的查询/重置按钮。
          <div style={{ display: 'none' }} aria-hidden>
            {submitterNode}
          </div>
        )
      ) : null}
      {/*
        未在选值面板中渲染的字段隐藏挂载，保证字段注册到 form store：
        否则仅以标签展示的字段（如 initialValues 带入）提交时会丢值，
        transform/convertValue 管线也需要字段实例存在。
      */}
      <div style={{ display: 'none' }} aria-hidden>
        {fields
          .filter(
            (field) =>
              !(
                panel?.mode === 'edit' &&
                panel.key === field.key &&
                (editingKind === 'range' || editingKind === 'generic')
              ),
          )
          .map((field) => (
            <React.Fragment key={field.key}>
              {React.cloneElement(field.element)}
            </React.Fragment>
          ))}
      </div>
    </div>,
  );
};

function CompactFilterComponent<T = Record<string, unknown>>(
  props: CompactFilterProps<T>,
) {
  const {
    size,
    className,
    defaultActiveFields,
    overflow = 'scroll',
    placeholder,
    variant,
    status,
    disabled,
    ignoreRules,
    searchText,
    resetText,
    tagMaxWidth = 320,
    placement,
    popoverProps,
    tagRender,
    initialValues,
    onValuesChange,
    onFinish,
    onReset,
    submitter,
    form: userForm,
    formRef: userFormRef,
    preserve = true,
    isKeyPressSubmit = true,
    ...rest
  } = props;
  const intl = useIntl();
  const { getPrefixCls } = useContext(ConfigProvider.ConfigContext);
  const prefixCls = getPrefixCls('pro-form');

  const [values, setValues] = useState<Record<string, unknown>>(() => ({
    ...(initialValues as Record<string, unknown> | undefined),
  }));
  const [resetSignal, setResetSignal] = useState(0);
  const [clearSignal, setClearSignal] = useState(0);
  /** 清除按钮触发的 reset 走清除所有条件语义，区别于 submitter 重置恢复初始 */
  const clearModeRef = useRef(false);
  const formRef = useRef<ProFormInstance<T>>();
  const valuesRef = useRef(values);
  const submitterActionsRef = useRef<{
    submit: () => void;
    reset: () => void;
  } | null>(null);

  // deps 必须是 []：formRef.current 是 mutable value，变化不触发 React 更新
  useImperativeHandle(userFormRef, () => formRef.current!, []);

  const submitterProps: SubmitterProps =
    typeof submitter === 'boolean' || !submitter ? {} : submitter;
  const hasCustomSubmitterRender = typeof submitterProps.render === 'function';
  const showSearch =
    submitter !== false && submitterProps.submitButtonProps !== false;
  const showClear =
    submitter !== false && submitterProps.resetButtonProps !== false;
  const searchLoading =
    typeof submitterProps.submitButtonProps === 'object' &&
    submitterProps.submitButtonProps?.loading === true;

  const resolvedSearchText =
    searchText ||
    (typeof submitterProps.searchConfig?.submitText === 'string'
      ? submitterProps.searchConfig.submitText
      : undefined) ||
    intl.getMessage('tableForm.search', '查询');
  // 清除按钮提示默认「清除」；submitter 重置按钮（自定义 render 时）仍为「重置」，
  // 两者语义不同：清除清空所有条件，重置恢复初始条件。
  const resolvedResetText =
    resetText ||
    (typeof submitterProps.searchConfig?.resetText === 'string'
      ? submitterProps.searchConfig.resetText
      : undefined) ||
    intl.getMessage('form.compactFilter.clear', '清除');
  const submitterResetText =
    resetText ||
    (typeof submitterProps.searchConfig?.resetText === 'string'
      ? submitterProps.searchConfig.resetText
      : undefined) ||
    intl.getMessage('tableForm.reset', '重置');

  const handleResetValues = (resetValues: T) => {
    if (clearModeRef.current) {
      // 清除按钮：不恢复初始条件，清空全部值并以空条件通知 onReset。
      // 仍走 submitter reset 管线，ProTable 的 onReset 会据此立即以空条件
      // 重新查询，syncToUrl 的 URL 参数也一并清空；resetFields 刚恢复的
      // 初始值在这里再次清掉。
      clearModeRef.current = false;
      const keys = Object.keys({
        ...(initialValues as Record<string, unknown> | undefined),
        ...valuesRef.current,
      });
      formRef.current?.setFieldsValue(
        Object.fromEntries(keys.map((key) => [key, undefined])) as Partial<T>,
      );
      valuesRef.current = {};
      setValues({});
      setClearSignal((signal) => signal + 1);
      onReset?.({} as T);
      return;
    }
    const initial = {
      ...(initialValues as Record<string, unknown> | undefined),
    };
    valuesRef.current = initial;
    setValues(initial);
    setResetSignal((signal) => signal + 1);
    onReset?.(resetValues);
  };

  // 默认形态：拦截 submitter 渲染，捕获 submit/reset 动作给框内图标，
  // 不渲染带文字按钮；用户自定义 render 时保留其框外渲染，图标走兜底动作。
  const baseSubmitter =
    submitter === false
      ? false
      : {
          ...submitterProps,
          searchConfig: {
            submitText: resolvedSearchText,
            resetText: submitterResetText,
            ...submitterProps.searchConfig,
          },
          render: hasCustomSubmitterRender
            ? submitterProps.render
            : (renderProps: { submit: () => void; reset: () => void }) => {
                submitterActionsRef.current = {
                  submit: renderProps.submit,
                  reset: renderProps.reset,
                };
                return false;
              },
        };

  return (
    <BaseForm
      size={size}
      disabled={disabled}
      className={className}
      formComponentType="LightFilter" /* 已发布包 BaseForm 尚无 CompactFilter 类型，LightFilter 同为筛选表单分支 */
      initialValues={initialValues}
      form={userForm}
      preserve={preserve}
      isKeyPressSubmit={isKeyPressSubmit}
      formRef={formRef}
      submitter={baseSubmitter}
      formItemProps={{
        colon: false,
        labelAlign: 'start',
      }}
      fieldProps={{
        style: {
          width: undefined,
        },
      }}
      {...omit({ ...rest } as typeof rest & { labelWidth?: number }, [
        'labelWidth',
      ])}
      onFinish={async (formData: T) => onFinish?.(formData)}
      onReset={handleResetValues}
      onValuesChange={(changedValues, allValues) => {
        valuesRef.current = allValues as Record<string, unknown>;
        setValues(allValues as Record<string, unknown>);
        onValuesChange?.(changedValues, allValues);
      }}
      contentRender={(items, renderSubmitter, form) => {
        const applyIgnoreRules = (node: React.ReactNode): React.ReactNode => {
          if (!ignoreRules || !React.isValidElement(node)) return node;
          const element = node as FilterElement;
          if (
            element.type === React.Fragment ||
            (element.type as { displayName?: string })?.displayName ===
              'ProForm-Group'
          ) {
            return React.cloneElement(element, {
              children: React.Children.map(
                element.props.children,
                applyIgnoreRules,
              ),
            } as Partial<FilterElement['props']>);
          }
          return React.cloneElement(element, {
            formItemProps: {
              ...element.props.formItemProps,
              rules: [],
            },
          });
        };
        const filterItems = items?.map(applyIgnoreRules);
        return (
          <CompactFilterContainer
            prefixCls={prefixCls}
            items={filterItems || []}
            size={size}
            variant={variant}
            status={status}
            disabled={disabled}
            overflow={overflow}
            placeholder={placeholder}
            defaultActiveFields={defaultActiveFields}
            initialValues={initialValues as Record<string, unknown> | undefined}
            values={values}
            form={form}
            placement={placement}
            popoverProps={popoverProps}
            tagRender={tagRender}
            tagMaxWidth={tagMaxWidth}
            resetText={resolvedResetText}
            showSearch={showSearch}
            showClear={showClear}
            searchLoading={searchLoading}
            submitterNode={renderSubmitter}
            submitterOutside={hasCustomSubmitterRender}
            resetSignal={resetSignal}
            clearSignal={clearSignal}
            onSearch={() => {
              if (submitterActionsRef.current) {
                submitterActionsRef.current.submit();
              } else {
                form.submit();
                submitterProps.onSubmit?.();
              }
            }}
            onClear={() => {
              clearModeRef.current = true;
              if (submitterActionsRef.current) {
                submitterActionsRef.current.reset();
              } else {
                form.resetFields();
                submitterProps.onReset?.({});
                handleResetValues({} as T);
              }
            }}
            onFieldChange={(field, value, removed) => {
              const next = mergeFieldValue(
                valuesRef.current,
                field.namePath,
                value,
                removed,
              );
              valuesRef.current = next;
              setValues(next);
            }}
          />
        );
      }}
    />
  );
}

type CompactFilterType = typeof CompactFilterComponent &
  typeof compactFilterFieldComponents;
const CompactFilter = CompactFilterComponent as CompactFilterType;
Object.assign(CompactFilter, compactFilterFieldComponents);
(CompactFilter as { displayName?: string }).displayName = 'CompactFilter';

export { CompactFilter };
export default CompactFilter;
