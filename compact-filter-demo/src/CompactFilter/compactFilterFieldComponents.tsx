import React from 'react';
import ProFormCascader from '@ant-design/pro-components/es/form/components/Cascader/index.js';
import ProFormCheckbox from '@ant-design/pro-components/es/form/components/Checkbox/index.js';
import ProFormDatePicker from '@ant-design/pro-components/es/form/components/DatePicker/index.js';
import ProFormDateTimePicker from '@ant-design/pro-components/es/form/components/DatePicker/DateTimePicker.js';
import ProFormTimePicker from '@ant-design/pro-components/es/form/components/DatePicker/TimePicker.js';
import ProFormDateRangePicker from '@ant-design/pro-components/es/form/components/DateRangePicker/index.js';
import { ProFormDateMonthRangePicker } from '@ant-design/pro-components/es/form/components/DateRangePicker/DateMonthRangePicker.js';
import { ProFormDateQuarterRangePicker } from '@ant-design/pro-components/es/form/components/DateRangePicker/DateQuarterRangePicker.js';
import { ProFormDateTimeRangePicker } from '@ant-design/pro-components/es/form/components/DateRangePicker/DateTimeRangePicker.js';
import { ProFormDateWeekRangePicker } from '@ant-design/pro-components/es/form/components/DateRangePicker/DateWeekRangePicker.js';
import { ProFormDateYearRangePicker } from '@ant-design/pro-components/es/form/components/DateRangePicker/DateYearRangePicker.js';
import { ProFormTimeRangePicker } from '@ant-design/pro-components/es/form/components/DateRangePicker/TimeRangePicker.js';
import ProFormDigit from '@ant-design/pro-components/es/form/components/Digit/index.js';
import ProFormDigitRange from '@ant-design/pro-components/es/form/components/Digit/DigitRange.js';
import ProFormFieldSet from '@ant-design/pro-components/es/form/components/FieldSet/index.js';
import ProFormSelect from '@ant-design/pro-components/es/form/components/Select/index.js';
import ProFormSlider from '@ant-design/pro-components/es/form/components/Slider/index.js';
import ProFormSwitch from '@ant-design/pro-components/es/form/components/Switch/index.js';
import ProFormText from '@ant-design/pro-components/es/form/components/Text/index.js';
import ProFormTextArea from '@ant-design/pro-components/es/form/components/TextArea/index.js';
import ProFormTreeSelect from '@ant-design/pro-components/es/form/components/TreeSelect/index.js';

/**
 * 字段在 CompactFilter 中的编辑形态（对齐 DevUI CategorySearch）：
 * text 原地编辑、select 单选/多选列表、multiple 复选列表、
 * range 范围面板、generic 通用控件面板。
 */
export type CompactFilterFieldKind =
  'text' | 'select' | 'multiple' | 'range' | 'generic';

/**
 * 与 LightFilter 字段助手同构的包装：透传 props，并以 light 模式渲染字段。
 * 同时在包装组件上标记编辑形态，CompactFilter 据此决定标签的编辑面板。
 */
const createCompactFilterField = (
  Field: React.ComponentType<Record<string, unknown>>,
  kind: CompactFilterFieldKind,
  options?: { password?: boolean; valueType?: string },
) => {
  const FieldWrapper = (props: Record<string, unknown>) => {
    const { proFieldProps, ...rest } = props;
    return (
      <Field
        {...rest}
        proFieldProps={{ light: true, ...(proFieldProps as object) }}
      />
    );
  };
  FieldWrapper.displayName = 'CompactFilterField';
  (
    FieldWrapper as { compactFilterKind?: CompactFilterFieldKind }
  ).compactFilterKind = kind;
  if (options?.valueType) {
    (
      FieldWrapper as { compactFilterValueType?: string }
    ).compactFilterValueType = options.valueType;
  }
  if (options?.password) {
    (
      FieldWrapper as { compactFilterPassword?: boolean }
    ).compactFilterPassword = true;
  }
  return FieldWrapper;
};

/** 挂在 `CompactFilter` 上的字段助手（`CompactFilter.select` 等），清单与 LightFilter 对齐 */
export const compactFilterFieldComponents = {
  input: createCompactFilterField(ProFormText, 'text', { valueType: 'text' }),
  password: createCompactFilterField(ProFormText.Password, 'text', {
    password: true,
    valueType: 'password',
  }),
  text: createCompactFilterField(ProFormText, 'text', { valueType: 'text' }),
  textArea: createCompactFilterField(ProFormTextArea, 'text', {
    valueType: 'textarea',
  }),
  select: createCompactFilterField(ProFormSelect, 'select', {
    valueType: 'select',
  }),
  searchSelect: createCompactFilterField(ProFormSelect.SearchSelect, 'select', {
    valueType: 'select',
  }),
  treeSelect: createCompactFilterField(ProFormTreeSelect, 'generic', {
    valueType: 'treeSelect',
  }),
  cascader: createCompactFilterField(ProFormCascader, 'generic', {
    valueType: 'cascader',
  }),
  digit: createCompactFilterField(ProFormDigit, 'generic', {
    valueType: 'digit',
  }),
  digitRange: createCompactFilterField(ProFormDigitRange, 'range', {
    valueType: 'digitRange',
  }),
  slider: createCompactFilterField(ProFormSlider, 'generic', {
    valueType: 'slider',
  }),
  date: createCompactFilterField(ProFormDatePicker, 'generic', {
    valueType: 'date',
  }),
  dateTime: createCompactFilterField(ProFormDateTimePicker, 'generic', {
    valueType: 'dateTime',
  }),
  time: createCompactFilterField(ProFormTimePicker, 'generic', {
    valueType: 'time',
  }),
  timeRange: createCompactFilterField(ProFormTimeRangePicker, 'range', {
    valueType: 'timeRange',
  }),
  dateRange: createCompactFilterField(ProFormDateRangePicker, 'range', {
    valueType: 'dateRange',
  }),
  dateTimeRange: createCompactFilterField(ProFormDateTimeRangePicker, 'range', {
    valueType: 'dateTimeRange',
  }),
  weekRange: createCompactFilterField(ProFormDateWeekRangePicker, 'range', {
    valueType: 'dateWeekRange',
  }),
  monthRange: createCompactFilterField(ProFormDateMonthRangePicker, 'range', {
    valueType: 'dateMonthRange',
  }),
  quarterRange: createCompactFilterField(
    ProFormDateQuarterRangePicker,
    'range',
    { valueType: 'dateQuarterRange' },
  ),
  yearRange: createCompactFilterField(ProFormDateYearRangePicker, 'range', {
    valueType: 'dateYearRange',
  }),
  timePickerRange: createCompactFilterField(
    ProFormTimePicker.RangePicker,
    'range',
    { valueType: 'timeRange' },
  ),
  checkboxGroup: createCompactFilterField(ProFormCheckbox.Group, 'multiple', {
    valueType: 'checkbox',
  }),
  fieldSet: createCompactFilterField(ProFormFieldSet, 'generic', {
    valueType: 'fieldSet',
  }),
  switch: createCompactFilterField(ProFormSwitch, 'generic', {
    valueType: 'switch',
  }),
} as const;
